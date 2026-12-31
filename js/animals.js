// ============================================================
// SANGRE Y LANA — Oveja y lobo con esqueleto, vellón y pelaje por capas
// ============================================================
window.Animals = (function () {
  const NOISE = `
    float h31(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float cutAt(float c){ return c < .01 ? -1. : .22 + .56 * c; } // el ruido se agrupa en torno a 0.5
    float shorn(vec3 p){ return vn(p * 7.) * .72 + vn(p * 19.) * .28; }`;
  const U = v => ({ value: v });

  // Material estándar ampliado: vertex añade desplazamiento, frag tiñe diffuseColor y da relieve (float bump)
  function furMat(uniforms, vert, frag, o = {}, key) {
    const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.95, metalness: 0 }, Object.fromEntries(Object.entries(o).filter(x => x[0] !== "shell"))));
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, uniforms);
      const decl = Object.keys(uniforms).map(k => { const v = uniforms[k].value; return `uniform ${v && v.isTexture ? "sampler2D" : v && v.isColor ? "vec3" : "float"} ${k};`; }).join("\n");
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${decl}\nattribute vec4 aMask; ${o.shell ? "attribute float aShell; varying float vShell;" : ""} varying vec3 vRest; varying vec3 vRestN; varying vec4 vMask;\n${NOISE}`)
        .replace("#include <begin_vertex>", `vec3 transformed = position; vRest = position; vRestN = normal; vMask = aMask; ${o.shell ? "vShell = aShell;" : ""}\n${vert}`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${decl}\n${o.shell ? "varying float vShell;" : ""} varying vec3 vRest; varying vec3 vRestN; varying vec4 vMask;\n${NOISE}`)
        .replace("#include <map_fragment>", `float bump = 0., rgh = 1.;\n${frag}`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = roughness * rgh;")
        .replace("#include <normal_fragment_maps>", `{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 gr = sign(det) * (dFdx(bump) * r1 + dFdy(bump) * r2); normal = normalize(abs(det) * normal - gr); }`);
    };
    m.customProgramCacheKey = () => key;
    return m;
  }

  function shellGeo(base, n) { // la misma malla repetida en capas (una sola llamada de dibujo)
    const g = new THREE.InstancedBufferGeometry(); g.index = base.index;
    for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
    g.setAttribute("aShell", new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => (i + 1) / n), 1));
    g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .7, 0), 1.3); g.userData.shared = true;
    return g;
  }
  const lods = {}; // nombre → [cerca, medio, lejos]
  const lod = (key, base, counts) => lods[key] || (lods[key] = counts.map(n => shellGeo(base, n)));
  const eyeGeo = new THREE.SphereGeometry(1, 16, 12); eyeGeo.userData.shared = true;

  function rig(meta) {
    const bones = meta.bones.map(b => { const x = new THREE.Bone(); x.name = b.n; return x; });
    meta.bones.forEach((b, i) => { const p = b.par >= 0 ? meta.bones[b.par].at : [0, 0, 0]; bones[i].position.set(b.at[0] - p[0], b.at[1] - p[1], b.at[2] - p[2]); if (b.par >= 0) bones[b.par].add(bones[i]); });
    bones[0].updateMatrixWorld(true);
    return { bones, skel: new THREE.Skeleton(bones), by: Object.fromEntries(meta.bones.map((b, i) => [b.n, bones[i]])) };
  }
  function animal(name) {
    const src = window.Assets.geos[name], group = new THREE.Group(), r = rig(src.meta);
    group.add(r.bones[0]);
    const at = Object.fromEntries(src.meta.bones.map(b => [b.n, b.at]));
    const add = (geo, mat, shadow = true) => {
      const m = new THREE.SkinnedMesh(geo, mat); m.castShadow = shadow; m.receiveShadow = true; m.bind(r.skel, new THREE.Matrix4());
      if (!geo.boundingSphere) geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .7, 0), 1.3);
      group.add(m); return m;
    };
    const onHead = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x - at.head[0], y - at.head[1], z - at.head[2]); r.by.head.add(m); return m; };
    return { src, group, r, add, onHead };
  }

  // Ojo con iris y pupila pintados (pupila horizontal en la oveja, redonda en el lobo)
  const eyeTex = {};
  function eyeMat(iris, sheep, glow) {
    const key = iris + sheep;
    if (!eyeTex[key]) {
      const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
      x.fillStyle = "#120c0a"; x.fillRect(0, 0, 128, 128);
      const g = x.createRadialGradient(64, 64, 4, 64, 64, 34); g.addColorStop(0, "#" + iris.toString(16).padStart(6, "0")); g.addColorStop(.75, "#" + iris.toString(16).padStart(6, "0")); g.addColorStop(1, "#1a0f0a");
      x.fillStyle = g; x.beginPath(); x.arc(64, 64, 34, 0, 7); x.fill(); x.fillStyle = "#050304"; x.beginPath(); if (sheep) x.ellipse(64, 64, 24, 9, 0, 0, 7); else x.arc(64, 64, 11, 0, 7); x.fill();
      eyeTex[key] = new THREE.CanvasTexture(c); eyeTex[key].encoding = THREE.sRGBEncoding;
    }
    const m = new THREE.MeshStandardMaterial({ map: eyeTex[key], roughness: .06, metalness: 0, emissive: 0xffffff, emissiveMap: eyeTex[key], emissiveIntensity: glow });
    m.userData.shared = true; return m;
  }
  const eyeMats = {};
  function eyes(a, iris, sheep, glow) {
    const m = eyeMats[iris + "|" + sheep] || (eyeMats[iris + "|" + sheep] = eyeMat(iris, sheep, glow)), e = a.src.meta.eyes;
    [-1, 1].forEach(s => { const o = a.onHead(eyeGeo, m, s * e[0], e[1], e[2]); o.scale.setScalar(e[3]); o.rotation.y = s * (sheep ? 1.15 : .62) - Math.PI / 2; o.rotation.x = -.05; });
  }

  // -------------------- oveja --------------------
  const SHEEP = { // face: cara; wool: escala del rizo; fuzz: largo de la pelusa; dirt: suciedad
    white:  { face: 0xb9a48c, skin: 0xd9a493, eye: 0x7a5524, curl: 3.2, fuzz: .020, dirt: .55, glow: .04 },
    merino: { face: 0xd8c4b0, skin: 0xe0b0a2, eye: 0x6e4d22, curl: 5.5, fuzz: .013, dirt: .5, glow: .04 },
    red:    { face: 0x2a0d10, skin: 0xb8525d, eye: 0xff2a1c, curl: 3.0, fuzz: .026, dirt: .35, glow: 1.4 },
    horned: { face: 0x4a3222, skin: 0xcf9f86, eye: 0xe09a3a, curl: 2.3, fuzz: .044, dirt: .7, glow: .1 },
    black:  { face: 0x0c0a10, skin: 0x54445e, eye: 0xa63cff, curl: 3.0, fuzz: .032, dirt: .1, glow: 2.2 },
    lunar:  { face: 0x9fb2d6, skin: 0xbccbea, eye: 0xd6e8ff, curl: 3.8, fuzz: .030, dirt: 0, glow: 1.8 }
  };
  function hornGeo(turns, r0, thick, out) { // espiral con anillos de crecimiento
    const pts = 64, rad = 10, P = [], I = [];
    for (let i = 0; i <= pts; i++) {
      const t = i / pts, a = t * turns * 6.283, r = r0 * (1 - t * .55), c = new THREE.Vector3(out * t + .01, Math.cos(a) * r - r0 * .55, -Math.sin(a) * r), th = thick * Math.pow(1 - t, .7) * (1 + .10 * Math.sin(t * 150)) + .002;
      const tan = new THREE.Vector3(out / (turns * 6.283), -Math.sin(a) * r, -Math.cos(a) * r).normalize(), n = new THREE.Vector3(1, 0, 0).addScaledVector(tan, -tan.x).normalize(), b = tan.clone().cross(n);
      for (let j = 0; j < rad; j++) { const u = j / rad * 6.283; P.push(...c.clone().addScaledVector(n, Math.cos(u) * th * 1.15).addScaledVector(b, Math.sin(u) * th).toArray()); if (i < pts) { const A = i * rad + j, B = i * rad + (j + 1) % rad; I.push(A, A + rad, B, B, A + rad, B + rad); } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.userData.shared = true; return g;
  }
  let horns = null;

  function sheep(type) {
    const id = type.id, L = SHEEP[id], a = animal("oveja"), P = a.src.parts;
    const u = { uCut: U(0), uWool: U(new THREE.Color(type.woolColor)), uFace: U(new THREE.Color(L.face)), uSkin: U(new THREE.Color(L.skin)), uCurl: U(L.curl), uFuzz: U(L.fuzz), uDirt: U(L.dirt), uGlow: U(id === "lunar" ? .35 : id === "red" ? .06 : 0) };
    const skinMat = furMat({ uCut: u.uCut, uFace: u.uFace, uSkin: u.uSkin }, "", `
      float hair = vn(vRest * vec3(420., 90., 160.)), blot = vn(vRest * 14.);
      vec3 col = mix(uSkin * (.82 + .3 * blot), uFace * (.62 + .62 * hair) * (.85 + .3 * blot), vMask.r);
      col = mix(col, vec3(.36, .17, .15) * (.7 + .5 * hair), vMask.b * .55);
      col = mix(col, vec3(.030, .022, .020), smoothstep(.25, .8, vMask.g));
      float cutB = smoothstep(.60, .74, shorn(vRest * 1.3 + 4.)) * smoothstep(.05, .5, uCut) * (1. - vMask.r);
      float scr = smoothstep(.70, .76, vn(vRest * vec3(16., 60., 9.)) + .16 * (vn(vRest * 5. + 2.) - .5)) * smoothstep(.1, .5, uCut) * (1. - vMask.r);
      float bl = max(cutB, scr); col = mix(col, vec3(.20, .004, .008), bl * .92);
      diffuseColor.rgb = col; bump = hair * .0011 * (1. - bl); rgh = mix(mix(.9, .38, vMask.g), .16, bl);`, {}, "piel");
    const cutV = `float cn = shorn(position); float gone = smoothstep(cn - .10, cn + .10, cutAt(uCut)); transformed -= normal * .055 * gone;`;
    const cutF = `float cn = shorn(vRest); if (cn < cutAt(uCut)) discard; float edge = 1. - smoothstep(0., .07, cn - cutAt(uCut)); edge *= step(.01, uCut);`;
    const woolCol = `vec3 wq = vRest * uCurl * 26.; wq += vec3(vn(wq * .5), vn(wq * .5 + 11.), vn(wq * .5 + 23.)) * 2.2; float wl = .30 + .38 * (1. - abs(vn(wq) * 2. - 1.)) + .20 * vn(wq * 2.7);
      float big = vn(vRest * 5.); vec3 col = uWool * (.50 + .95 * wl) * mix(.42, 1.12, vMask.r) * (.86 + .28 * big);
      float dirt = uDirt * smoothstep(.80, .42, vRest.y + big * .22) ; col = mix(col, vec3(.10, .062, .035) * (.6 + wl), dirt * .75);
      col = mix(col, vec3(.26, .008, .014), min(.9, edge * .8 + smoothstep(.70, .76, vn(vRest * 11. + 9.)) * smoothstep(.02, .25, uCut) * .7));`;
    const fleeceMat = furMat(u, cutV, `${cutF} ${woolCol} diffuseColor.rgb = col; bump = wl * .013; totalEmissiveRadiance += uWool * uGlow * (.4 + wl);`.replace(/totalEmissiveRadiance.*?;/, ""), { side: THREE.DoubleSide }, "vellon");
    const fuzzMat = furMat(u, `${cutV} transformed += (normal + vec3(0., -.55, 0.) * aShell) * uFuzz * aShell;`, `${cutF}
      vec3 q = vRest * 170. + vec3(vn(vRest * 40.), vn(vRest * 40. + 7.), vn(vRest * 40. + 3.)) * 3. * (1. + vShell); vec3 ic = floor(q); float rnd = h31(ic); vec3 o = fract(q) - .5;
      if (length(o - (rnd - .5) * .3) > mix(.62, .20, vShell) || rnd < vShell * .85) discard;
      ${woolCol} diffuseColor.rgb = col * mix(.75, 1.25, vShell);`, { shell: true }, "pelusa");
    if (u.uGlow.value) [fleeceMat, fuzzMat].forEach(m => { m.emissive.set(type.woolColor); m.emissiveIntensity = u.uGlow.value; });

    const skin = [a.add(P.piel, skinMat), a.add(P.cabeza, skinMat)], fleece = a.add(P.vellon, fleeceMat);
    const L3 = lod("pelusa", P.vellon, [9, 5, 2]), fuzz = a.add(L3[1], fuzzMat, false);
    eyes(a, L.eye, true, L.glow);
    if (id === "horned" || id === "black") {
      horns = horns || { horned: hornGeo(1.25, .125, .040, .13), black: hornGeo(.62, .17, .024, .10) };
      const hm = new THREE.MeshStandardMaterial({ color: id === "black" ? 0x1a1420 : 0x8a7352, roughness: .48, emissive: id === "black" ? 0x2a0850 : 0, emissiveIntensity: .5 });
      [-1, 1].forEach(s => { const h = a.onHead(horns[id], hm, s * .052, 1.235, .715); h.scale.x = s; h.castShadow = true; if (s < 0) h.material = hm.clone(), h.material.side = THREE.BackSide; h.material.side = s < 0 ? THREE.DoubleSide : THREE.FrontSide; });
    }
    return {
      group: a.group, bones: a.r.by, id,
      // ratio de lana restante 1..0: el vellón se arranca a jirones
      setWool(ratio) { u.uCut.value = 1 - ratio; fleece.visible = fuzz.visible = ratio > .02; fleece.castShadow = ratio > .3; },
      setLod(d) { fuzz.geometry = L3[d < 9 ? 0 : d < 20 ? 1 : 2]; }
    };
  }

  // -------------------- lobo --------------------
  function wolf(level, wild) {
    const a = animal("lobo"), P = a.src.parts;
    const back = wild ? 0x3a2a1c : level >= 10 ? 0x060508 : level >= 6 ? 0x0d0a10 : level >= 3 ? 0x1c191c : 0x35322f, belly = wild ? 0x9a7c58 : level >= 10 ? 0x1c161f : level >= 6 ? 0x3a2024 : level >= 3 ? 0x6a615c : 0xa39a8e;
    const u = { uBack: U(new THREE.Color(back)), uBelly: U(new THREE.Color(belly)), uLen: U(wild ? .062 : .056) };
    const col = `float band = vn(vRest * vec3(26., 14., 9.)); float k = clamp(vMask.r * 1.25 - .2 + (band - .5) * .7, 0., 1.); vec3 col = mix(uBelly, uBack, k); col = mix(col, uBelly * vec3(1.1, .8, .62), .35 * (1. - vMask.r) * band);`;
    const base = furMat(u, "", `${col} float hr = vn(vRest * vec3(300., 160., 120.)); col *= mix(.38, .95, 1. - vMask.a) * (.7 + .5 * hr); col = mix(col, vec3(.22, .11, .10), vMask.b * .6 * smoothstep(.2, .6, vRestN.z)); col = mix(col, vec3(.012), smoothstep(.3, .7, vMask.g)); diffuseColor.rgb = col; bump = hr * .001; rgh = mix(.95, .3, smoothstep(.3, .7, vMask.g));`, {}, "lobo");
    const fur = furMat(u, `float cl = vn(position * 30.); vec3 comb = vec3(0., -.55, -.95) * aShell * aShell; transformed += (normal * (.55 + .45 * cl) + comb) * uLen * aMask.a * aShell;`, `
      if (vMask.a < .13) discard; vec3 q = vRest * 210.; float rnd = h31(floor(q)); vec3 o = fract(q) - .5; float clump = vn(vRest * 34.);
      if (length(o) > mix(.70, .12, vShell) || rnd * .75 + clump * .45 < vShell) discard;
      ${col} diffuseColor.rgb = col * mix(.42, 1.28, vShell) * (.8 + .4 * rnd);`, { shell: true, roughness: .8 }, "pelaje");
    const parts = [a.add(P.piel, base), a.add(P.cabeza, base)], B = lod("pB", P.piel, [18, 9, 4]), H = lod("pH", P.cabeza, [14, 7, 3]), fb = a.add(B[1], fur, false), fh = a.add(H[1], fur, false);
    eyes(a, wild ? 0xc9e04a : level >= 4 ? 0xff2418 : 0xffb02a, false, level >= 4 || wild ? 1.5 : .5);
    return { group: a.group, bones: a.r.by, setLod(d) { const i = d < 8 ? 0 : d < 20 ? 1 : 2; fb.geometry = B[i]; fh.geometry = H[i]; } };
  }
  return { sheep, wolf, furMat };
})();
