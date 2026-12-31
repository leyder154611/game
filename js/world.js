// ============================================================
// SANGRE Y LANA — Valle nocturno
// Paleta única: ciruela (noche), carmesí (sangre), hueso (lana) y latón (luz)
// ============================================================

window.WorldBuilder = (function () {
  const CFG = window.GAME_CONFIG;
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; // mismo valle en cada partida

  function canvasTexture(w, h, draw) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    return new THREE.CanvasTexture(c);
  }

  // Mapa de zonas del suelo: rojo = camino, verde = hojarasca, azul = sangre
  function paintMask(size) {
    const c = canvasTexture(size, size, ctx => {
      const S = size / 180, P = v => (v + 90) * S;
      const blot = (x, z, r, color, a) => { const g = ctx.createRadialGradient(P(x), P(z), 0, P(x), P(z), r * S); g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(P(x - r), P(z - r), r * 2 * S, r * 2 * S); ctx.globalAlpha = 1; };
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, size, size); ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 260; i++) blot((rnd() - 0.5) * 170, (rnd() - 0.5) * 170, 3 + rnd() * 9, "#0f0", 0.3);
      for (let i = 0; i < 150; i++) { const a = rnd() * 6.28, d = 48 + rnd() * 40; blot(Math.cos(a) * d, Math.sin(a) * d, 12, "#0f0", 0.6); }
      for (let i = 0; i < 90; i++) blot((rnd() - 0.5) * 90, (rnd() - 0.5) * 84, 1 + rnd() * 3, "#f00", 0.3);
      ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.globalCompositeOperation = "source-over";
      const path = pts => [[6.4, 0.25], [5, 0.4], [3.4, 0.8], [2.2, 1]].forEach(([w, a]) => {
        ctx.globalAlpha = a; ctx.strokeStyle = "#f00"; ctx.lineWidth = w * S; ctx.beginPath(); ctx.moveTo(P(pts[0][0]), P(pts[0][1]));
        for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(P(pts[i][0]), P(pts[i][1]), P((pts[i][0] + pts[i + 1][0]) / 2), P((pts[i][1] + pts[i + 1][1]) / 2));
        const e = pts[pts.length - 1]; ctx.lineTo(P(e[0]), P(e[1])); ctx.stroke(); ctx.globalAlpha = 1;
      });
      path([[0, -4], [0.8, 4], [-0.8, 12], [0, 21]]); path([[0, 4], [-8, 2.2], [-16, 5], [-24, 4]]); path([[0, 4], [8, 5], [14, 1.5], [21, 0]]);
      path([[0, 18], [12, 21], [24, 23], [33, 26]]); path([[-1, 18], [-11, 24], [-20, 26], [-34, 25]]);
      blot(0, -5, 7, "#f00", 0.9); blot(-28, 4, 13, "#f00", 1); ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 40; i++) blot((rnd() - 0.5) * 30, -16 + (rnd() - 0.5) * 24, 1 + rnd() * 3, "#f00", 0.35);
      blot(-28, 4, 4.2, "#00f", 0.55); for (let i = 0; i < 12; i++) { const a = rnd() * 6.28, d = 1.6 + rnd() * 3.8; blot(-28 + Math.cos(a) * d, 4 + Math.sin(a) * d, .55 + rnd() * 1.1, "#00f", 0.5); }
    });
    c.flipY = false; return c;
  }

  function createSign(title, subtitle, accent) {
    const map = canvasTexture(640, 200, ctx => {
      ctx.fillStyle = "#2a1a16"; ctx.beginPath(); ctx.moveTo(16, 24); ctx.lineTo(624, 14); ctx.lineTo(630, 182); ctx.lineTo(10, 188); ctx.fill();
      ctx.globalAlpha = 0.35; ctx.strokeStyle = "#120a09"; ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(14, 32 + i * 18); ctx.bezierCurveTo(200, 24 + i * 19, 400, 42 + i * 17, 628, 28 + i * 18); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.strokeRect(30, 34, 580, 134);
      ctx.textAlign = "center"; ctx.fillStyle = "#f4e7d2"; ctx.font = "600 56px 'Palatino Linotype', Palatino, Georgia, serif"; ctx.fillText(title, 320, 100, 550);
      ctx.fillStyle = "#cbb39a"; ctx.font = "italic 30px 'Palatino Linotype', Palatino, Georgia, serif"; ctx.fillText(subtitle, 320, 145, 550);
    });
    map.anisotropy = 4;
    return map;
  }

  function build(scene) {
    const A = window.Assets, flames = [], swayers = [], walls = [], posts = [];
    const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, shadow = true) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
    };
    // Caja con UV en metros y la veta a lo largo del lado mayor
    const box = (w, h, d, up = false) => {
      const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, S = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], ou = rnd() * 7, ov = rnd() * 7;
      for (let i = 0; i < 24; i++) { const [a, b] = S[i >> 2], u = uv.getX(i) * a, v = uv.getY(i) * b; if (!up && b > a) uv.setXY(i, v + ou, u + ov); else uv.setXY(i, u + ou, v + ov); }
      return g;
    };
    const cyl = (a, b, h, n = 14) => { const g = new THREE.CylinderGeometry(a, b, h, n), uv = g.attributes.uv, o = rnd() * 5; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * h + o, uv.getX(i) * 6.28 * Math.max(a, b) + o); return g; };
    const at = (o, x, y, z, ry = 0, parent = scene) => { o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); return o; };
    const col = (r, g, b) => new THREE.Color(r, g, b);
    const wood = A.surface("dark_wooden_planks", 0.5, { color: 0xffe2c4 }), darkWood = A.surface("dark_wooden_planks", 0.5, { color: 0xa38a76 }), boards = A.surface("weathered_planks", 0.45, { color: 0xffffff });
    [wood].forEach(m => m.color.multiplyScalar(1.9));
    const wall = A.surface("castle_wall_slates", 0.34, { color: 0xcfc4bc }), roofMat = A.surface("grey_roof_tiles", 0.42, { color: 0xa88c8c }), cobble = A.surface("cobblestone_floor_08", 0.45, { color: 0x9a8f90 });
    const cloth = A.surface("rough_linen", 1.2, { color: 0x8c0c20, side: THREE.DoubleSide, map: null }), linen = A.surface("rough_linen", 1.2, { color: 0xcdbb9c, side: THREE.DoubleSide, map: null });
    const iron = new THREE.MeshStandardMaterial({ color: 0x2c2a2c, metalness: 0.85, roughness: 0.45 });

    // ---------------- cielo ----------------
    scene.fog = new THREE.FogExp2(0x15121f, 0.0135);
    const skyTex = A.tex.cielo.map; skyTex.wrapT = THREE.ClampToEdgeWrapping; skyTex.minFilter = THREE.LinearFilter; skyTex.generateMipmaps = false;
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { map: { value: skyTex }, tint: { value: col(0.36, 0.27, 0.42) }, low: { value: new THREE.Color(0x15121f) } },
      vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: `varying vec3 d; uniform sampler2D map; uniform vec3 tint; uniform vec3 low; void main(){ vec3 n = normalize(d); float u = atan(n.z, n.x) / 6.28318 + .5; float v = acos(clamp(n.y,-1.,1.)) / 1.570796;
        vec3 c = textureLod(map, vec2(fract(u + .273), min(v * 1.08, .992)), 0.).rgb; c = pow(c, vec3(1.75)) * tint; c = mix(c, low, smoothstep(.17, -.02, n.y)); gl_FragColor = vec4(c, 1.); }`.replace("textureLod(map, vec2(fract(u + .2115), min(v, .992)), 0.)", "texture2D(map, vec2(fract(u + .2115), min(v, .992)))")
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 24), skyMat); sky.frustumCulled = false; scene.add(sky);

    const glowTex = canvasTexture(128, 128, ctx => { const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.3, "rgba(255,255,255,.35)"); g.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128); });
    const sprite = (map, color, s, x, y, z, o = 1, fog = false, blend = THREE.AdditiveBlending) => {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity: o, depthWrite: false, fog, blending: blend })); m.scale.set(s, s, 1); m.position.set(x, y, z); scene.add(m); return m;
    };
    const halo = sprite(glowTex, 0xa8b0e0, 80, 62, 58, -118, 0.26);
    const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 48, 32), new THREE.MeshBasicMaterial({ map: A.tex.luna.map, fog: false })); // mapa real de la Luna (NASA)
    A.tex.luna.map.flipY = true; A.tex.luna.map.needsUpdate = true;
    moon.material.color.setRGB(1.32, 1.26, 1.18); moon.position.set(60, 56, -114); moon.lookAt(0, 0, 0); moon.rotateY(-Math.PI / 2); scene.add(moon);

    const hemi = new THREE.HemisphereLight(0x8c86b8, 0x2a2018, 0.32); scene.add(hemi);
    const moonLight = new THREE.DirectionalLight(0xc4c8e8, 1.0), sunDir = new THREE.Vector3(38, 46, -50);
    moonLight.castShadow = true; moonLight.shadow.mapSize.set(2048, 2048);
    Object.assign(moonLight.shadow.camera, { near: 5, far: 150, left: -34, right: 34, top: 34, bottom: -34 });
    moonLight.shadow.bias = -0.0006; moonLight.shadow.normalBias = 0.035;
    scene.add(moonLight, moonLight.target);

    // Sierra lejana: perfil continuo con ruido
    [[158, 30, 0x1d1726, 1.7], [132, 17, 0x17121d, 4.1]].forEach(([r, h, c, ph]) => {
      const P = [], I = [], n = 240; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; let y = 0; [[3, 1], [7, .55], [17, .28], [41, .13], [97, .05]].forEach(([f, k]) => { y += Math.abs(Math.sin(a * f + ph * f)) * k; }); P.push(Math.cos(a) * r, -6, Math.sin(a) * r, Math.cos(a) * r, 3 + y * h * .62, Math.sin(a) * r); if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, fog: false, side: THREE.DoubleSide })));
    });
    const castle = new THREE.Group(), sil = new THREE.MeshBasicMaterial({ color: 0x0b0810, fog: false }), lit = new THREE.MeshBasicMaterial({ color: 0xffb25a, fog: false });
    [[0, 5, 30], [-8, 3.2, 20], [8, 3.6, 24], [15, 2.6, 14], [-14, 2.4, 13], [4, 1.6, 34]].forEach(([x, w, h]) => {
      add(new THREE.CylinderGeometry(w, w * 1.08, h, 16), sil, x, h / 2, 0, castle, false); add(new THREE.CylinderGeometry(w * 1.18, w, 1.4, 16), sil, x, h, 0, castle, false); add(new THREE.ConeGeometry(w * 1.2, w * 2.8, 16), sil, x, h + 0.6 + w * 1.4, 0, castle, false);
      for (let k = 0; k < 3; k++) if (rnd() < .75) add(new THREE.PlaneGeometry(.45, 1.2), lit, x + (rnd() - .5) * w, h * (.45 + k * .18), w * 1.1, castle, false);
    });
    add(new THREE.BoxGeometry(34, 11, 3), sil, 0, 5, 0, castle, false);
    castle.position.set(-46, 11, -108); castle.rotation.y = 0.35; scene.add(castle);

    // ---------------- terreno ----------------
    const geo = new THREE.PlaneGeometry(180, 180, 90, 90); geo.rotateX(-Math.PI / 2);
    const pa = geo.attributes.position;
    const height = (x, z) => { const d = Math.max(Math.abs(x) - 1, Math.abs(z) + 3, Math.hypot(x, z) * 0.9); return d < 44 ? 0 : Math.max(0, (d - 44) * 0.24 + Math.sin(x * 0.17) * Math.cos(z * 0.13) * 1.8); };
    for (let i = 0; i < pa.count; i++) pa.setY(i, height(pa.getX(i), pa.getZ(i)));
    geo.computeVertexNormals();
    const mask = paintMask(1024), grassT = A.tex.leafy_grass, mudT = A.tex.forest_ground_04, leafT = A.tex.brown_mud_leaves_01;
    const ground = new THREE.MeshStandardMaterial({ map: grassT.map, normalMap: grassT.nor, roughness: 0.95 });
    ground.onBeforeCompile = s => {
      Object.assign(s.uniforms, { tMask: { value: mask }, tMud: { value: mudT.map }, tMudN: { value: mudT.nor }, tLeaf: { value: leafT.map }, tLeafN: { value: leafT.nor } });
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = position.xz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
        varying vec2 vW; uniform sampler2D tMask, tMud, tMudN, tLeaf, tLeafN; vec4 gM; float gWet;
        vec4 duo(sampler2D t, vec2 p){ return mix(texture2D(t, p), texture2D(t, vec2(-p.y, p.x) * .37 + .3), .42); }`)
        .replace("#include <map_fragment>", `
          gM = texture2D(tMask, vW / 180. + .5); vec2 gp = vW * .55;
          vec3 g1 = duo(map, gp).rgb * vec3(.40, .52, .34), g2 = duo(tMud, gp * .9).rgb, g3 = duo(tLeaf, gp * .8).rgb * vec3(.42, .50, .40);
          float lum = dot(g2, vec3(.333)); float path = smoothstep(.35, .62, gM.r + (lum - .22) * .7); vec3 gc = mix(mix(g1, g3, smoothstep(.3, .7, gM.g)), g2 * vec3(.62, .58, .56), path);
          gWet = smoothstep(.45, .8, gM.b + (.25 - lum) * .8); gc = mix(gc, gc * vec3(.42, .10, .09), gM.b * .85); gc *= .82 + .36 * texture2D(tMud, vW * .013).g / .25 * .5; diffuseColor.rgb = gc;`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(mix(.96, .78, gM.r), .16, gWet * gM.b);")
        .replace("#include <normal_fragment_maps>", `{ vec2 gp = vW * .55; vec3 a = texture2D(normalMap, gp).xyz, b = texture2D(tMudN, gp * .9).xyz, c = texture2D(tLeafN, gp * .8).xyz; vec3 mapN = mix(mix(a, c, smoothstep(.3, .7, gM.g)), b, smoothstep(.35, .62, gM.r)) * 2. - 1.; mapN.xy *= 1.25 * (1. - gWet * .8); normal = normalize(normal + (viewMatrix * vec4(mapN.x, 0., -mapN.y, 0.)).xyz); }`);
    };
    add(geo, ground, 0, 0, 0, scene, false);

    // Vegetación en instancias, por parcelas que se apagan con la distancia
    const dummy = new THREE.Object3D(), patches = [];
    const nearPath = (x, z) => (Math.abs(x) < 2.6 && z > -5 && z < 24) || (Math.abs(z - 3) < 2.6 && Math.abs(x) < 26);
    const inside = (x, z) => (Math.abs(x - 28) < 9 && Math.abs(z) < 12) || Math.hypot(x + 28, z - 4) < 8 || Math.hypot(x, z - 22) < 6.4;
    const wind = { value: 0 };
    const recenter = p => { const g = p.geo.clone(); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, 0, -(b.min.z + b.max.z) / 2); return g; };
    const windy = (src, tint) => { const m = src.clone(); m.color.set(tint); m.alphaTest = 0.45; m.aoMap = null; m.onBeforeCompile = s => { s.uniforms.uT = wind; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec4 wp = instanceMatrix * vec4(0.,0.,0.,1.); float sw = position.y * position.y * 1.6; transformed.x += sin(uT * 1.4 + wp.x * .35 + wp.z * .2) * sw; transformed.z += cos(uT * 1.1 + wp.z * .4) * sw * .7;\n#endif"); }; m.customProgramCacheKey = () => "viento"; return m; };
    function field(names, model, tint, count, cell, far, scale) {
      const mat = windy(A.mats[model][0], tint), gs = names.map(n => recenter(A.geos[model].find(p => p.name.includes(n)))), by = {};
      for (let i = 0; i < count; i++) {
        const x = (rnd() - .5) * 104, z = (rnd() - .5) * 96; if (nearPath(x, z) || inside(x, z)) continue;
        const pen = Math.abs(x) < 16.5 && z > -29.5 && z < -2.5; if (pen && rnd() < .45) continue;
        const k = Math.floor(x / cell) + "," + Math.floor(z / cell) + "," + i % gs.length; (by[k] = by[k] || []).push([x, z, scale * (.65 + rnd() * .9) * (pen ? .6 : 1)]);
      }
      for (const k in by) {
        const [cx, cz, v] = k.split(",").map(Number), m = new THREE.InstancedMesh(gs[v], mat, by[k].length);
        by[k].forEach(([x, z, s], i) => { dummy.position.set(x, height(x, z) - .01, z); dummy.rotation.set(0, rnd() * 6.28, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
        m.receiveShadow = true; m.frustumCulled = false; scene.add(m); patches.push({ m, x: (cx + .5) * cell, z: (cz + .5) * cell, far });
      }
    }
    // Hierba: matas de briznas curvas; el color varía por instancia
    const tuftGeo = n => {
      const P = [], C = [], N = [], I = [];
      for (let b = 0; b < n; b++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * .20, x = Math.cos(a) * d, z = Math.sin(a) * d, f = rnd() * 6.28, h = .14 + rnd() * .20, l = h * (.25 + rnd() * .6), w = .0055 + rnd() * .004, o = P.length / 3, sx = -Math.sin(f) * w, sz = Math.cos(f) * w, dry = rnd() < .25;
        for (let k = 0; k <= 3; k++) { const t = k / 3, q = 1 - t * .95, y = h * t * (1 - t * .15), e = l * t * t; [-1, 1].forEach(s => { P.push(x + Math.cos(f) * e + sx * s * q, y, z + Math.sin(f) * e + sz * s * q); N.push(Math.cos(f) * .25, .95, Math.sin(f) * .25); const g = .30 + t * .75; C.push(g * (dry ? 1.5 : .78), g * (dry ? 1.12 : 1), g * (dry ? .55 : .42)); }); if (k < 3) { const i = o + k * 2; I.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
    };
    const bladeMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .85, color: 0x6f7a4c }), bladeGeos = [tuftGeo(26), tuftGeo(30), tuftGeo(22)], byCell = {};
    bladeMat.onBeforeCompile = s => { s.uniforms.uT = wind; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvec4 wp = instanceMatrix * vec4(0.,0.,0.,1.); float sw = position.y * position.y * 1.1; transformed.x += (sin(uT * 1.3 + wp.x * .3 + wp.z * .2) + .4 * sin(uT * 3.1 + wp.x)) * sw; transformed.z += cos(uT * 1.1 + wp.z * .4) * sw * .7;"); };
    for (let i = 0; i < 26000; i++) { const x = (rnd() - .5) * 104, z = (rnd() - .5) * 96; if (nearPath(x, z) || inside(x, z)) continue; const dens = Math.sin(x * .31 + 2) * Math.cos(z * .27) + Math.sin(x * .11 - z * .13); if (dens < -.5 && rnd() < .5) continue; const pen = Math.abs(x) < 16.8 && z > -29.8 && z < -2.2;  const k = Math.floor(x / 10) + "," + Math.floor(z / 10) + "," + i % 3; (byCell[k] = byCell[k] || []).push([x, z, (pen ? .55 : 1) * (.7 + rnd() * .9)]); }
    for (const k in byCell) { const [cx, cz, v] = k.split(",").map(Number), l = byCell[k], m = new THREE.InstancedMesh(bladeGeos[v], bladeMat, l.length); l.forEach(([x, z, s], i) => { dummy.position.set(x, height(x, z) - .01, z); dummy.rotation.set(0, rnd() * 6.28, 0); dummy.scale.set(s, s * (.8 + rnd() * .5), s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); m.receiveShadow = true; m.frustumCulled = false; scene.add(m); patches.push({ m, x: (cx + .5) * 10, z: (cz + .5) * 10, far: 31 }); }
    field(["small_a", "small_b", "tall_a", "tall_c"], "grass_medium_01", 0x8a9a70, 900, 13, 24, 1.3);
    field(["_a", "_d"], "fern_02", 0x9fb088, 190, 26, 40, 1.5);

    // Piedras con musgo
    const rocks = A.geos.rock_moss_set_01.map(p => ({ geo: recenter(p), mat: A.mats.rock_moss_set_01[0] }));
    for (let i = 0; i < 34; i++) { const x = (rnd() - .5) * 96, z = (rnd() - .5) * 88; if (nearPath(x, z) || inside(x, z) || (Math.abs(x) < 18 && z < 0 && z > -31)) continue; const r = rocks[i % 6], m = add(r.geo, r.mat, x, height(x, z) - .05, z, scene, true); m.scale.setScalar(.25 + rnd() * .5); m.rotation.y = rnd() * 6; }

    // Bosque: abetos fotográficos en planos cruzados
    const firTex = A.tex.abeto.map; firTex.wrapS = firTex.wrapT = THREE.ClampToEdgeWrapping;
    const firMat = new THREE.MeshStandardMaterial({ map: firTex, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 1, color: 0x59655a });
    const spots = []; for (let i = 0; i < 900 && spots.length < 420; i++) { const a = rnd() * 6.28, d = 47 + Math.pow(rnd(), 1.3) * 42, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 88 && Math.abs(z) < 88 && (Math.abs(x) > 44 || Math.abs(z) > 40)) spots.push([x, z]); }
    [0, 1, 2].forEach(v => {
      const P = [], N = [], T = [], I = [], w = [.56, .542, .55][v] / 2;
      for (let q = 0; q < 3; q++) { const a = q * Math.PI / 3, c = Math.cos(a), s = Math.sin(a), o = P.length / 3; [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(([x, y]) => { P.push(x * w * c, y, x * w * s); N.push(x * c * .3, .9, x * s * .3); T.push((v + (x + 1) / 2 * .996 + .002) / 3, 1 - y); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I);
      const list = spots.filter((_, i) => i % 3 === v), m = new THREE.InstancedMesh(g, firMat, list.length);
      list.forEach(([x, z], i) => { dummy.position.set(x, height(x, z) - .3, z); dummy.rotation.set((rnd() - .5) * .05, rnd() * 6, (rnd() - .5) * .05); const h = 10 + rnd() * 10; dummy.scale.set(h * (1 + rnd() * .3), h, h * (1 + rnd() * .3)); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
      m.frustumCulled = false; scene.add(m);
    });
    // Troncos secos y tocones cerca del claro
    [[-19, -34, 2.6], [21, -34, 2.2], [-41, 12, 2.8], [41, 14, 2.4], [-14, 36, 2.4], [9, 36, 2]].forEach(([x, z, s], k) => { at(A.prop("dead_quiver_trunk", s * 1.7), x, height(x, z) - .1, z, k); at(A.prop("tree_stump_01", .6), x + 2.2, height(x + 2.2, z + 1) - .08, z + 1, k * 2); });
    [[-22, -20, .6], [22, 13, 2.4]].forEach(([x, z, r]) => at(A.prop("dead_tree_trunk_02", .95), x, -.05, z, r));

    // ---------------- iluminación práctica ----------------
    function lantern(x, z, color = 0xff8a3c, power = 1.6, real = true) {
      const g = new THREE.Group(), side = x > 0 ? -1 : 1;
      add(box(0.13, 2.75, 0.13), darkWood, 0, 1.37, 0, g); add(box(0.75, 0.08, 0.08), darkWood, 0.28, 2.62, 0, g); add(box(0.07, 0.5, 0.07), darkWood, 0.14, 2.42, 0, g).rotation.z = -0.8;
      at(A.prop("wooden_lantern_01", 0.52), 0.55, 2.06, 0, 0, g);
      const flame = add(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color }), 0.55, 2.26, 0, g, false); flame.material.color.multiplyScalar(5); flame.scale.y = 1.8;
      g.position.set(x, 0, z); g.rotation.y = side < 0 ? Math.PI : 0; scene.add(g); posts.push([x, z, .25]);
      const gx = x + side * 0.55, glow = sprite(glowTex, color, 1.5, gx, 2.27, z, 0.4, true);
      let light = null;
      if (real) light = { color, power, range: 19, decay: 1.9, pos: new THREE.Vector3(gx, 2.3, z) };
      flames.push({ flame, light, glow, power, phase: rnd() * 10 });
    }
    function sign(title, sub, accent, x, z, ry) {
      const g = new THREE.Group();
      [-1.35, 1.35].forEach(px => add(box(0.14, 3, 0.14), darkWood, px, 1.5, 0, g));
      const mat = new THREE.MeshStandardMaterial({ map: createSign(title, sub, accent), roughness: 0.85, emissive: 0xffffff, emissiveIntensity: 0.16 }); mat.map.encoding = THREE.sRGBEncoding; mat.emissiveMap = mat.map;
      add(box(3.1, 0.98, 0.1), darkWood, 0, 2.45, 0.05, g); add(new THREE.PlaneGeometry(3.06, 0.95), mat, 0, 2.45, 0.105, g);
      g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    }

    // ---------------- corral ----------------
    const fence = (x1, z1, x2, z2) => {
      const len = Math.hypot(x2 - x1, z2 - z1), g = new THREE.Group(), n = Math.round(len / 2.4);
      for (let i = 0; i <= n; i++) { const p = add(cyl(0.085, 0.11, 1.55 + rnd() * 0.25, 10), wood, (rnd() - 0.5) * 0.05, 0.76, (i / n - 0.5) * len, g); p.rotation.set((rnd() - .5) * .06, rnd() * 6, (rnd() - 0.5) * 0.09); }
      for (let i = 0; i < n; i++) [0.45, 0.88, 1.28].forEach(y => { const r = add(box(0.05, 0.14, len / n + 0.25), rnd() < .4 ? darkWood : wood, 0.1, y + (rnd() - .5) * .05, ((i + .5) / n - .5) * len, g); r.rotation.x = (rnd() - 0.5) * 0.05; });
      g.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2); g.rotation.y = Math.atan2(x2 - x1, z2 - z1); scene.add(g);
    };
    fence(-17, -30, 17, -30); fence(17, -30, 17, -2); fence(-17, -30, -17, -2); fence(-17, -2, -3.5, -2); fence(3.5, -2, 17, -2);
    [-3.5, 3.5].forEach(x => { add(box(0.38, 4.1, 0.38), darkWood, x, 2.05, -2); const b = add(box(0.18, 1.5, 0.18), darkWood, x * .86, 3.3, -2); b.rotation.z = x > 0 ? .75 : -.75; posts.push([x, -2, .4]); });
    add(box(8, 0.32, 0.36), darkWood, 0, 3.95, -2);
    at(A.prop("bull_head", 1.0), 0, 3.35, -1.68, 0);
    lantern(-4.8, -1.2, 0xff8a3c, 1.61); lantern(4.8, -1.2, 0xff8a3c, 1.61);
    sign("Corral", "Desgarra la lana con tus garras", "#b8893e", -7.4, -0.8, 0);

    // Tejado a dos aguas (cumbrera a lo largo de x)
    const gable = (w, d, y, k, parent) => { [-1, 1].forEach(s => { const L = d / 2 / Math.cos(k) + 0.35, r = add(box(w, 0.12, L, true), roofMat, 0, y - Math.sin(k) * L / 2 + .02, s * Math.cos(k) * L / 2, parent); r.rotation.x = s * k; }); add(box(w + .1, 0.18, 0.24), darkWood, 0, y + .06, 0, parent); };
    const barn = new THREE.Group();
    add(box(7.5, 3.4, 0.16, true), boards, 0, 1.7, -1.8, barn); [-3.7, 3.7].forEach(x => add(box(0.16, 3.4, 3.6, true), boards, x, 1.7, 0, barn));
    [-3.7, -1.2, 1.2, 3.7].forEach(x => add(box(0.25, 3.4, 0.25), darkWood, x, 1.7, 1.8, barn)); add(box(7.8, .26, .26), darkWood, 0, 3.35, 1.8, barn);
    gable(8.4, 4.8, 5.05, 0.6, barn); barn.position.set(-10.5, 0, -32.6); scene.add(barn);
    const strawTex = canvasTexture(256, 256, ctx => { ctx.fillStyle = "#6b5222"; ctx.fillRect(0, 0, 256, 256); for (let i = 0; i < 3800; i++) { ctx.strokeStyle = ["#b8964a", "#8d6f30", "#d6b868", "#5a4318"][i % 4]; ctx.lineWidth = .8 + rnd(); const x = rnd() * 256, y = rnd() * 256, a = (rnd() - .5) * 1.3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22); ctx.stroke(); } });
    strawTex.wrapS = strawTex.wrapT = THREE.RepeatWrapping; strawTex.encoding = THREE.sRGBEncoding;
    const hay = new THREE.MeshStandardMaterial({ map: strawTex, bumpMap: strawTex, bumpScale: 0.03, roughness: 1 });
    const bale = (x, y, z, r) => { const g = new THREE.BoxGeometry(1.5, .85, .95, 14, 8, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), n = Math.sin(X * 31 + Y * 17) * Math.cos(Z * 29 + X * 11) * .02, k = 1 - .035 * Math.pow(Math.abs(X / .75) * Math.abs(Y / .42), 4); p.setXYZ(i, X * k + n, Y * k + n, Z * k - n); } g.computeVertexNormals(); const h = add(g, hay, x, y, z); h.rotation.y = r; [-.38, .38].forEach(o => { const t = add(box(.02, .88, .98), darkWood, 0, 0, 0, h, false); t.position.x = o; }); };
    [[-12, -27.6, 0.2, 0], [-10, -28, -0.3, 0], [-11, -27.8, 0.1, 1], [13, -27, 0.5, 0]].forEach(([x, z, r, y]) => bale(x, .43 + y * .85, z, r));

    const T = CFG.TROUGH;
    add(box(3.2, 0.1, 0.95), wood, T.x, 0.42, T.z); [-0.45, 0.45].forEach(z => add(box(3.2, 0.5, 0.08), wood, T.x, 0.68, T.z + z)); [-1.6, 1.6].forEach(x => { add(box(0.08, 0.5, 0.95), wood, T.x + x, 0.68, T.z); add(box(0.16, 0.7, 1), darkWood, T.x + x * 0.8, 0.35, T.z); });
    const hayFill = add(new THREE.BoxGeometry(3, 0.42, 0.78), hay, T.x, 0.68, T.z);

    // ---------------- guarida ----------------
    const W = CFG.ZONES.wolves;
    // Anfiteatro rocoso cerrado al oeste/norte/sur y abierto al camino del este
    for (let i = 0; i < 9; i++) {
      const a = 1.25 + (i / 8) * 3.78;
      const distR = 10.6 + (i % 2) * 0.7;
      const rx = W.x + Math.cos(a) * distR, rz = W.z + Math.sin(a) * distR;
      const r = A.prop("rock_face_01", 4.8 + (i % 3) * 0.85);
      at(r, rx, -0.55, rz, Math.atan2(-Math.cos(a), -Math.sin(a)));
      posts.push([rx, rz, 2.2]);
    }
    for (let i = 0; i < 12; i++) {
      const a = 1.12 + (i / 11) * 4.04;
      const distB = 8.4 + (i % 3) * 0.65;
      const bx = W.x + Math.cos(a) * distB, bz = W.z + Math.sin(a) * distB;
      const sc = 0.85 + (i % 3) * 0.35;
      at(A.prop("namaqualand_boulder_02", sc), bx, -0.22, bz, i * 1.4);
      posts.push([bx, bz, 0.9 * sc]);
    }
    // Rocas con musgo y árboles retorcidos que integran la guarida con el bosque
    for (let i = 0; i < 10; i++) {
      const a = 1.0 + (i / 9) * 4.28;
      const mr = rocks[i % rocks.length];
      const m = add(mr.geo, mr.mat, W.x + Math.cos(a) * (7.2 + (i % 2) * 1.4), -0.06, W.z + Math.sin(a) * (7.2 + (i % 2) * 1.4), scene, true);
      m.scale.setScalar(0.45 + (i % 3) * 0.2); m.rotation.y = i * 1.1;
    }
    [[-10.2, -7.8, 2.3], [-10.5, 7.6, 2.5], [2.4, -10.8, 2.1], [2.2, 10.6, 2.2]].forEach(([ox, oz, sc], i) => {
      at(A.prop("dead_quiver_trunk", sc * 1.5), W.x + ox, -0.15, W.z + oz, i * 1.8);
    });
    // Estatua gótica vigilando la manada desde el risco oeste
    add(box(1.9, 0.9, 1.9, true), wall, W.x - 7.6, 0.42, W.z);
    at(A.prop("gothic_statue", 2.65), W.x - 7.6, 0.86, W.z, Math.PI / 2);
    posts.push([W.x - 7.6, W.z, 1.3]);

    // Altar central de la manada: foso de piedras reales con poza carmesí contenida
    at(A.prop("stone_fire_pit", 1.35), W.x, -0.02, W.z, 0.4);
    const pool = add(new THREE.CircleGeometry(1.42, 48), new THREE.MeshStandardMaterial({ color: 0x3b0308, roughness: 0.06, metalness: 0.25, emissive: 0x180103, emissiveIntensity: 0.7 }), W.x, 0.09, W.z, scene, false);
    pool.rotation.x = -Math.PI / 2;

    // Dos braseros de piedra encendidos a ambos lados de la entrada interior (iluminan a los lobos con luz cálida)
    const brazierEmber = new THREE.MeshBasicMaterial({ color: 0xff5a22 }); brazierEmber.color.multiplyScalar(3.2);
    [-3.8, 3.8].forEach((oz, idx) => {
      const bx = W.x + 6.1, bz = W.z + oz;
      at(A.prop("stone_fire_pit", 0.58), bx, 0.0, bz, idx * 1.3);
      for (let k = 0; k < 5; k++) {
        const em = add(new THREE.SphereGeometry(0.065, 8, 6), brazierEmber, bx + Math.cos(k * 1.25) * 0.24, 0.22 + (k % 2) * 0.04, bz + Math.sin(k * 1.25) * 0.24, scene, false);
        em.scale.set(1.2, 0.6, 1.2);
      }
      const fl = add(new THREE.ConeGeometry(0.14, 0.42, 8), new THREE.MeshBasicMaterial({ color: 0xff7b2c }), bx, 0.38, bz, scene, false);
      fl.material.color.multiplyScalar(4.2);
      const gl = sprite(glowTex, 0xff5a2a, 2.6, bx, 0.55, bz, 0.48, true);
      flames.push({ flame: fl, light: { color: 0xff6e38, power: 2.15, range: 22, decay: 1.75, pos: new THREE.Vector3(bx, 1.05, bz) }, glow: gl, power: 2.15, phase: idx * 3.1 + 1.2 });
      posts.push([bx, bz, 0.75]);
    });

    // Pórtico de entrada rústico de la guarida con cráneo de toro y faroles
    [-4.2, 4.2].forEach(oz => {
      add(box(0.32, 3.6, 0.32), darkWood, W.x + 8.4, 1.8, W.z + oz);
      posts.push([W.x + 8.4, W.z + oz, 0.36]);
    });
    add(box(0.28, 0.28, 9.2), darkWood, W.x + 8.4, 3.55, W.z);
    [-3.6, 3.6].forEach(oz => { const br = add(box(0.16, 1.35, 0.16), darkWood, W.x + 8.4, 3.0, W.z + oz); br.rotation.x = oz > 0 ? -0.72 : 0.72; });
    at(A.prop("bull_head", 0.92), W.x + 8.65, 3.05, W.z, Math.PI / 2);

    // Sello rúnico sutil en el suelo (zona de entrega automática de ovejas)
    const runeTex = canvasTexture(256, 256, ctx => {
      ctx.clearRect(0, 0, 256, 256);
      const g = ctx.createRadialGradient(128, 128, 60, 128, 128, 124);
      g.addColorStop(0, "rgba(180,20,38,0)");
      g.addColorStop(0.68, "rgba(180,20,38,0.16)");
      g.addColorStop(0.82, "rgba(235,68,88,0.68)");
      g.addColorStop(0.90, "rgba(224,177,100,0.45)");
      g.addColorStop(1, "rgba(180,20,38,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(238,195,120,0.75)"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(128, 128, 102, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([10, 10]); ctx.strokeStyle = "rgba(235,68,88,0.75)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(128, 128, 88, 0, Math.PI * 2); ctx.stroke();
    });
    const dropRing = add(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshBasicMaterial({ map: runeTex, transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending }), W.x + 4.4, 0.04, W.z, scene, false);
    dropRing.rotation.x = -Math.PI / 2;

    lantern(W.x + 9.2, W.z - 5.2, 0xff5a32, 1.5, false);
    lantern(W.x + 9.2, W.z + 5.2, 0xff5a32, 1.5, false);
    sign("Guarida", "Trae aquí las ovejas esquiladas", "#c2243c", W.x + 10.2, W.z - 6.4, Math.PI / 2 - 0.25);

    // ---------------- taller ----------------
    const X = 28;
    add(box(16.6, 0.24, 22.6), cobble, X, 0.02, 0); add(box(16, 0.06, 22), wood, X, 0.15, 0, scene, false);
    const wallE = add(box(0.4, 4.4, 22, true), wall, X + 8, 2.3, 0); wallE.castShadow = false;
    [-11, 11].forEach(z => add(box(9, 4.4, 0.4, true), wall, X + 3.6, 2.3, z));
    walls.push([X + 8, 0, .4, 11], [X + 3.6, -11, 4.7, .4], [X + 3.6, 11, 4.7, .4]);
    for (let i = 0; i <= 6; i++) { add(box(0.24, 4.5, 0.24), darkWood, X + 7.72, 2.3, -10.8 + i * 3.6); if (i < 6) { const d = add(box(0.12, 4.6, 0.18), darkWood, X + 7.76, 2.4, -9 + i * 3.6); d.rotation.x = i % 2 ? 0.65 : -0.65; } }
    [-10.8, -3.9, 3.9, 10.8].forEach(z => { add(box(0.38, 4.6, 0.38), darkWood, X - 7.8, 2.45, z); posts.push([X - 7.8, z, .4]); add(box(16.2, 0.3, 0.26), darkWood, X, 4.7, z); [-1, 1].forEach(s => { const br = add(box(0.16, 1.5, 0.16), darkWood, X - 7.8, 4.05, z + s * 0.5); br.rotation.x = s * 0.75; }); });
    [-7.8, 7.8].forEach(x => add(box(0.3, 0.32, 22.4), darkWood, X + x, 4.72, 0));
    const roof = new THREE.Group(); gable(24, 17, 8.35, 0.42, roof); roof.rotation.y = Math.PI / 2; roof.position.x = X; scene.add(roof);
    const paneMat = new THREE.MeshBasicMaterial({ color: 0xffa04a }); paneMat.color.multiplyScalar(1.1);
    [-7.2, 0, 7.2].forEach(z => { add(new THREE.BoxGeometry(0.06, 2, 1.5), paneMat, X + 7.79, 2.7, z, scene, false); [-0.75, -0.25, 0.25, 0.75].forEach(o => add(box(0.12, 2.1, 0.06), darkWood, X + 7.74, 2.7, z + o, scene, false)); [1.7, 2.35, 3, 3.7].forEach(y => add(box(0.12, 0.06, 1.55), darkWood, X + 7.74, y, z, scene, false)); });
    // Madejas de hilo colgadas de las vigas
    const dyes = [0xd8ccb0, 0x8c0a1c, 0x32204f, 0x96702c, 0x33506f, 0x4c6430].map(c => A.surface("rough_linen", 6, { color: c, map: null }));
    const skein = (() => { const g = new THREE.TorusGeometry(0.17, 0.062, 14, 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), b = Math.atan2(z, Math.hypot(x, y) - .17), k = Math.sin(b * 5 + a * 9) * .006; p.setXYZ(i, x + Math.cos(a) * k, y * 1.75, z + k); } g.scale(.62, 1.1, .9); g.computeVertexNormals(); return g; })();
    for (let i = 0; i < 14; i++) { const s = add(skein, dyes[i % 6], X - 5.8 + (i % 7) * 1.9, 4.2, i < 7 ? -3.9 : 3.9); swayers.push({ o: s, p: i }); }
    [-3.6, 3.6].forEach(z => at(A.prop("wooden_bookshelf_worn", 2.4), X + 7.3, 0.18, z, -Math.PI / 2));
    [-3.6, 3.6].forEach(z => [.62, 1.12, 1.62].forEach((y, r) => { for (let i = 0; i < 5; i++) { const b = add(cyl(0.085, 0.085, 0.3, 16), dyes[(i + r * 2) % 6], X + 7.25, y + .12, z - 0.5 + i * 0.25, scene, false); b.rotation.z = Math.PI / 2; } }));
    // Mostrador, barriles, cestos con lana, cajas y candelabros
    add(box(0.95, 1.05, 4), boards, X - 7.5, 0.7, 0); add(box(1.2, 0.09, 4.3), wood, X - 7.5, 1.26, 0); walls.push([X - 7.5, 0, .7, 2.2]);
    at(A.prop("brass_candleholders", .62), X - 7.5, 1.3, 1.5, 1.57); [0, 1, 2].forEach(i => { const b = add(cyl(0.15, 0.15, 0.85, 20), dyes[i], X - 7.5, 1.46, -1.5 + i * .42); b.rotation.x = Math.PI / 2; b.rotation.z = .1 * i; });
    const tuft = new THREE.IcosahedronGeometry(.3, 5); { const p = tuft.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 21) * Math.sin(v.y * 23 + 1) * Math.sin(v.z * 19 + 2) * .035 + Math.sin(v.x * 52 + v.y * 41) * Math.sin(v.z * 47) * .012; v.multiplyScalar(1 + n * 3); p.setXYZ(i, v.x, v.y * .72, v.z); } tuft.computeVertexNormals(); }
    const rawWool = A.surface("rough_linen", 5, { color: 0xcfc4ab, map: null });
    [[-5.8, -9.4, 1.9], [-4.4, -9.7, 1.6], [-5.6, 9.5, 1.9], [-4.1, 9.7, 1.7], [6.3, -9.8, 1.8]].forEach(([x, z, s], i) => { at(A.prop("wicker_basket_01", .42 * s), X + x, .18, z, i); const w = add(tuft, i === 1 ? dyes[1] : rawWool, X + x, .18 + .38 * s, z); w.scale.setScalar(1.15 * s); w.rotation.y = i; });
    [[6.9, 9.6], [6.1, 9.9], [6.6, 8.8], [-7, -9.9]].forEach(([x, z], i) => at(A.prop("wine_barrel_01", 1.15), X + x, .18, z, i)); [[-6.9, 9.4, .2], [4.7, 10, 1.4]].forEach(([x, z, r]) => at(A.prop("wooden_crate_02", .7), X + x, .18, z, r));
    at(A.prop("wooden_bucket_01", .62), X + 5.2, .18, -9.9, 1); at(A.prop("wooden_bucket_01", .62), X - 1.4, .18, 2.9, 2);
    [-5.4, 5.4].forEach(z => { const l = { color: 0xffc794, power: 1.7, range: 21, decay: 1.7, pos: new THREE.Vector3(X, 3.75, z) }; at(A.prop("wooden_lantern_01", .62), X, 3.55, z, z); const f = add(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffa050 }), X, 3.8, z, scene, false); f.material.color.multiplyScalar(5); add(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), iron, X, 4.4, z); flames.push({ flame: f, light: l, glow: sprite(glowTex, 0xffa050, 1.6, X, 3.8, z, 0.35, true), power: 2.1, phase: z }); });
    lantern(X - 9.4, -3.6, 0xffa050, 1.49); lantern(X - 9.4, 3.6, 0xffa050, 1.49, false);
    sign("Taller", "Descarga lana, hila y teje", "#b8893e", X - 10.2, -6.4, -Math.PI / 2 + 0.3);

    // ---------------- mercado ----------------
    const M = CFG.ZONES.market;
    { const g = new THREE.CircleGeometry(6, 48); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, g.attributes.position.getX(i), g.attributes.position.getZ(i)); add(g, cobble, M.x, 0.13, M.z, scene, false); const e = add(new THREE.CylinderGeometry(6, 6.15, .13, 48, 1, true), cobble, M.x, .065, M.z, scene, false); const u2 = e.geometry.attributes.uv; for (let i = 0; i < u2.count; i++) u2.setXY(i, u2.getX(i) * 37, u2.getY(i) * .13); }
    add(box(5.6, 1.1, 1.2, true), boards, M.x, 0.7, M.z + 1.7); add(box(5.9, 0.1, 1.6), wood, M.x, 1.3, M.z + 1.7); walls.push([M.x, M.z + 1.7, 3.1, 1]);
    [[-2.9, 2.9], [2.9, 2.9], [-2.9, 0.75], [2.9, 0.75]].forEach(([x, z]) => add(box(0.16, 3.7, 0.16), darkWood, M.x + x, 1.95, M.z + z));
    for (let i = 0; i < 8; i++) { // toldo de tela con caída
      const g = new THREE.PlaneGeometry(.8, 3.2, 8, 24), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const u = p.getX(k) / .4, v = p.getY(k) / 1.6; p.setZ(k, -.10 * (1 - v * v) + .025 * u * u); if (v < -.98) p.setZ(k, p.getZ(k)); } g.computeVertexNormals();
      const st = add(g, i % 2 ? cloth : linen, M.x - 2.8 + i * 0.8, 3.8, M.z + 1.75); st.rotation.x = -Math.PI / 2 - .2;
      const f = new THREE.Shape(); f.moveTo(-.4, 0); f.lineTo(.4, 0); f.lineTo(.4, -.22); f.quadraticCurveTo(0, -.55, -.4, -.22); add(new THREE.ShapeGeometry(f, 12), i % 2 ? cloth : linen, M.x - 2.8 + i * .8, 3.51, M.z + .185);
    }
    const crystal = add(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshPhysicalMaterial({ color: 0xb00618, emissive: 0x9a0416, emissiveIntensity: 1.2, roughness: 0.05, metalness: 0.1, clearcoat: 1, flatShading: true }), M.x, 2.1, M.z + 1.7); crystal.scale.y = 1.9;
    at(A.prop("brass_candleholders", .7), M.x - 1.7, 1.35, M.z + 1.5, 0); at(A.prop("treasure_chest", .62), M.x + 1.7, 1.35, M.z + 1.75, Math.PI); at(A.prop("brass_pot_01", .34), M.x + .75, 1.35, M.z + 1.5, 1);
    { const f = add(new THREE.SphereGeometry(.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffa040 }), M.x - 1.7, 2.12, M.z + 1.5, scene, false); f.material.color.multiplyScalar(5); f.visible = false; flames.push({ flame: f, light: null, glow: sprite(glowTex, 0xff9a40, 1.4, M.x - 1.6, 1.95, M.z + 1.5, .3, true), power: 1, phase: 3 }); }
    [-1.9, 1.9].forEach((x, i) => at(A.prop("GothicCabinet_01", 2.7), M.x + x, .12, M.z + 4.0, Math.PI)); walls.push([M.x, M.z + 4, 3.6, .8]);
    [-5.6, 5.6].forEach((x, i) => { add(box(1.7, .7, 1.7, true), wall, M.x + x, .35, M.z + 2.6); at(A.prop("gothic_statue", 2.4), M.x + x, .7, M.z + 2.6, Math.PI + (i ? .5 : -.5)); posts.push([M.x + x, M.z + 2.6, 1.3]); });
    [[-3.7, .8], [-4.2, 1.6], [3.8, .9]].forEach(([x, z], i) => { at(A.prop("wine_barrel_01", 1.05), M.x + x, .13, M.z + z, i); posts.push([M.x + x, M.z + z, .55]); });
    lantern(M.x - 4.6, M.z - 0.6, 0xff6a3a, 1.61); lantern(M.x + 4.6, M.z - 0.6, 0xff6a3a, 1.61);
    sign("Mercado", "Garras, rebaño, manada y encargos", "#c2243c", M.x - 6.4, M.z - 2.6, Math.PI - 0.35);

    // ---------------- atmósfera ----------------
    const N = 110, fp = new Float32Array(N * 3), fd = [];
    for (let i = 0; i < N; i++) fd.push([(rnd() - 0.5) * 84, 0.5 + rnd() * 3.5, (rnd() - 0.5) * 76, rnd() * 6]);
    const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.BufferAttribute(fp, 3));
    const flies = new THREE.Points(fg, new THREE.PointsMaterial({ map: glowTex, color: 0xffc56a, size: 0.13, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
    flies.material.color.multiplyScalar(2.5); flies.frustumCulled = false; scene.add(flies);
    const mists = []; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28, m = sprite(glowTex, 0x6a6480, 30, Math.cos(a) * 42, 1.6, Math.sin(a) * 40, 0.10, false, THREE.NormalBlending); m.scale.y = 5; mists.push({ m, a }); }

    window.Bake.bake(scene, new Set([crystal, dropRing, hayFill, moon, sky, ...flames.map(f => f.flame), ...swayers.map(s => s.o)]), true);
    scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh) { o.updateMatrix(); } });

    // Luz ambiente e imagen de los reflejos: se capturan del propio cielo
    let env = null;
    function captureEnv(renderer) {
      const s = new THREE.Scene(), b = new THREE.Mesh(sky.geometry, skyMat), p = new THREE.PMREMGenerator(renderer); s.add(b);
      [[1, .25, 0], [-1, .2, .2], [0, .2, 1]].forEach(d => { const l = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff8a40 })); l.material.color.multiplyScalar(3); l.position.set(...d).multiplyScalar(90); s.add(l); });
      const g = new THREE.Mesh(new THREE.CircleGeometry(190, 24), new THREE.MeshBasicMaterial({ color: 0x0c0a09, side: THREE.DoubleSide })); g.rotation.x = -Math.PI / 2; g.position.y = -12; s.add(g);
      env = p.fromScene(s, .02, .1, 400).texture; p.dispose(); scene.environment = env;
      return env;
    }

    const MOODS = {
      none:  { fog: 0x15121f, d: 0.0135, sun: 0xc4c8e8, si: 1.0, hemi: 0x8c86b8, sky: [.36, .27, .42] },
      moon:  { fog: 0x2a0a12, d: 0.013,  sun: 0xff6a5a, si: 1.7,  hemi: 0xa04a5c, sky: [.62, .14, .18] },
      frost: { fog: 0x26364a, d: 0.024,  sun: 0xb8d8ff, si: 1.6,  hemi: 0x7d97bd, sky: [.30, .42, .62] },
      moths:    { fog: 0x241d10, d: 0.018,  sun: 0xe8c890, si: 1.3,  hemi: 0x8d7a58, sky: [.42, .34, .20] },
      raid:     { fog: 0x240c0c, d: 0.019,  sun: 0xff9a7a, si: 1.3,  hemi: 0x8a4a48, sky: [.50, .20, .18] },
      vampires: { fog: 0x330812, d: 0.0145, sun: 0xff3b3b, si: 1.65, hemi: 0xb23244, sky: [.76, .12, .16] },
      plague:   { fog: 0x2c0714, d: 0.0145, sun: 0xff2e44, si: 1.55, hemi: 0xa02840, sky: [.68, .10, .16] }
    };
    const sources = flames.filter(f => f.light), lamps = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(0xffffff, 0, 19, 1.9); scene.add(l); return { l, src: null, next: null, k: 0 }; }); let poolT = 0;
    const c = new THREE.Color(), dirV = new THREE.Vector3(), moonNorm = new THREE.Color(1.32, 1.26, 1.18), moonBlood = new THREE.Color(2.45, 0.14, 0.12), haloNorm = new THREE.Color(0xa8b0e0), haloBlood = new THREE.Color(0xff0a1e);
    return {
      walls, posts, captureEnv, tuft,
      update(dt, t, mood, hayLevel, camera) {
        const eye = camera.position, look = camera.getWorldDirection(dirV);
        const m = MOODS[mood] || MOODS.none, k = Math.min(1, dt * 0.9);
        const bloodMoon = mood === "vampires" || mood === "plague" || mood === "moon";
        scene.fog.color.lerp(c.setHex(m.fog), k); scene.fog.density += (m.d - scene.fog.density) * k;
        moonLight.color.lerp(c.setHex(m.sun), k); moonLight.intensity += (m.si - moonLight.intensity) * k;
        hemi.color.lerp(c.setHex(m.hemi), k); skyMat.uniforms.low.value.copy(scene.fog.color); skyMat.uniforms.tint.value.lerp(c.setRGB(...m.sky), k);
        // Al llegar la plaga o los Vampiros del Alba, la luna se tiñe de rojo sangre y crece en el cielo
        moon.material.color.lerp(bloodMoon ? moonBlood : moonNorm, k);
        halo.material.color.lerp(bloodMoon ? haloBlood : haloNorm, k);
        const targetHaloOp = bloodMoon ? 0.56 + Math.sin(t * 2.1) * 0.08 : 0.25 + Math.sin(t * 0.7) * 0.03;
        halo.material.opacity += (targetHaloOp - halo.material.opacity) * Math.min(1, dt * 2.5);
        const targetHaloSc = bloodMoon ? 116 : 80;
        const hs = halo.scale.x + (targetHaloSc - halo.scale.x) * k; halo.scale.set(hs, hs, 1);
        const ms = bloodMoon ? 1.48 : 1; moon.scale.setScalar(moon.scale.x + (ms - moon.scale.x) * k);
        // la sombra sigue al jugador, a saltos de un texel para que no vibre
        const q = 68 / 2048 * 16, sx = Math.round(eye.x / q) * q, sz = Math.round(eye.z / q) * q; moonLight.target.position.set(sx, 0, sz); moonLight.position.set(sx + sunDir.x, sunDir.y, sz + sunDir.z);
        wind.value = t;
        for (const p of patches) { const dx = p.x - eye.x, dz = p.z - eye.z, d = Math.hypot(dx, dz); p.m.visible = d < p.far && (d < 10 || (dx * look.x + dz * look.z) / d > .35); }
        for (const f of flames) {
          const w = Math.sin(t * 11 + f.phase) * 0.09 + Math.sin(t * 23 + f.phase * 2) * 0.05;
          f.w = w;
          f.flame.scale.set(1, 1.7 + w, 1); f.glow.material.opacity = 0.34 + w;
        }
        // Cuatro luces reales que se turnan entre las llamas más cercanas (con fundido)
        if ((poolT -= dt) <= 0) { poolT = 0.25; const near = sources.slice().sort((a, b) => a.light.pos.distanceToSquared(eye) - b.light.pos.distanceToSquared(eye)).slice(0, lamps.length); for (const p of lamps) p.next = near.includes(p.src) ? p.src : null; const free = near.filter(s => !lamps.some(p => p.next === s)); for (const p of lamps) if (!p.next) p.next = free.shift(); }
        for (const p of lamps) { p.k += (p.src === p.next ? 1 : -1) * dt * 3; if (p.k <= 0 && p.src !== p.next) { p.src = p.next; p.l.color.set(p.src.light.color); p.l.position.copy(p.src.light.pos); p.l.distance = p.src.light.range; p.l.decay = p.src.light.decay; } p.k = Math.max(0, Math.min(1, p.k)); p.l.intensity = p.src ? p.src.light.power * p.k * (1 + (p.src.w || 0)) : 0; }
        for (const s of swayers) s.o.rotation.y = Math.sin(t * 0.8 + s.p) * 0.35;
        crystal.rotation.y += dt * 1.2; crystal.position.y = 2.1 + Math.sin(t * 2) * 0.06;
        dropRing.scale.setScalar(1 + Math.sin(t * 2.4) * 0.04); dropRing.rotation.z = t * 0.18;
        hayFill.scale.y = Math.max(0.02, hayLevel); hayFill.position.y = 0.48 + hayLevel * 0.21; hayFill.visible = hayLevel > 0.01;
        for (let i = 0; i < N; i++) { const d = fd[i]; fp[i * 3] = d[0] + Math.sin(t * 0.4 + d[3]) * 2; fp[i * 3 + 1] = d[1] + Math.sin(t * 0.9 + d[3] * 2) * 0.5; fp[i * 3 + 2] = d[2] + Math.cos(t * 0.35 + d[3]) * 2; }
        fg.attributes.position.needsUpdate = true;
        for (const x of mists) { x.a += dt * 0.012; x.m.position.set(Math.cos(x.a) * 42, 1.6, Math.sin(x.a) * 40); }
      }
    };
  }

  return { build };
})();
