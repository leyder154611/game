// ============================================================
// SANGRE Y LANA — Manos y Garras Vampíricas 1ª Persona (Nv 1-8)
// ============================================================

window.VampireHands = (function () {
  // Garra anatómica: nace plana y encajada en el lecho ungueal, y se curva en hoja afilada con quilla dorsal
  function clawGeo(len, radX, radY, curve) {
    const L = 32, S = 16, P = [], M = [], I = [];
    let y = 0, z = 0;
    const maxCurve = 0.35 + Math.min(curve, 1.0) * 0.85;
    for (let i = 0; i <= L; i++) {
      const t = i / L;
      // En el lecho ungueal (t < 0.18) sigue recto la falange; al salir de la yema se curva hacia la palma
      const freeT = Math.max(0, (t - 0.14) / 0.86);
      const a = 0.04 * (1 - freeT) - maxCurve * Math.pow(freeT, 1.25);
      if (i) {
        y += Math.sin(a) * len / L;
        z -= Math.cos(a) * len / L;
      }
      // Perfil longitudinal: se hunde suave en la cutícula (t=0), engrosa al emerger y afina hasta punta de aguja
      const rootIn = Math.min(1, t / 0.08);
      const rootEase = 0.55 + 0.45 * Math.sin(rootIn * Math.PI * 0.5);
      const taper = Math.pow(1 - t, 0.78);
      const rx = radX * rootEase * taper + 0.00035;
      const ry = radY * (0.45 + 0.55 * rootIn) * Math.pow(1 - t, 0.72) + 0.00035;
      // Al salir de la uña, la sección pasa de placa curva a garra con quilla dorsal afilada
      const keel = 0.18 + 0.24 * Math.sin(Math.min(1, freeT * 1.4) * Math.PI * 0.8);
      const hollow = 0.55 - 0.22 * freeT;
      for (let j = 0; j < S; j++) {
        const u = j / S * 6.2832, c = Math.cos(u), s = Math.sin(u);
        const k = s < 0 ? hollow : 1.0 + keel * Math.pow(s, 4);
        const lx = c * rx;
        const ly = s * ry * k;
        P.push(lx, y + ly * Math.cos(a), z + ly * Math.sin(a));
        M.push(t, j / S, 0, 1);
        if (i < L) {
          const A = i * S + j, B = i * S + (j + 1) % S;
          I.push(A, B, A + S, B, B + S, A + S);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("aMask", new THREE.Float32BufferAttribute(M, 4));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  }

  function create(camera) {
    const root = new THREE.Group();
    camera.add(root);

    // Luz sangrienta sutil propia de las manos (crece con nivel)
    const auraLight = new THREE.PointLight(0xff2a3a, 0.35, 2.2);
    auraLight.position.set(0, -0.25, -0.55);
    root.add(auraLight);

    const leftPivot = new THREE.Group();
    const rightPivot = new THREE.Group();
    leftPivot.position.set(-0.46, -0.36, -0.62);
    rightPivot.position.set(0.46, -0.36, -0.62);
    root.add(leftPivot);
    root.add(rightPivot);

    // Oveja esquilada cargada (visible cuando el jugador lleva una oveja a los lobos)
    const carriedSheepGroup = new THREE.Group();
    carriedSheepGroup.position.set(-0.34, -0.30, -0.78);
    carriedSheepGroup.visible = false;
    let carriedId = null;
    root.add(carriedSheepGroup);

    // Gotas de sangre cayendo desde las garras (VFX constante)
    const dripPool = [];
    const dripGeo = new THREE.SphereGeometry(0.006, 8, 8);
    const dripMat = new THREE.MeshStandardMaterial({
      color: 0xcc0018,
      emissive: 0x440008,
      roughness: 0.1,
      metalness: 0.2
    });
    for (let i = 0; i < 14; i++) {
      const d = new THREE.Mesh(dripGeo, dripMat);
      d.visible = false;
      root.add(d);
      dripPool.push({ mesh: d, vy: 0, life: 0 });
    }

    let currentClawLevel = 1;
    let currentVampLevel = 1;
    let bloodiness = 0.35; // 0..1 crece al desgarrar

    // Estado de animación de zarpazo
    let slashTimer = 0;
    let slashDuration = 0.18;
    let slashSide = 1; // 1 = derecha, -1 = izquierda
    let bobPhase = 0;
    let dripTimer = 0;

    function buildSingleHand(side, clawCfg, vampLevel) {
      const handGroup = new THREE.Group();

      // Color de piel vampírica evoluciona de pálido a ceniza oscura/obsidiana carmesí (Nv 1-20)
      const t = (vampLevel - 1) / 19;
      const skinColor = new THREE.Color(0xc9b4b8).lerp(new THREE.Color(0x3a202a), t);
      const skinMat = window.Animals.furMat({ uSkin: { value: skinColor }, uAge: { value: t } }, "", `
        float blot = vn(vRest * 38.), pore = vn(vRest * 520.), wr = vn(vRest * vec3(60., 60., 340.));
        float vein = 1. - smoothstep(.0, .05, abs(vn(vRest * vec3(24., 12., 9.) + 5.) - .5)); vein *= smoothstep(.0, .5, vRestN.y) * smoothstep(-.02, .08, vRest.z);
        vec3 col = uSkin * (.72 + .42 * blot) * (.88 + .2 * pore); col = mix(col, vec3(.10, .05, .12), vein * .38);
        col = mix(col, vec3(.34, .10, .10), vMask.g * .35 * (1. - uAge)); float bl = smoothstep(.62, .80, vMask.r * .75 + blot * .55 + vMask.g * .12);
        col = mix(col, vec3(.16, .002, .006), bl); diffuseColor.rgb = col; bump = (pore * .00022 + wr * .00035 + vein * .0006) * (1. - bl); rgh = mix(.62, .10, bl);`, {}, "piel-vampiro");

      // Queratina: base oscura y estriada, punta teñida, brillo interior que crece con el nivel
      const lv = (clawCfg.level - 1) / 7;
      const keratin = (tip, k) => { const m = window.Animals.furMat({ uBase: { value: new THREE.Color(clawCfg.color) }, uTip: { value: new THREE.Color(tip) }, uLv: { value: lv } }, "", `
        float st = vn(vec3(vRest.x * 900., vRest.y * 260., vRest.z * 14.)), ring = vn(vec3(vRest.z * 210., 3., 7.)), mott = vn(vRest * 90.);
        float t = vMask.r; vec3 col = mix(uBase * .55 + vec3(.040, .028, .020) * (1. - uLv * .6), uTip * .38, smoothstep(.35, 1.0, t + (mott - .5) * .25));
        col *= .62 + .55 * st + .18 * ring; float bl = smoothstep(.55, .72, vn(vRest * vec3(70., 40., 16.) + 3.) + .25 * smoothstep(.25, .0, t)); col = mix(col, vec3(.15, .001, .005), bl * .8);
        diffuseColor.rgb = col; bump = (st * .00035 + ring * .0003) * (1. - bl); rgh = mix(.34, .07, bl);`, { envMapIntensity: 1.6 }, "queratina"); m.emissive.set(clawCfg.glow); m.emissiveIntensity = k * 0.22; return m; };
      const clawMat = keratin(clawCfg.tipColor, 0.05 + lv * 0.30), barbMat = keratin(0xd8c9a8, 0.05 + lv * 0.2);

      // Mano y antebrazo esculpidos (assets/animales.js)
      const flesh = new THREE.Mesh(window.Assets.geos.mano.parts.piel, side < 0 ? Object.assign(skinMat, { side: THREE.BackSide }) : skinMat);
      flesh.scale.x = side; if (side < 0) skinMat.side = THREE.FrontSide; // three.js invierte las caras reflejadas
      handGroup.add(flesh);

      // Puño de camisa raído
      const cuffGeo = new THREE.CylinderGeometry(0.084, 0.10, 0.17, 40, 6, true), cp = cuffGeo.attributes.position;
      for (let i = 0; i < cp.count; i++) { const a = Math.atan2(cp.getZ(i), cp.getX(i)), v = cp.getY(i) / 0.17 + 0.5, k = 1 + Math.sin(a * 7) * 0.05 * v + Math.sin(a * 13 + 2) * 0.025; cp.setX(i, cp.getX(i) * k); cp.setZ(i, cp.getZ(i) * k); if (v > 0.99) cp.setY(i, cp.getY(i) + Math.sin(a * 9) * 0.012 + Math.sin(a * 23) * 0.008); }
      cuffGeo.computeVertexNormals();
      const cuff = new THREE.Mesh(cuffGeo, window.Assets.surface("rough_linen", 3, { color: 0x24080e, map: null, side: THREE.DoubleSide }));
      cuff.rotation.x = -Math.PI / 2 - 0.24; cuff.position.set(0, -0.085, 0.44);
      handGroup.add(cuff);

      // Una garra por dedo: alineada al eje real de la falange distal y asentada sobre el lecho ungueal dorsal
      const basis = new THREE.Matrix4();
      const fingerRads = [0.0115, 0.0122, 0.0114, 0.0100, 0.0165]; // radio real de cada yema en assets/mano.js
      const fingerLens = [0.94, 1.06, 1.00, 0.86, 0.64];
      window.Assets.geos.mano.meta.tips.forEach((tip, idx) => {
        const f = fingerLens[idx], fRad = fingerRads[idx], fGroup = new THREE.Group();
        const forward = new THREE.Vector3(tip.d[0] * side, tip.d[1], tip.d[2]).normalize();
        const upRef = idx === 4
          ? new THREE.Vector3(-0.68 * side, 0.72, -0.12).normalize()
          : new THREE.Vector3(0.06 * side * (idx - 1), 1.0, 0).normalize();
        const dorsal = upRef.clone().addScaledVector(forward, -upRef.dot(forward)).normalize();
        const right = new THREE.Vector3().crossVectors(forward, dorsal).normalize();
        const back = forward.clone().negate();
        basis.makeBasis(right, dorsal, back);

        // Anclaje en la cutícula (cara dorsal de la falange distal) para que brote limpia desde la uña
        const anchor = new THREE.Vector3(tip.p[0] * side, tip.p[1], tip.p[2])
          .addScaledVector(dorsal, fRad * 0.44)
          .addScaledVector(forward, 0.002);
        fGroup.position.copy(anchor);
        fGroup.quaternion.setFromRotationMatrix(basis);

        // Longitud incluye el lecho ungueal (~2.2 cm) + hoja libre; el ancho base respeta el grosor del dedo
        const lvGrow = 1 + lv * 0.35;
        const len = 0.024 + clawCfg.length * f * 0.76;
        const radX = fRad * (0.86 + lv * 0.16);
        const radY = fRad * (0.52 + lv * 0.36) * Math.min(1.35, lvGrow);
        const main = new THREE.Mesh(clawGeo(len, radX, radY, clawCfg.curve), clawMat);
        fGroup.add(main);

        // Espolones: nacen del lomo libre de la garra (pasada la yema del dedo), uno más por nivel
        const pos = main.geometry.attributes.position;
        for (let b = 0; b < clawCfg.barbs; b++) {
          const bt = 0.24 + b / Math.max(1, clawCfg.barbs) * 0.50;
          const ring = Math.floor(bt * 32) * 16;
          const s = b % 2 ? -1 : 1;
          const bRad = radX * 0.36 * (1 - bt * 0.45);
          const barb = new THREE.Mesh(clawGeo(len * (0.16 + (b % 2) * 0.06), bRad, bRad * 0.85, 0.45), b % 3 === 1 ? barbMat : clawMat);
          barb.position.set(
            (pos.getX(ring) + pos.getX(ring + 8)) / 2 + s * radX * 0.35 * (1 - bt),
            (pos.getY(ring + 4) + pos.getY(ring + 12)) / 2 + radY * 0.28 * (1 - bt),
            pos.getZ(ring)
          );
          barb.rotation.set(0.68, -s * 0.65, 0);
          fGroup.add(barb);
        }
        // Niveles 7 y 8: filo dorsal secundario en los dedos largos (brota pasada la uña)
        if (clawCfg.level >= 7 && idx < 4) {
          const blade = new THREE.Mesh(clawGeo(len * 0.54, radX * 0.46, radY * 0.55, 0.38), clawMat);
          blade.position.set(0, radY * 0.55, -0.028 - len * 0.06);
          blade.rotation.x = 0.28;
          fGroup.add(blade);
        }
        handGroup.add(fGroup);
      });

      // Ligera inclinación natural de combate
      handGroup.rotation.z = side * -0.18;
      handGroup.rotation.y = side * -0.12;
      return handGroup;
    }

    // Las manos usan la franja de profundidad más cercana: así no se hunden en mesas ni paredes
    function inFront() {
      [leftPivot, rightPivot].forEach(p => p.traverse(o => {
        const m = o.material; if (!m || m.userData.front) return; m.userData.front = true;
        const before = m.onBeforeCompile, key = m.customProgramCacheKey();
        m.onBeforeCompile = (s, r) => { before.call(m, s, r); s.vertexShader = s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n gl_Position.z = gl_Position.z * .3 - gl_Position.w * .7;"); };
        m.customProgramCacheKey = () => key + "|frente"; m.needsUpdate = true;
      }));
    }
    function rebuild(clawLevel, vampLevel) {
      currentClawLevel = clawLevel;
      currentVampLevel = vampLevel;
      const clawCfg = window.GAME_CONFIG.CLAWS[Math.min(clawLevel - 1, 7)];

      while (leftPivot.children.length) leftPivot.remove(leftPivot.children[0]);
      while (rightPivot.children.length) rightPivot.remove(rightPivot.children[0]);

      leftPivot.add(buildSingleHand(-1, clawCfg, vampLevel));
      rightPivot.add(buildSingleHand(1, clawCfg, vampLevel));

      auraLight.intensity = 0.05 + clawLevel * 0.05 + vampLevel * 0.01;
    }

    function triggerSlash(speedMult = 1) {
      slashSide = -slashSide;
      slashDuration = Math.max(0.09, 0.20 / speedMult);
      slashTimer = slashDuration;
      bloodiness = Math.min(1, bloodiness + 0.18);
    }

    function setCarryingSheep(carrying, type) {
      carriedSheepGroup.visible = carrying;
      if (carrying && type && carriedId !== type.id) {
        carriedId = type.id; carriedSheepGroup.clear();
        const a = window.Animals.sheep(type); a.setWool(0); a.bones.neck.rotation.set(0.5, -0.5, 0);
        [a.bones.fl, a.bones.fr].forEach(b => { b.rotation.x = -0.9; }); [a.bones.hl, a.bones.hr].forEach(b => { b.rotation.x = 0.8; });
        a.group.scale.setScalar(0.42); a.group.rotation.set(0.1, -1.95, 0.25); a.group.position.set(-0.05, -0.34, -0.02); a.group.traverse(o => { o.castShadow = false; o.frustumCulled = false; });
        carriedSheepGroup.add(a.group);
      }
    }

    function update(dt, isMoving, isSprinting) {
      const moveFreq = isSprinting ? 13 : isMoving ? 8.5 : 2.1;
      const moveAmp = isSprinting ? 0.036 : isMoving ? 0.022 : 0.008;
      bobPhase += dt * moveFreq;

      const bobX = Math.cos(bobPhase) * moveAmp;
      const bobY = Math.abs(Math.sin(bobPhase)) * moveAmp;

      // Posiciones base
      leftPivot.position.set(-0.44 + bobX, -0.35 - bobY, -0.58);
      rightPivot.position.set(0.44 - bobX, -0.35 - bobY, -0.58);
      leftPivot.rotation.set(0, 0, 0);
      rightPivot.rotation.set(0, 0, 0);

      // Si carga una oveja, la mano izquierda la sostiene
      if (carriedSheepGroup.visible) {
        leftPivot.position.set(-0.42, -0.48 - bobY * 0.5, -0.62);
        leftPivot.rotation.x = 0.45;
        carriedSheepGroup.position.y = -0.28 - bobY * 0.7;
      }

      // Animación visceral de zarpazo
      if (slashTimer > 0) {
        slashTimer = Math.max(0, slashTimer - dt);
        const p = 1 - slashTimer / slashDuration; // 0 -> 1
        const swing = Math.sin(p * Math.PI);
        const activePivot = (slashSide === 1 || carriedSheepGroup.visible) ? rightPivot : leftPivot;
        const dir = activePivot === rightPivot ? 1 : -1;

        activePivot.position.z -= swing * 0.34;
        activePivot.position.x -= dir * swing * 0.36;
        activePivot.position.y += Math.sin(p * Math.PI * 2) * 0.08 - swing * 0.06;
        activePivot.rotation.x = -swing * 0.85;
        activePivot.rotation.y = dir * swing * 0.95;
        activePivot.rotation.z = dir * swing * 0.75;
      }

      // Gotas de sangre cayendo desde las garras
      dripTimer -= dt;
      if (dripTimer <= 0 && (currentClawLevel >= 2 || bloodiness > 0.4)) {
        dripTimer = Math.max(0.08, 0.36 - currentClawLevel * 0.03);
        const free = dripPool.find(d => d.life <= 0);
        if (free) {
          const side = Math.random() < 0.5 ? -1 : 1;
          free.mesh.position.set(side * (0.34 + Math.random() * 0.18), -0.34, -0.78 - Math.random() * 0.25);
          free.mesh.visible = true;
          free.vy = -0.35 - Math.random() * 0.45;
          free.life = 0.55;
        }
      }

      for (const d of dripPool) {
        if (d.life > 0) {
          d.life -= dt;
          d.vy -= 2.4 * dt;
          d.mesh.position.y += d.vy * dt;
          if (d.life <= 0) d.mesh.visible = false;
        }
      }

      bloodiness = Math.max(0.25, bloodiness - dt * 0.04);
    }

    rebuild(1, 1);

    return {
      rebuild(c, v) { rebuild(c, v); inFront(); },
      triggerSlash,
      setCarryingSheep,
      update
    };
  }

  return { create };
})();
