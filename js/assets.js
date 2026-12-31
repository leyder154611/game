// ============================================================
// SANGRE Y LANA — Recursos: modelos y texturas empaquetados en .js
// (así el juego funciona abriendo index.html, sin servidor ni internet)
// Modelos y texturas: Poly Haven (CC0). Mapa lunar: NASA/LRO (dominio público).
// ============================================================
window.Assets = (function () {
  const MODELS = ["spinning_wheel_01", "wooden_lantern_01", "rock_moss_set_01", "rock_face_01", "wine_barrel_01", "wicker_basket_01", "wooden_crate_02", "brass_pot_01", "stone_fire_pit", "gothic_statue",
    "wooden_table_02", "bull_head", "tree_stump_01", "cross_pein_hammer", "wooden_bookshelf_worn", "brass_candleholders", "treasure_chest", "wooden_bucket_01", "dead_quiver_trunk", "GothicCabinet_01",
    "namaqualand_boulder_02", "dead_tree_trunk_02", "fern_02", "grass_medium_01"];
  const TEXTURES = ["forest_ground_04", "leafy_grass", "brown_mud_leaves_01", "dark_wooden_planks", "weathered_planks", "castle_wall_slates", "grey_roof_tiles",
    "bark_brown_02", "rock_face_03", "cobblestone_floor_08", "brown_leather", "rough_linen", "cielo", "luna", "abeto"];
  const packs = {}, tex = {}, mats = {}, geos = {};
  window.PACK = (name, meta, b64) => { packs[name] = { meta, b64 }; };

  const script = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = () => { s.remove(); ok(); }; s.onerror = () => no(new Error("No se pudo leer " + src)); document.head.appendChild(s); });
  function bytes(b64) { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  const toB64 = a => { let s = ""; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s); };
  function texture(b64, srgb) {
    return new Promise((ok, no) => {
      const img = new Image(), t = new THREE.Texture(img);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.flipY = false; if (srgb) t.encoding = THREE.sRGBEncoding;
      t.userData = { shared: true };
      img.onload = () => { t.needsUpdate = true; ok(t); }; img.onerror = () => no(new Error("Textura dañada")); img.src = "data:image/webp;base64," + b64;
    });
  }

  function geometry(buf, d) { // atributos cuantizados → geometría
    const g = new THREE.BufferGeometry(), q = new Uint16Array(buf, d.p[0], d.v * 3), pos = new Float32Array(d.v * 3);
    for (let i = 0; i < d.v; i++) for (let a = 0; a < 3; a++) pos[i * 3 + a] = d.bb[a] + q[i * 3 + a] / 65535 * (d.bb[3 + a] - d.bb[a]);
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const n = new Int8Array(buf, d.nr[0], d.v * 4), nor = new Float32Array(d.v * 3); for (let i = 0; i < d.v; i++) { nor[i * 3] = n[i * 4] / 127; nor[i * 3 + 1] = n[i * 4 + 1] / 127; nor[i * 3 + 2] = n[i * 4 + 2] / 127; }
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    if (d.uv) { const uv = new THREE.BufferAttribute(new Float32Array(buf, d.uv[0], d.v * 2), 2); g.setAttribute("uv", uv); g.setAttribute("uv2", uv); }
    if (d.c) { g.setAttribute("aMask", new THREE.BufferAttribute(new Uint8Array(buf, d.c[0], d.v * 4), 4, true)); g.setAttribute("skinIndex", new THREE.BufferAttribute(new Uint8Array(buf, d.j[0], d.v * 4), 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(new Uint8Array(buf, d.sw[0], d.v * 4), 4, true)); }
    g.setIndex(new THREE.BufferAttribute(d.w === 2 ? new Uint16Array(buf, d.i[0], d.i[1] / 2) : new Uint32Array(buf, d.i[0], d.i[1] / 4), 1));
    g.userData.shared = true;
    return g;
  }

  async function prepare(name) {
    const { meta, b64 } = packs[name]; delete packs[name];
    if (meta.tex) { const T = tex[name] = {}; for (const k in meta.tex) T[k] = await texture(meta.tex[k], k === "map"); return; }
    const buf = bytes(b64), part = r => toB64(buf.subarray(r[0], r[0] + r[1]));
    if (meta.parts) { geos[name] = { meta, parts: Object.fromEntries(Object.entries(meta.parts).map(([k, d]) => [k, geometry(buf.buffer, d)])) }; return; }
    mats[name] = await Promise.all(meta.mats.map(async m => {
      const [map, nor, arm] = await Promise.all([m.map && texture(part(m.map), true), m.nor && texture(part(m.nor)), m.arm && texture(part(m.arm))]);
      const o = new THREE.MeshStandardMaterial({ map, normalMap: nor, roughnessMap: arm, metalnessMap: arm, aoMap: arm, roughness: 1, metalness: arm ? 1 : 0, side: m.two && m.alpha ? THREE.DoubleSide : THREE.FrontSide, alphaTest: m.alpha ? 0.4 : 0 });
      o.userData.shared = true; return o;
    }));
    geos[name] = meta.nodes.map(d => ({ name: d.n, mat: d.m, geo: geometry(buf.buffer, d) }));
  }

  async function load(onProgress) {
    const list = ["assets/animales.js", "assets/mano.js", ...MODELS.map(m => `assets/modelos/${m}.js`), ...TEXTURES.map(t => `assets/texturas/${t}.js`)];
    let done = 0;
    await Promise.all(list.map(async src => { await script(src); for (const n of Object.keys(packs)) await prepare(n); onProgress && onProgress(++done / list.length); }));
  }

  // Copia ligera de un modelo: comparte geometría y material. filter elige piezas por nombre.
  function model(name, filter, shadow = true) {
    const g = new THREE.Group();
    for (const p of geos[name]) if ((!filter || filter(p.name)) && !(name === "wooden_lantern_01" && p.mat === 1)) { const m = new THREE.Mesh(p.geo, mats[name][p.mat]); m.name = p.name; m.castShadow = shadow; m.receiveShadow = true; g.add(m); }
    return g;
  }
  // Pieza de atrezo: centrada, apoyada en y = 0 y escalada a la altura pedida
  function prop(name, height, filter) {
    const m = model(name, filter), box = new THREE.Box3().setFromObject(m), s = height / (box.max.y - box.min.y), g = new THREE.Group();
    m.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2); g.add(m); g.scale.setScalar(s);
    return g;
  }
  // Separa la rueda de la rueca (piezas conexas dentro del aro) para que pueda girar
  let wheelParts = null;
  function spinningWheel() {
    if (!wheelParts) {
      const g = geos.spinning_wheel_01[0].geo, P = g.attributes.position, I = g.index.array, par = new Int32Array(P.count), at = {};
      const find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
      for (let i = 0; i < P.count; i++) { par[i] = i; const k = Math.round(P.getX(i) * 4e3) + "," + Math.round(P.getY(i) * 4e3) + "," + Math.round(P.getZ(i) * 4e3); if (k in at) par[find(i)] = find(at[k]); else at[k] = i; }
      for (let i = 0; i < I.length; i += 3) { par[find(I[i + 1])] = find(I[i]); par[find(I[i + 2])] = find(I[i]); }
      const box = {}; for (let i = 0; i < P.count; i++) (box[find(i)] = box[find(i)] || new THREE.Box3()).expandByPoint(new THREE.Vector3().fromBufferAttribute(P, i));
      const round = Object.values(box).filter(b => { const y = b.max.y - b.min.y, z = b.max.z - b.min.z; return Math.abs(y / z - 1) < .06 && b.max.x - b.min.x < .08; }).sort((a, b) => b.max.y - b.min.y - a.max.y + a.min.y)[0];
      const c = round.getCenter(new THREE.Vector3()), R = (round.max.y - round.min.y) / 2, on = {};
      for (const k in box) { const b = box[k], q = b.getCenter(new THREE.Vector3()); on[k] = b === round || (Math.hypot(q.y - c.y, q.z - c.z) < R && Math.abs(b.min.y - c.y) < R && Math.abs(b.max.y - c.y) < R && Math.abs(b.min.z - c.z) < R && Math.abs(b.max.z - c.z) < R && b.min.x > c.x - .05 && b.max.x < c.x + .05); }
      const sel = v => { const o = []; for (let i = 0; i < I.length; i += 3) if (!!on[find(I[i])] === v) o.push(I[i], I[i + 1], I[i + 2]); const x = g.clone(); x.setIndex(o); x.userData.shared = true; return x; };
      wheelParts = { c, frame: sel(false), wheel: sel(true).translate(-c.x, -c.y, -c.z) };
    }
    const mat = mats.spinning_wheel_01[0], frame = new THREE.Mesh(wheelParts.frame, mat), wheel = new THREE.Group(), w = new THREE.Mesh(wheelParts.wheel, mat), g = new THREE.Group();
    [frame, w].forEach(m => { m.castShadow = m.receiveShadow = true; }); wheel.add(w); wheel.position.copy(wheelParts.c); g.add(frame, wheel);
    return { group: g, wheel };
  }
  // Material PBR a partir de una textura; rep = repeticiones por metro (las cajas llevan UV en metros)
  const surfCache = {};
  function surface(name, rep = 0.5, o = {}) {
    const key = name + rep + JSON.stringify(o);
    if (surfCache[key]) return surfCache[key];
    const c = t => { if (!t) return null; const x = t.clone(); x.source = t.source; x.repeat.set(rep, rep); x.needsUpdate = true; return x; };
    const T = tex[name], m = new THREE.MeshStandardMaterial(Object.assign({ map: c(T.map), normalMap: c(T.nor), roughnessMap: c(T.rough), roughness: 1, metalness: 0 }, o));
    m.userData.shared = true;
    return surfCache[key] = m;
  }
  return { load, model, prop, spinningWheel, surface, tex, geos, mats };
})();
