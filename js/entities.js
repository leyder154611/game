// ============================================================
// SANGRE Y LANA — Entidades 3D (rebaño, manada, máquinas, vetas, enemigos y VFX)
// ============================================================

window.EntitiesManager = (function () {
  function create(scene, eco, tuft) {
    const CFG = window.GAME_CONFIG;
    const A = window.Assets;
    const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.85 }, o));
    const tone = (hex, k) => { const c = new THREE.Color(hex).multiplyScalar(k); return c; };
    const timber = hex => { const m = A.surface("dark_wooden_planks", 0.9, { color: hex }); if (!m.userData.lit) { m.userData.lit = true; m.color.multiplyScalar(4.2); } return m; };
    const textile = hex => A.surface("rough_linen", 3, { color: hex, map: null, side: THREE.DoubleSide });
    const put = (g, o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
    const fluff = (r) => { const g = tuft.clone(); g.scale(r / .3, r / .3, r / .3); return g; };
    function part(parent, geo, mat, x = 0, y = 0, z = 0, shadow = true) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = shadow;
      parent.add(m);
      return m;
    }
    const box = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, S = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], o = Math.random() * 5; for (let i = 0; i < 24; i++) { const [a, b] = S[i >> 2], u = uv.getX(i) * a, v = uv.getY(i) * b; if (b > a) uv.setXY(i, v + o, u + o); else uv.setXY(i, u + o, v + o); } return g; };
    const cyl = (a, b, h) => { const g = new THREE.CylinderGeometry(a, b, h, Math.max(a, b) < .05 ? 8 : 20), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * h, uv.getX(i) * 6.28 * Math.max(a, b)); return g; };
    // Libera la memoria de un objeto que ya no se usará (salvo lo marcado como compartido)
    function dispose(obj) {
      scene.remove(obj);
      obj.traverse(o => {
        if (o.isSkinnedMesh) o.skeleton.dispose();
        if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
        if (o.material && !o.material.userData.shared) { if (o.material.map && !o.material.map.userData.shared) o.material.map.dispose(); o.material.dispose(); }
      });
    }
    const share = x => { x.userData.shared = true; return x; };

    // --------------------------------------------------------
    // 1. Partículas
    // --------------------------------------------------------
    const particles = [], decals = [];
    const bloodGeo = share(new THREE.SphereGeometry(0.035, 8, 6));
    const bloodMat = share(new THREE.MeshStandardMaterial({ color: 0x5a0009, emissive: 0x080001, roughness: 0.08, metalness: 0.1 }));
    const goldGeo = share(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 18));
    const goldMat = share(new THREE.MeshStandardMaterial({ color: 0xe0a63a, emissive: 0x2a1800, roughness: 0.25, metalness: 1 }));
    const tuftGeo = share(fluff(0.085));
    const decalGeo = share(new THREE.PlaneGeometry(1.1, 1.1));
    const splat = document.createElement("canvas"); splat.width = splat.height = 256;
    { const x = splat.getContext("2d"); x.fillStyle = "#fff"; for (let i = 0; i < 70; i++) { const a = Math.random() * 6.28, d = Math.pow(Math.random(), 1.6) * 112; x.beginPath(); x.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, (1 - d / 125) * 30 * Math.random() + 2, 0, 7); x.fill(); } }
    const decalMat = share(new THREE.MeshStandardMaterial({ color: 0x2e0005, roughness: 0.12, alphaMap: new THREE.CanvasTexture(splat), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    decalGeo.rotateX(-Math.PI / 2);
    const tuftMats = {};

    function burst(geo, mat, pos, count, spread, up, life, isBlood) {
      for (let i = 0; i < count && particles.length < 260; i++) {
        const m = new THREE.Mesh(geo, mat);
        m.position.copy(pos);
        m.scale.setScalar(isBlood ? 0.12 + Math.pow(Math.random(), 2) * 0.55 : 0.35 + Math.random() * 0.65);
        scene.add(m);
        particles.push({ mesh: m, vx: (Math.random() - 0.5) * spread, vy: up + Math.random() * 3, vz: (Math.random() - 0.5) * spread, life: life + Math.random() * 0.45, isBlood });
      }
    }
    const spawnBloodBurst = (pos, count = 12, spread = 3.2) => burst(bloodGeo, bloodMat, pos, count, spread, 1.8, 0.65, true);
    const spawnGoldBurst = (pos, count = 10) => burst(goldGeo, goldMat, pos, count, 2.8, 2.5, 0.9, false);
    function spawnWoolBurst(pos, hex, count = 7) {
      const mat = tuftMats[hex] || (tuftMats[hex] = share(std(hex, { roughness: 0.95 })));
      burst(tuftGeo, mat, pos, count, 3, 1.5, 0.8, false);
    }
    function spawnBloodDecal(x, z) {
      if (decals.length > 45) scene.remove(decals.shift().mesh);
      const m = new THREE.Mesh(decalGeo, decalMat);
      m.receiveShadow = true;
      m.position.set(x, 0.03 + Math.random() * 0.01, z);
      m.scale.setScalar(0.6 + Math.random() * 1.15);
      m.rotation.y = Math.random() * 6.28;
      scene.add(m);
      decals.push({ mesh: m, life: 16 });
    }

    // --------------------------------------------------------
    // 2. Rebaño: cada raza tiene silueta, vellón y conducta propios
    // --------------------------------------------------------
    const sheepSlots = [];
    function buildSheepMesh(type) {
      const a = window.Animals.sheep(type), b = a.bones, group = a.group;
      const beacon = part(group, new THREE.OctahedronGeometry(0.055), new THREE.MeshBasicMaterial({ color: 0xff2e4d }), 0, 1.75, 0, false);
      beacon.material.color.multiplyScalar(1.3); beacon.scale.y = 1.6; beacon.visible = false;
      const plagueOrb = part(group, new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshBasicMaterial({ color: 0xb922ff }), 0, 1.85, 0, false);
      plagueOrb.material.color.multiplyScalar(1.4); plagueOrb.scale.y = 1.45; plagueOrb.visible = false;
      group.scale.setScalar(type.scale * 1.12);
      return { group, animal: a, body: b.body, bodyY: b.body.position.y, neck: b.neck, head: b.head, tail: b.tail, legs: [b.fl, b.fr, b.hl, b.hr], shins: [b.fl2, b.fr2, b.hl2, b.hr2], beacon, plagueOrb };
    }

    const randomCorralPos = () => ({ x: (Math.random() - 0.5) * 30, z: -16 + (Math.random() - 0.5) * 23 });

    function putSheep(slot, type, pos) {
      if (slot.meshData) dispose(slot.meshData.group);
      const hp = eco.sheepHp(type);
      Object.assign(slot, {
        state: "alive", typeCfg: type, hp, maxHp: hp, woolAwardedSoFar: 0, respawnTimer: 0, meshData: buildSheepMesh(type),
        targetX: pos.x, targetZ: pos.z, moveTimer: 1 + Math.random() * 3, hitFlash: 0, fleeTimer: 0, walkPhase: Math.random() * 10,
        blinks: 0, chargeCd: 0, charge: 0, collect: 0, infected: false, plagueTimer: 22
      });
      slot.meshData.group.position.set(pos.x, 0, pos.z);
      slot.meshData.group.rotation.y = Math.random() * 6.28;
      scene.add(slot.meshData.group);
    }
    function refreshLook(s) {
      const ratio = s.hp / s.maxHp;
      s.meshData.animal.setWool(s.state === "sheared" ? 0 : ratio);
    }
    function initSheep(saved) {
      for (let i = 0; i < CFG.CORRAL_CAPACITY; i++) {
        const slot = { id: i }, d = saved && saved[i];
        sheepSlots.push(slot);
        if (d && d.t && d.s === "respawning") { slot.state = "respawning"; slot.respawnTimer = d.r; slot.typeCfg = CFG.SHEEP_TYPES[d.t]; continue; }
        const type = d && CFG.SHEEP_TYPES[d.t];
        putSheep(slot, type || eco.rollBreed(), d && Number.isFinite(d.x) ? { x: d.x, z: d.z } : randomCorralPos());
        if (type) {
          slot.state = d.s === "sheared" ? "sheared" : "alive";
          slot.hp = slot.maxHp * d.h; slot.woolAwardedSoFar = d.w; slot.blinks = d.b || 0;
          slot.infected = !!d.inf; slot.plagueTimer = 18;
          refreshLook(slot);
        }
      }
    }
    const serializeSheep = () => sheepSlots.map(s => ({
      t: s.typeCfg.id, s: s.state, r: Math.max(0, s.respawnTimer), h: s.hp / s.maxHp || 0, w: s.woolAwardedSoFar || 0, b: s.blinks || 0, inf: s.infected ? 1 : 0,
      x: s.meshData ? +s.meshData.group.position.x.toFixed(1) : null, z: s.meshData ? +s.meshData.group.position.z.toFixed(1) : null
    }));
    function removeSheep(s) {
      s.state = "respawning"; s.respawnTimer = eco.respawnSeconds();
      dispose(s.meshData.group); s.meshData = null;
    }
    // Al mejorar el linaje, el rebaño vivo conserva su proporción de lana
    function rescaleSheep() {
      for (const s of sheepSlots) if (s.meshData && s.state === "alive") { const k = s.hp / s.maxHp; s.maxHp = eco.sheepHp(s.typeCfg); s.hp = s.maxHp * k; }
    }

    // Conducta al recibir un zarpazo
    function reactToHit(s, playerPos) {
      const g = s.meshData.group, b = s.typeCfg.behavior;
      s.hitFlash = 0.14; s.fleeTimer = b === "frenzy" ? 2.6 : 1.6;
      refreshLook(s);
      if (b === "blink" && s.hp > 0 && s.blinks < 2 && s.hp / s.maxHp < (s.blinks ? 0.33 : 0.66)) {
        s.blinks++;
        spawnWoolBurst(g.position.clone().setY(1), 0x3b2358, 12);
        const a = Math.random() * 6.28;
        g.position.x = Math.max(-15, Math.min(15, playerPos.x + Math.cos(a) * 7));
        g.position.z = Math.max(-28, Math.min(-4, playerPos.z + Math.sin(a) * 7));
        s.targetX = g.position.x; s.targetZ = g.position.z;
        spawnWoolBurst(g.position.clone().setY(1), 0x3b2358, 12);
        return "blink";
      }
      if (b === "charger" && s.hp > 0 && s.chargeCd <= 0) { s.chargeCd = 5; s.charge = 0.7; return "charge"; }
      return null;
    }

    // Miez: la oveja negra eterna de Drăgan con su campana de bronce gastada
    const miezData = buildSheepMesh(CFG.SHEEP_TYPES.black);
    miezData.group.scale.setScalar(1.24);
    const bellCollar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 20), std(0x4a2914, { roughness: 0.8 }));
    bellCollar.position.set(0, -0.02, 0.12); bellCollar.rotation.x = Math.PI / 2 - 0.3;
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.13, 12), std(0xc89a44, { metalness: 0.85, roughness: 0.35, emissive: 0x261602 }));
    bell.position.set(0, -0.17, 0.22);
    miezData.neck.add(bellCollar); miezData.neck.add(bell);
    const miez = { meshData: miezData, bell, targetX: -3, targetZ: -9, moveTimer: 2, walkPhase: 0 };
    miezData.group.position.set(-3, 0, -9);
    scene.add(miezData.group);

    // Vacas 3D del Establo del Filtro Mágico (pastan junto al Taller, en x=16..22, z=12..19)
    const cows3d = [];
    function buildCowMesh(idx) {
      const g = new THREE.Group();
      const bodyMat = std(0xeae0d0, { roughness: 0.88 }), spotMat = std(0x2a1f1c, { roughness: 0.9 }), hornMat = std(0xc4b08e, { roughness: 0.55 }), noseMat = std(0xd49a96, { roughness: 0.7 });
      part(g, new THREE.BoxGeometry(0.76, 0.72, 1.48), bodyMat, 0, 0.92, 0);
      part(g, new THREE.BoxGeometry(0.78, 0.36, 0.52), spotMat, 0, 1.02, idx % 2 ? 0.22 : -0.24);
      part(g, new THREE.BoxGeometry(0.78, 0.28, 0.38), spotMat, 0, 0.84, idx % 2 ? -0.35 : 0.34);
      // Patas
      [[-0.26, 0.52], [0.26, 0.52], [-0.26, -0.52], [0.26, -0.52]].forEach(([x, z]) => part(g, cyl(0.08, 0.065, 0.65), idx % 2 ? bodyMat : spotMat, x, 0.32, z));
      // Ubre
      part(g, new THREE.SphereGeometry(0.18, 10, 8), noseMat, 0, 0.55, -0.32, false);
      // Cabeza y cuernos
      const head = new THREE.Group(); head.position.set(0, 1.12, 0.78);
      part(head, new THREE.BoxGeometry(0.42, 0.40, 0.54), spotMat, 0, 0, 0.14);
      part(head, new THREE.BoxGeometry(0.36, 0.20, 0.18), noseMat, 0, -0.09, 0.42);
      [-1, 1].forEach(s => { const h = part(head, new THREE.ConeGeometry(0.04, 0.24, 6), hornMat, s * 0.24, 0.22, 0.04); h.rotation.z = -s * 0.65; });
      g.add(head);
      const tail = part(g, cyl(0.025, 0.02, 0.58), spotMat, 0, 0.85, -0.78); tail.rotation.x = 0.25;
      return { group: g, head, tail, phase: idx * 1.7 };
    }
    function syncCows(count) {
      while (cows3d.length > count) dispose(cows3d.pop().group);
      while (cows3d.length < count) {
        const i = cows3d.length, cw = buildCowMesh(i);
        const col = i % 3, row = Math.floor(i / 3);
        cw.group.position.set(14.5 + col * 2.6, 0, 13.5 + row * 2.8);
        cw.group.rotation.y = (i * 1.3) % 6.28;
        scene.add(cw.group);
        cows3d.push(cw);
      }
    }

    // --------------------------------------------------------
    // 3. Manada
    // --------------------------------------------------------
    const wolves = [];
    let wolfFeastTimer = 0;
    const den = CFG.ZONES.wolves;

    function buildWolfMesh(level, wild) {
      const a = window.Animals.wolf(level, wild), b = a.bones;
      a.group.scale.setScalar(1.18 + Math.min(0.5, (level - 1) * 0.04));
      return { group: a.group, animal: a, tail: b.tail, neck: b.neck, head: b.head, legs: [b.fl, b.fr, b.hl, b.hr], shins: [b.fl2, b.fr2, b.hl2, b.hr2] };
    }
    function syncWolves(count, level) {
      while (wolves.length) dispose(wolves.pop().group);
      for (let i = 0; i < count; i++) {
        const w = buildWolfMesh(level), a = (i / Math.max(1, count)) * 6.28, r = 3.6 + (i % 3) * 1.35;
        w.homeX = den.x + Math.cos(a) * r; w.homeZ = den.z + Math.sin(a) * r;
        w.group.position.set(w.homeX, 0, w.homeZ);
        w.group.lookAt(den.x, 0, den.z);
        w.phase = Math.random() * 10; w.fetch = null;
        scene.add(w.group); wolves.push(w);
      }
    }
    function triggerWolfFeast() {
      wolfFeastTimer = 2.2;
      spawnBloodBurst(new THREE.Vector3(den.x, 0.9, den.z), 26, 4.8);
      spawnBloodDecal(den.x + (Math.random() - 0.5) * 3, den.z + (Math.random() - 0.5) * 3);
    }
    function triggerRitualVFX() {
      const p = new THREE.Vector3(den.x, 0.9, den.z);
      spawnGoldBurst(p, 24);
      spawnBloodBurst(p, 18, 4.2);
      spawnWoolBurst(p, 0xb922ff, 16);
    }

    // --------------------------------------------------------
    // 4. Máquinas: cada nivel de herramienta tiene su propio modelo
    // --------------------------------------------------------
    const machines = {};
    const TIER_LOOK = [ // cuerpo, metal/detalle, brillo
      { wood: 0x7a5434, trim: 0xa9834f, glow: 0 }, { wood: 0x6b4830, trim: 0xe6dcc4, glow: 0 }, { wood: 0x553524, trim: 0x8b929b, glow: 0 },
      { wood: 0x43261f, trim: 0xb88a4a, glow: 0x1a0c00 }, { wood: 0x33202a, trim: 0xd9e3ee, glow: 0x1c2430 }, { wood: 0x1c1226, trim: 0xa36bff, glow: 0x4a17a0 }
    ];

    function machineLabel(title, sub, color) {
      const c = document.createElement("canvas"); c.width = 512; c.height = 128;
      const x = c.getContext("2d");
      x.textAlign = "center"; x.shadowColor = "#000"; x.shadowBlur = 12;
      x.font = "600 44px 'Palatino Linotype', Palatino, Georgia, serif"; x.fillStyle = "#f4e7d2"; x.fillText(title, 256, 56, 490);
      x.font = "28px 'Palatino Linotype', Palatino, Georgia, serif"; x.fillStyle = color; x.fillText(sub, 256, 98, 490);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
      s.scale.set(2.2, 0.55, 1);
      return s;
    }

    function buildMachine(def, tier) {
      const g = new THREE.Group(), spin = [], bob = [], slide = [];
      const L = TIER_LOOK[Math.max(0, tier - 1)];
      const wood = timber(L.wood), trim = tier <= 1 ? timber(L.trim) : std(L.trim, { roughness: 0.34, metalness: tier >= 3 ? 0.9 : 0, emissive: L.glow, emissiveIntensity: 0.7 });
      const liquid = std(def.color, { emissive: def.color, emissiveIntensity: tier >= 5 ? 0.5 : 0.08, roughness: 0.06 }), tint = def.id === "dye" ? liquid : textile(def.color);
      const fiber = textile(0xcfc4ab), brick = A.surface("castle_wall_slates", 0.9, { color: 0x9a8f8c });
      const cobble = A.surface("cobblestone_floor_08", 0.8, { color: 0x8a7f80 });
      const plinth = part(g, (() => { const c = new THREE.CylinderGeometry(1.6, 1.66, 0.14, 40), p = c.attributes.position, uv = c.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) + p.getY(i), p.getZ(i)); return c; })(), cobble, 0, 0.07, 0); plinth.receiveShadow = true;
      const add = (...a) => part(g, ...a);
      const spinner = (obj, axis, k) => { spin.push({ obj, axis, k }); return obj; };
      const wheel = (r, x, y, z, k = 1) => {
        const w = new THREE.Group(); w.position.set(x, y, z);
        part(w, new THREE.TorusGeometry(r, 0.04 + tier * 0.004, 12, 48), trim);
        for (let i = 0; i < 4 + tier; i++) { const sp = part(w, cyl(0.02, 0.02, r * 2, 4), wood); sp.rotation.z = i / (4 + tier) * Math.PI; }
        part(w, cyl(0.09, 0.09, 0.16, 8), trim).rotation.x = Math.PI / 2;
        g.add(w); return spinner(w, "z", k);
      };

      if (!tier) { // solar vacío: estacas y cuerda
        [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].forEach(([x, z]) => part(g, cyl(0.04, 0.06, 0.8, 5), timber(0x6b4a34), x, 0.5, z));
        [[0, -0.9, 0], [0, 0.9, 0], [-0.9, 0, 1], [0.9, 0, 1]].forEach(([x, z, r]) => { const rope = part(g, cyl(0.015, 0.015, 1.8, 4), textile(0x9a7a4c), x, 0.8, z, false); rope.rotation.set(r ? Math.PI / 2 : 0, 0, r ? 0 : Math.PI / 2); });
      } else if (def.id === "card") {
        if (tier <= 2) {
          add(box(1.7, 0.1, 0.9), wood, 0, 0.95, 0);
          [[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]].forEach(([x, z]) => add(cyl(0.05, 0.05, 0.75, 5), wood, x, 0.57, z));
          [-0.35, 0.35].forEach((x, i) => {
            const p = new THREE.Group(); p.position.set(x, 1.12, 0); g.add(p);
            part(p, box(0.5, 0.06, 0.34), trim);
            for (let k = 0; k < 12; k++) part(p, new THREE.ConeGeometry(0.015, tier === 2 ? 0.16 : 0.09, 4), trim, -0.2 + (k % 4) * 0.13, 0.08, -0.1 + Math.floor(k / 4) * 0.1, false);
            part(p, cyl(0.03, 0.03, 0.3, 5), wood, 0, 0, 0.3).rotation.x = Math.PI / 2;
            slide.push({ obj: p, axis: "z", base: 0, amp: 0.16, k: 5, ph: i * Math.PI });
          });
          add(fluff(0.24), fiber, 0, 1.14, -0.25);
        } else {
          [-0.75, 0.75].forEach(x => add(box(0.12, 1.3, 1.5), wood, x, 0.85, 0));
          for (let i = 0; i < Math.min(3, tier - 2); i++) {
            const d = new THREE.Group(); d.position.set(0, 1.3 - i * 0.18, -0.45 + i * 0.52); g.add(d);
            part(d, cyl(0.42 - i * 0.07, 0.42 - i * 0.07, 1.34, 14), wood).rotation.z = Math.PI / 2;
            for (let k = 0; k < 30; k++) { const a = k / 10 * 6.28, c = part(d, new THREE.ConeGeometry(0.03, 0.15, 4), trim, -0.45 + Math.floor(k / 10) * 0.45, Math.cos(a) * (0.47 - i * 0.07), Math.sin(a) * (0.47 - i * 0.07), false); c.rotation.x = a; }
            spinner(d, "x", i % 2 ? -1.4 : 1);
          }
          if (tier >= 5) { const ch = add(cyl(0.13, 0.17, 1.1, 8), trim, 0.55, 2.1, -0.6); bob.push({ obj: ch, base: 2.1, amp: 0.03, k: 9 }); }
          add(box(1.1, 0.08, 0.5), fiber, 0, 0.62, 0.95);
        }
      } else if (def.id === "spin") {
        if (tier <= 2) {
          add(box(0.8, 0.45, 0.6), wood, 0, 0.45, -0.2); // taburete
          const s = new THREE.Group(); s.position.set(0, 1.45, 0.35); g.add(s);
          part(s, cyl(0.025, 0.035, 1.1, 6), wood); part(s, cyl(0.24, 0.24, 0.07, 12), trim, 0, -0.32, 0);
          part(s, fluff(0.15), fiber, 0, 0, 0).scale.y = 1.7;
          if (tier === 2) part(s, new THREE.TorusGeometry(0.34, 0.035, 5, 14), trim, 0, -0.32, 0).rotation.x = Math.PI / 2;
          spinner(s, "y", 3); bob.push({ obj: s, base: 1.45, amp: 0.14, k: 1.6 });
          add(cyl(0.04, 0.05, 1.9, 5), wood, 0.55, 1.15, 0); add(fluff(0.24), fiber, 0.55, 2.1, 0);
        } else {
          // Rueca real escaneada (Poly Haven, CC0); la rueda gira cuando trabaja
          const wheels = tier === 4 || tier === 6 ? 2 : 1;
          for (let i = 0; i < wheels; i++) {
            const w = A.spinningWheel(), s = tier === 5 ? 1.75 : wheels === 2 ? 1.62 : 1.95; w.group.scale.setScalar(s);
            put(g, w.group, 0, 0.14, wheels === 2 ? -0.5 + i : tier === 5 ? -0.45 : 0, -Math.PI / 2 + (i ? Math.PI : 0)); spinner(w.wheel, "x", i ? -1 : 1);
          }
          if (tier >= 5) { add(box(1.9, 0.1, 0.36), wood, 0, 0.86, 0.72); [-0.85, 0.85].forEach(x => add(box(0.09, 0.8, 0.3), wood, x, 0.46, 0.72)); add(box(1.9, 0.05, 0.05), trim, 0, 1.42, 0.72); [-0.92, 0.92].forEach(x => add(cyl(0.025, 0.025, 0.55), trim, x, 1.15, 0.72)); }
          if (tier === 6) { [0, 1, 2].forEach(i => wheel(0.6 - i * 0.15, 0, 2.35, -0.1 + i * 0.1, i % 2 ? -1.5 : 1)); }
          const n = [0, 0, 0, 0, 0, 8, 9][tier];
          for (let i = 0; i < n; i++) {
            const b = new THREE.Group(); b.position.set(-0.8 + i * 1.6 / (n - 1), 1.1, 0.72); g.add(b);
            part(b, cyl(0.075, 0.1, 0.3, 8), fiber); part(b, cyl(0.02, 0.02, 0.5, 5), trim); spinner(b, "y", 5);
          }
          const bk = put(g, A.prop("wicker_basket_01", 0.2), 0.95, 0.14, tier >= 5 ? 0.1 : 0.85); add(fluff(0.24), fiber, bk.position.x, 0.36, bk.position.z);
        }
      } else if (def.id === "dye") {
        const vats = tier === 4 ? 3 : 1;
        for (let i = 0; i < vats; i++) {
          const x = vats === 3 ? -0.85 + i * 0.85 : 0, r = vats === 3 ? 0.4 : 0.55 + tier * 0.06;
          add(cyl(r, r * 0.78, 0.85, tier <= 2 ? 12 : 9), tier === 1 ? std(0x6e3a24, { roughness: 0.75 }) : tier === 2 ? std(0xb06a34, { metalness: 0.95, roughness: 0.32 }) : wood, x, 0.8, 0);
          add(new THREE.TorusGeometry(r, 0.035, 10, 40), trim, x, 1.2, 0).rotation.x = Math.PI / 2;
          bob.push({ obj: add(cyl(r * 0.92, r * 0.92, 0.06, 14), i === 1 ? std(0x5a1a8a, { emissive: 0x2c0a4a }) : tint, x, 1.18, 0, false), base: 1.18, amp: 0.03, k: 6 + i });
        }
        const ember = new THREE.MeshBasicMaterial({ color: tier === 6 ? 0x9a4dff : 0xff5a14 }); ember.color.multiplyScalar(2.6);
        put(g, A.prop("stone_fire_pit", 0.4), 0, 0.1, 0); for (let i = 0; i < 9; i++) bob.push({ obj: Object.assign(add(new THREE.SphereGeometry(0.05, 8, 8), ember, Math.cos(i * 0.7) * 0.42, 0.3, Math.sin(i * 0.7) * 0.42, false)), base: 0.3, amp: 0.03, k: 7 + i % 4 });
        put(g, A.prop("wooden_bucket_01", 0.55), 1.1, 0.14, 0.7, 1);
        [-1, 1].forEach(s => add(cyl(0.05, 0.06, 2.1, 5), wood, s * 1.2, 1.2, -0.7));
        add(cyl(0.035, 0.035, 2.5, 5), wood, 0, 2.2, -0.7).rotation.z = Math.PI / 2;
        [0xb01024, 0x7a2f6b, 0xd9a441, 0x2e4a7a].slice(0, 2 + Math.floor(tier / 2)).forEach((c, i) => { const m = textile(c); for (let k = 0; k < 7; k++) { const sk = add(new THREE.TorusGeometry(0.085 + (k % 3) * 0.012, 0.017, 7, 28), m, -0.75 + i * 0.5 + Math.sin(k * 2.4) * 0.022, 1.86 - (k % 4) * 0.012, -0.7 + Math.cos(k * 2.4) * 0.03); sk.scale.y = 2.7 + (k % 3) * 0.12; sk.rotation.y = Math.sin(k * 1.7) * 0.35; } });
        if (tier >= 5) { const o = add(new THREE.SphereGeometry(0.28, 28, 20), trim, 0.9, 2.45, 0.2); bob.push({ obj: o, base: 2.45, amp: 0.1, k: 2 }); add(cyl(0.03, 0.03, 1.1, 5), trim, 0.6, 1.9, 0.1).rotation.z = 0.5; }
      } else if (def.id === "loom") {
        const w = tier <= 2 ? 0.7 : 0.95, h = tier <= 2 ? 1.7 : 2.4;
        [-w, w].forEach(x => { add(box(0.12, h, 0.14), wood, x, 0.2 + h / 2, -0.2); if (tier >= 3) add(box(0.12, 1.1, 0.14), wood, x, 0.75, 0.75); if (tier >= 3) add(box(0.1, 0.1, 1.1), wood, x, 1.25, 0.28); });
        add(cyl(0.07, 0.07, w * 2 + 0.2, 7), trim, 0, 0.2 + h - 0.1, -0.2).rotation.z = Math.PI / 2;
        for (let i = 0; i < 14; i++) add(box(0.018, h - 0.75, 0.018), fiber, -w + 0.12 + i * (w * 2 - 0.24) / 13, 0.2 + h / 2 + 0.3, -0.2, false);
        add(box(w * 2 - 0.2, h * 0.36, 0.05), tint, 0, 0.72, -0.18);
        for (let i = 0; i < 3; i++) add(box(w * 2 - 0.2, 0.05, 0.06), trim, 0, 0.5 + i * 0.2, -0.17, false);
        if (tier >= 3) add(box(w * 2 - 0.2, 0.04, 0.85), tint, 0, 1.12, 0.3);
        const beater = add(box(w * 2 - 0.06, 0.1, 0.1), trim, 0, 1.35, 0); slide.push({ obj: beater, axis: "z", base: 0, amp: 0.2, k: 5, ph: 0 });
        const sh = add(box(0.3, 0.08, 0.12), std(0xf4e7d2), 0, 1.24, 0.1); slide.push({ obj: sh, axis: "x", base: 0, amp: w - 0.25, k: 5, ph: 1.5 });
        if (tier >= 5) for (let i = 0; i < 5; i++) add(box(w * 1.4, 0.3, 0.03), textile(0xcab88f), 0, 2.75 + Math.sin(i) * 0.05, -0.5 + i * 0.2);
        if (tier === 6) [-w, w].forEach(x => bob.push({ obj: add(new THREE.OctahedronGeometry(0.16, 0), trim, x, h + 0.55, -0.2), base: h + 0.55, amp: 0.08, k: 3 }));
      } else if (def.id === "tailor") {
        const table = put(g, A.prop("wooden_table_02", 0.92), 0, 0.14, 0.25); table.scale.x *= 1.35;
        add(box(0.9, 0.015, 0.6), tint, -0.3, 1.075, 0.25);
        for (let i = 0; i < Math.min(5, tier); i++) add(cyl(0.09, 0.09, 0.55, 8), textile([0xcfc4ab, 0x8c0a1c, 0x2b1f3b, 0x96702c, 0x6f8ab0][i]), 0.55, 1.15 + (i > 2 ? 0.17 : 0), 0.05 + (i % 3) * 0.2).rotation.z = Math.PI / 2;
        const dummies = tier >= 5 ? 3 : tier >= 3 ? 2 : 1;
        for (let i = 0; i < dummies; i++) {
          const d = new THREE.Group(); d.position.set(-0.7 + i * 0.7, 0.2, -0.75); g.add(d);
          part(d, cyl(0.03, 0.03, 1.1, 5), trim, 0, 0.55, 0); part(d, new THREE.LatheGeometry([[0, .32], [.05, .33], [.06, .27], [.17, .22], [.19, .12], [.13, -.04], [.18, -.22], [.17, -.32], [0, -.33]].map(p => new THREE.Vector2(...p)), 28), textile(0xb39c7c), 0, 1.35, 0); part(d, new THREE.SphereGeometry(0.06, 6, 5), trim, 0, 1.76, 0);
          if (tier >= 2) part(d, (() => { const c = new THREE.ConeGeometry(0.42, 1.25, 72, 10, true), p = c.attributes.position; for (let v = 0; v < p.count; v++) { const a = Math.atan2(p.getZ(v), p.getX(v)), f = (0.62 - p.getY(v)) / 1.25, q = 1 + Math.sin(a * 11) * 0.1 * f; p.setX(v, p.getX(v) * q + 0.17 * Math.cos(a) * (1 - f)); p.setZ(v, p.getZ(v) * q + 0.13 * Math.sin(a) * (1 - f)); } c.computeVertexNormals(); return c; })(), i ? tint : textile(0x6e0f1f), 0, 1.05, -0.03);
          spinner(d, "y", 0.12);
        }
      } else { // forge
        add(cyl(0.3, 0.38, 0.55, 8), timber(0x6a4a36), 0.55, 0.5, 0.45);
        add(box(0.75, 0.2, 0.32), trim, 0.55, 0.87, 0.45); add(new THREE.ConeGeometry(0.13, 0.36, 6), trim, 1.05, 0.88, 0.45).rotation.z = -Math.PI / 2;
        const hammer = new THREE.Group(); hammer.position.set(0.15, 1.35, 0.45); g.add(hammer);
        const hm = A.prop("cross_pein_hammer", 0.62); hm.position.set(-0.1, 0, 0); hm.rotation.set(0, Math.PI / 2, -Math.PI / 2); hammer.add(hm);
        slide.push({ obj: hammer, axis: "y", base: 1.35, amp: 0.2, k: 4, ph: 0 });
        if (tier >= 2) {
          add(box(1.1, 1.1, 0.9), brick, -0.6, 0.75, -0.4);
          add(box(0.6, 0.45, 0.1), (() => { const m = new THREE.MeshBasicMaterial({ color: tier >= 5 ? 0x8a30ff : 0xff5010 }); m.color.multiplyScalar(1.8); return m; })(), -0.6, 0.75, 0.05, false);
          add(cyl(0.2, 0.42, 1.2 + tier * 0.12, 7), brick, -0.6, 1.9 + tier * 0.06, -0.4);
        } else { add(box(1.2, 0.1, 0.6), wood, -0.4, 0.95, -0.4); add(box(0.5, 0.25, 0.3), trim, -0.5, 1.1, -0.4); }
        if (tier >= 5) { const c = add(new THREE.IcosahedronGeometry(0.3, 0), std(0x2a0f45, { roughness: 0.08, metalness: 0.3, emissive: 0x6a1fd0, emissiveIntensity: 0.8, flatShading: true }), 0.45, 2.3, -0.4); spinner(c, "y", 0.8); bob.push({ obj: c, base: 2.3, amp: 0.12, k: 2.4 }); }
      }
      const st = eco.state.stations[def.id];
      const label = tier ? machineLabel(def.tiers[tier - 1][0], `Nivel ${tier}`, "#e0b25e") : machineLabel(def.name, "Solar vacío · pulsa E", "#c98a94");
      if (label.material.map) label.material.map.encoding = THREE.sRGBEncoding;
      label.position.y = 2.95; g.add(label);
      const boostRing = part(g, new THREE.TorusGeometry(1.66, 0.02, 8, 80), new THREE.MeshBasicMaterial({ color: 0xff3b55, transparent: true }), 0, 0.17, 0, false);
      boostRing.rotation.x = Math.PI / 2;
      window.Bake.bakeTree(g, new Set([boostRing, ...g.children.filter(c => c.type === "Group"), ...spin.map(x => x.obj), ...bob.map(x => x.obj), ...slide.map(x => x.obj)]));
      g.position.set(def.pos.x, 0.17, def.pos.z);
      g.rotation.y = def.pos.x < 28 ? Math.PI / 2 - 0.35 : -Math.PI / 2 + 0.35;
      scene.add(g);
      return { group: g, tier, spin, bob, slide, boostRing, st, label, t: Math.random() * 10, pop: 1 };
    }
    function syncMachines() {
      for (const def of CFG.STATIONS) {
        const tier = eco.state.stations[def.id].tier, m = machines[def.id];
        if (m && m.tier === tier) continue;
        if (m) dispose(m.group);
        machines[def.id] = buildMachine(def, tier);
        if (m) machines[def.id].pop = 0;
      }
    }

    // --------------------------------------------------------
    // 5. Vetas y troncos (se rompen a zarpazos)
    // --------------------------------------------------------
    const ringTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); x.fillStyle = "#d9b98c"; x.fillRect(0, 0, 256, 256); for (let r = 124; r > 2; r -= 3 + Math.random() * 5) { x.strokeStyle = `rgba(90,55,25,${.25 + Math.random() * .4})`; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); x.ellipse(128 + Math.random() * 3, 128 + Math.random() * 3, r, r * (.95 + Math.random() * .05), 0, 0, 7); x.stroke(); } for (let i = 0; i < 5; i++) { const a = Math.random() * 6.28; x.strokeStyle = "rgba(50,28,12,.7)"; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110); x.stroke(); } const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.userData.shared = true; return t; })();
    const nodes = CFG.NODES.map((n, i) => {
      const def = CFG.MATERIALS[n.mat], g = new THREE.Group();
      g.position.set(n.x, 0, n.z); g.rotation.y = i * 1.9;
      if (n.mat === "wood") {
        const w = A.surface("bark_brown_02", 0.8, { color: 0xffffff }), cut = std(0x9a7448, { map: ringTex, roughness: 0.9 });
        [[0, 0.32, 0], [0.62, 0.3, 0.1], [0.3, 0.82, 0.05]].forEach(([x, y, z]) => {
          part(g, cyl(0.31, 0.33, 2.1, 9), w, x - 0.3, y, z).rotation.x = Math.PI / 2;
          [-1.06, 1.06].forEach(e => part(g, new THREE.CylinderGeometry(0.305, 0.305, 0.02, 28), cut, x - 0.3, y, z + e, false).rotation.x = Math.PI / 2);
        });
      } else {
        put(g, A.prop("namaqualand_boulder_02", 1.05), 0, -0.1, 0);
        const ore = std(def.color, { metalness: n.mat === "obsidian" ? 0.2 : 0.95, roughness: n.mat === "iron" ? 0.5 : 0.12, flatShading: true, emissive: n.mat === "obsidian" ? 0x3a1277 : n.mat === "silver" ? 0x1a2733 : 0x1d0d05 });
        for (let k = 0; k < 7; k++) {
          const a = k * 0.9, c = part(g, n.mat === "iron" ? new THREE.IcosahedronGeometry(0.17, 1) : new THREE.ConeGeometry(0.11, 0.6, 6), ore, Math.cos(a) * 0.72, 0.75 + (k % 3) * 0.24, Math.sin(a) * 0.6);
          c.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7);
        }
      }
      window.Bake.bake(g);
      scene.add(g);
      return { group: g, def: n, shake: 0 };
    });

    // --------------------------------------------------------
    // 6. Enemigos de evento (polillas, lobos salvajes y vampiros del alba)
    // --------------------------------------------------------
    const foes = [];
    function buildVampireFoe() {
      const g = new THREE.Group();
      const cloakMat = std(0x160a14, { roughness: 0.85, side: THREE.DoubleSide });
      const trimMat = std(0x7c0e22, { roughness: 0.65, emissive: 0x260208 });
      const paleMat = std(0xc9bbc2, { roughness: 0.55 });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2244 }); eyeMat.color.multiplyScalar(2.4);
      part(g, new THREE.ConeGeometry(0.55, 1.55, 12, 1, true), cloakMat, 0, 0.88, 0);
      part(g, new THREE.CylinderGeometry(0.20, 0.34, 1.0, 10), trimMat, 0, 1.05, 0);
      // Cuello alto gótico
      const collar = part(g, new THREE.CylinderGeometry(0.32, 0.22, 0.34, 10, 1, true, Math.PI * 0.2, Math.PI * 1.6), cloakMat, 0, 1.68, -0.04, false);
      collar.rotation.y = Math.PI;
      part(g, new THREE.SphereGeometry(0.21, 14, 12), paleMat, 0, 1.72, 0.04);
      [-0.075, 0.075].forEach(x => part(g, new THREE.SphereGeometry(0.032, 8, 6), eyeMat, x, 1.74, 0.22, false));
      const arms = [-1, 1].map(s => {
        const arm = new THREE.Group(); arm.position.set(s * 0.30, 1.42, 0.05);
        part(arm, cyl(0.055, 0.04, 0.65), cloakMat, 0, -0.22, 0.22).rotation.x = Math.PI * 0.38;
        part(arm, new THREE.ConeGeometry(0.045, 0.22, 6), trimMat, 0, -0.35, 0.54).rotation.x = Math.PI * 0.45;
        g.add(arm); return arm;
      });
      return { group: g, arms };
    }
    function spawnFoes(kind, n) {
      const hp = eco.foeHp();
      for (let i = 0; i < n; i++) {
        const f = { kind, hp, maxHp: hp, phase: Math.random() * 6.28, hit: 0, biteTime: 0 };
        if (kind === "moths") {
          const g = new THREE.Group(), wing = new THREE.MeshStandardMaterial({ color: 0xb9a27c, emissive: 0x4a3410, side: THREE.DoubleSide, roughness: 0.9 });
          f.wings = [-1, 1].map(s => { const p = new THREE.Group(); const m = part(p, (() => { const s = new THREE.Shape(); s.moveTo(-.38, -.05); s.bezierCurveTo(-.2, .5, .45, .55, .42, .25); s.bezierCurveTo(.40, .05, .1, .02, .22, -.12); s.bezierCurveTo(.2, -.42, -.2, -.35, -.38, -.05); return new THREE.ShapeGeometry(s, 10); })(), wing, s * 0.38, 0, 0); m.rotation.x = -Math.PI / 2; g.add(p); return p; });
          part(g, new THREE.SphereGeometry(0.09, 16, 12), std(0x4a3828)).scale.z = 2.2;
          f.group = g; f.cx = 23 + Math.random() * 9; f.cz = (Math.random() - 0.5) * 16;
          g.position.set(f.cx, 1.9, f.cz);
        } else if (kind === "vampires") {
          Object.assign(f, buildVampireFoe());
          f.group.position.set(-14 + i * 13, 0.2, -31);
        } else {
          Object.assign(f, buildWolfMesh(3, true));
          f.group.position.set(-15 + i * 9, 0, -31);
        }
        scene.add(f.group); foes.push(f);
      }
    }
    function clearFoes() { while (foes.length) dispose(foes.pop().group); }
    function killFoe(f) {
      const p = f.group.position.clone(); p.y += 0.5;
      if (f.kind === "moths") spawnWoolBurst(p, 0xb9a27c, 10); else spawnBloodBurst(p, 18, 4);
      dispose(f.group); foes.splice(foes.indexOf(f), 1);
    }

    // --------------------------------------------------------
    // 7. Bucle
    // --------------------------------------------------------
    // Devuelve sucesos que el controlador debe resolver: { shove, collected, infected, spread, wolfKills }
    function update(dt, elapsed, playerPos) {
      const out = { shove: null, collected: [], infected: [], spread: 0, wolfKills: [] };
      const stampede = eco.state.event && eco.state.event.id === "stampede";
      for (const s of sheepSlots) {
        if (s.state === "respawning") {
          s.respawnTimer -= dt;
          if (s.respawnTimer <= 0) putSheep(s, eco.rollBreed(), randomCorralPos());
          continue;
        }
        const md = s.meshData, g = md.group;
        // Aura y propagación de la plaga vampírica si la oveja está infectada
        md.plagueOrb.visible = !!s.infected;
        if (s.infected) {
          md.plagueOrb.position.y = 1.78 + Math.sin(elapsed * 6 + s.id) * 0.14;
          md.plagueOrb.rotation.y += dt * 4;
          if (Math.random() < dt * 1.4) spawnWoolBurst(g.position.clone().setY(1.05), 0x8e19cc, 1);
          s.plagueTimer -= dt;
          if (s.plagueTimer <= 0) {
            s.plagueTimer = 22;
            const victim = sheepSlots.find(o => o !== s && o.state === "alive" && !o.infected && o.meshData && o.meshData.group.position.distanceTo(g.position) < 7.5);
            if (victim) {
              victim.infected = true; victim.plagueTimer = 22;
              spawnWoolBurst(victim.meshData.group.position.clone().setY(1), 0x9b1fe0, 10);
              out.spread++;
            }
          }
        }
        if (s.state === "sheared") {
          md.beacon.visible = !s.infected;
          md.beacon.position.y = 1.65 + Math.sin(elapsed * 5 + s.id) * 0.16;
          md.beacon.rotation.y += dt * 3;
          g.position.y = 0; md.neck.rotation.x = 0.55; md.head.rotation.x = 0.3; md.animal.setLod(g.position.distanceTo(playerPos));
          md.legs.forEach(l => { l.rotation.x *= 0.85; }); md.shins.forEach(l => { l.rotation.x *= 0.85; });
          if (eco.has("pack_call") && !s.infected) { s.collect += dt; if (s.collect > 3.5) out.collected.push(s); }
          continue;
        }
        const b = s.typeCfg.behavior;
        s.moveTimer -= dt; s.chargeCd -= dt;
        if (s.fleeTimer > 0) s.fleeTimer -= dt;
        const px = g.position.x - playerPos.x, pz = g.position.z - playerPos.z, pd = Math.hypot(px, pz) || 1;
        if (b === "skittish" && pd < 5 && s.fleeTimer <= 0 && Math.random() < dt * 1.6) {
          s.fleeTimer = 1.1; s.moveTimer = 1.4;
          s.targetX = Math.max(-15, Math.min(15, g.position.x + px / pd * 7)); s.targetZ = Math.max(-28, Math.min(-4, g.position.z + pz / pd * 7));
        }
        if (s.charge > 0) {
          s.charge -= dt; s.targetX = playerPos.x; s.targetZ = playerPos.z;
          if (pd < 1.9) { s.charge = 0; out.shove = { x: -px / pd, z: -pz / pd }; }
        }
        if (s.moveTimer <= 0) { const p = randomCorralPos(); s.targetX = p.x; s.targetZ = p.z; s.moveTimer = 2.5 + Math.random() * 5.5; }
        const dx = s.targetX - g.position.x, dz = s.targetZ - g.position.z, dist = Math.hypot(dx, dz);
        const grazing = dist <= 0.35;
        if (!grazing) {
          const speed = (s.charge > 0 ? 9 : s.fleeTimer > 0 ? (b === "frenzy" ? 5.6 : b === "docile" ? 3.4 : 4.4) : 1.35) * (stampede && s.charge <= 0 ? 1.8 : 1);
          g.position.x = Math.max(-15.5, Math.min(15.5, g.position.x + dx / dist * speed * dt));
          g.position.z = Math.max(-28.5, Math.min(-3.5, g.position.z + dz / dist * speed * dt));
          let turn = Math.atan2(dx, dz) - g.rotation.y;
          turn = Math.atan2(Math.sin(turn), Math.cos(turn));
          g.rotation.y += turn * Math.min(1, dt * 9);
          s.walkPhase += dt * (3.5 + speed * 2.4);
          const amp = Math.min(0.62, 0.22 + speed * 0.075);
          md.legs.forEach((leg, i) => { const ph = s.walkPhase + (i === 0 || i === 3 ? 0 : Math.PI); leg.rotation.x = Math.sin(ph) * amp; md.shins[i].rotation.x = Math.max(0, Math.cos(ph)) * amp * (i < 2 ? 1.5 : 1.1); });
          md.body.position.y = md.bodyY + Math.abs(Math.sin(s.walkPhase)) * 0.022 * (1 + speed * 0.3); md.body.rotation.z = Math.sin(s.walkPhase) * 0.02;
        } else { md.legs.forEach(l => { l.rotation.x *= 0.85; }); md.shins.forEach(l => { l.rotation.x *= 0.85; }); }
        const down = grazing ? 1.12 + Math.sin(elapsed * 5 + s.id) * 0.03 : s.fleeTimer > 0 ? -0.18 : Math.sin(elapsed * 0.7 + s.id * 3) * 0.08; // pastar, huir o mirar
        md.neck.rotation.x += (down - md.neck.rotation.x) * Math.min(1, dt * 3.5);
        md.head.rotation.x = grazing ? 0.12 + Math.sin(elapsed * 9 + s.id) * 0.05 : 0;
        md.head.rotation.y = grazing ? 0 : Math.sin(elapsed * 0.5 + s.id * 5) * 0.35;
        md.tail.rotation.z = Math.sin(elapsed * 7 + s.id) * Math.max(0, Math.sin(elapsed * 0.6 + s.id)) * 0.5;
        md.animal.setLod(pd);
        let y = b === "float" ? 0.55 + Math.sin(elapsed * 1.8 + s.id) * 0.18 : 0;
        if (s.hitFlash > 0) { s.hitFlash -= dt; y += Math.sin(s.hitFlash / 0.14 * Math.PI) * 0.25; }
        g.position.y = Math.max(0, y);
      }

      // Las ovejas no se atraviesan entre sí ni al jugador
      for (let i = 0; i < sheepSlots.length; i++) {
        const a = sheepSlots[i]; if (a.state === "respawning") continue; const p = a.meshData.group.position;
        for (let j = i + 1; j < sheepSlots.length; j++) {
          const b = sheepSlots[j]; if (b.state === "respawning") continue; const q = b.meshData.group.position, x = p.x - q.x, z = p.z - q.z, d = Math.hypot(x, z) || 0.01, over = 1.35 - d;
          if (over > 0) { const k = Math.min(over, dt * 1.6) / d * 0.5, ma = a.state === "sheared" ? 0 : 1, mb = b.state === "sheared" ? 0 : 1; p.x += x * k * ma; p.z += z * k * ma; q.x -= x * k * mb; q.z -= z * k * mb; }
        }
        const x = p.x - playerPos.x, z = p.z - playerPos.z, d = Math.hypot(x, z) || 0.01;
        if (d < 1.1 && a.state === "alive" && a.charge <= 0) { const k = Math.min(1.1 - d, dt * 4) / d; p.x += x * k; p.z += z * k; }
      }

      // Miez (compañera eterna en el corral) + Vacas 3D del establo
      {
        const mg = miez.meshData.group;
        miez.moveTimer -= dt;
        if (miez.moveTimer <= 0) { const p = randomCorralPos(); miez.targetX = p.x * 0.7; miez.targetZ = p.z; miez.moveTimer = 4 + Math.random() * 5; }
        const dx = miez.targetX - mg.position.x, dz = miez.targetZ - mg.position.z, d = Math.hypot(dx, dz);
        if (d > 0.4) {
          mg.position.x += dx / d * 1.2 * dt; mg.position.z += dz / d * 1.2 * dt;
          let turn = Math.atan2(dx, dz) - mg.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
          mg.rotation.y += turn * Math.min(1, dt * 6);
          miez.walkPhase += dt * 5.2;
          miez.meshData.legs.forEach((leg, i) => { const ph = miez.walkPhase + (i === 0 || i === 3 ? 0 : Math.PI); leg.rotation.x = Math.sin(ph) * 0.3; });
        } else { miez.meshData.legs.forEach(l => { l.rotation.x *= 0.88; }); }
        miez.meshData.neck.rotation.x = d <= 0.4 ? 0.65 + Math.sin(elapsed * 3) * 0.04 : 0.05;
        miez.bell.rotation.z = Math.sin(elapsed * (d > 0.4 ? 9 : 2.5)) * (d > 0.4 ? 0.28 : 0.06);
        miez.meshData.animal.setLod(mg.position.distanceTo(playerPos));
      }
      for (const cw of cows3d) {
        cw.head.rotation.x = 0.22 + Math.sin(elapsed * 1.6 + cw.phase) * 0.16;
        cw.head.rotation.y = Math.sin(elapsed * 0.7 + cw.phase) * 0.25;
        cw.tail.rotation.z = Math.sin(elapsed * 3.5 + cw.phase) * 0.32;
      }

      // Manada (si está saciada y hay Vampiros del Alba, los lobos salen a defender el corral!)
      if (wolfFeastTimer > 0) wolfFeastTimer -= dt;
      const activeVamps = eco.state.wolfFedTimer > 0 ? foes.filter(f => f.kind === "vampires" && f.hp > 0) : [];
      for (let wi = 0; wi < wolves.length; wi++) {
        const w = wolves[wi];
        const p = w.group.position, feast = wolfFeastTimer > 0;
        w.biteCd = Math.max(0, (w.biteCd || 0) - dt);
        if (activeVamps.length) {
          const target = activeVamps[wi % activeVamps.length];
          const tp = target.group.position, dx = tp.x - p.x, dz = tp.z - p.z, d = Math.hypot(dx, dz) || 1;
          w.group.lookAt(tp.x, 0, tp.z);
          if (d > 1.85) {
            const spd = 7.4;
            p.x += dx / d * spd * dt; p.z += dz / d * spd * dt;
            w.legs.forEach((l, i) => { const ph = elapsed * 16 + w.phase + (i % 3 ? Math.PI : 0); l.rotation.x = Math.sin(ph) * 0.65; w.shins[i].rotation.x = Math.max(0, Math.cos(ph)) * 0.85; });
          } else {
            w.neck.rotation.x = 0.35 + Math.sin(elapsed * 18 + w.phase) * 0.2;
            if (w.biteCd <= 0) {
              w.biteCd = 0.85;
              const biteDmg = Math.max(1, Math.round(eco.damage() * (0.45 + eco.state.wolfLevel * 0.22)));
              target.hp -= biteDmg; target.hit = 0.14;
              spawnBloodBurst(tp.clone().setY(1.0), 6, 2.8);
              if (target.hp <= 0 && !out.wolfKills.includes(target)) out.wolfKills.push(target);
            }
          }
          w.tail.rotation.y = Math.sin(elapsed * 14 + w.phase) * 0.5;
          w.animal.setLod(p.distanceTo(playerPos));
          p.y = 0;
          continue;
        }
        w.tail.rotation.y = Math.sin(elapsed * (feast ? 18 : 5) + w.phase) * 0.45;
        w.head.rotation.y = feast ? 0 : Math.sin(elapsed * 0.8 + w.phase) * 0.4;
        w.neck.rotation.x = feast ? 0.95 + Math.sin(elapsed * 16 + w.phase) * 0.18 : Math.sin(elapsed * 0.6 + w.phase) * 0.1;
        w.tail.rotation.x = -0.15 + Math.sin(elapsed * 1.3 + w.phase) * 0.08; w.animal.setLod(p.distanceTo(playerPos));
        const a = Math.atan2(p.z - den.z, p.x - den.x), tx = feast ? den.x + Math.cos(a) * 2.1 : w.homeX, tz = feast ? den.z + Math.sin(a) * 2.1 : w.homeZ;
        const go = Math.min(1, Math.hypot(tx - p.x, tz - p.z)); w.legs.forEach((l, i) => { const ph = elapsed * 13 + w.phase + (i % 3 ? Math.PI : 0); l.rotation.x = Math.sin(ph) * 0.5 * go; w.shins[i].rotation.x = Math.max(0, Math.cos(ph)) * 0.6 * go; });
        p.x += (tx - p.x) * Math.min(1, dt * 3); p.z += (tz - p.z) * Math.min(1, dt * 3);
        if (go > 0.25) w.group.lookAt(tx, 0, tz); else w.group.lookAt(den.x, 0, den.z);
        p.y = 0;
      }

      // Máquinas: solo se mueven si están trabajando
      for (const id in machines) {
        const m = machines[id], st = eco.state.stations[id], def = eco.station[id];
        m.label.visible = Math.hypot(playerPos.x - def.pos.x, playerPos.z - def.pos.z) > 5; // de cerca ya lo dice la interfaz
        const run = m.tier && (def.from ? st.busy : true) ? eco.efficiency(st.cond) * (st.boost > 0 ? 2.4 : 1) * (def.from ? 1 : 0.4) : 0;
        m.t += dt * run;
        for (const s of m.spin) s.obj.rotation[s.axis] += dt * 2.4 * s.k * run;
        for (const b of m.bob) b.obj.position.y = b.base + Math.sin(m.t * b.k) * b.amp;
        for (const s of m.slide) s.obj.position[s.axis] = s.base + Math.sin(m.t * s.k + s.ph) * s.amp;
        m.boostRing.visible = st.boost > 0;
        m.boostRing.material.opacity = Math.min(1, st.boost / 10) * (0.6 + Math.sin(elapsed * 12) * 0.3);
        if (m.pop < 1) { m.pop = Math.min(1, m.pop + dt * 2); const k = m.pop; m.group.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.18 - (1 - k) * 0.4); }
        const d = Math.hypot(playerPos.x - def.pos.x, playerPos.z - def.pos.z);
        m.label.material.opacity = Math.max(0, Math.min(1, (13 - d) / 5));
        if (run && st.cond < 40 && Math.random() < dt * 5) burst(tuftGeo, tuftMats.smoke || (tuftMats.smoke = share(std(0x55505a))), new THREE.Vector3(def.pos.x, 2, def.pos.z), 1, 0.6, 0.5, 0.6, false);
      }

      nodes.forEach((n, i) => {
        const ready = eco.nodeReady(i);
        n.shake = Math.max(0, n.shake - dt);
        const target = ready ? 1 : 0.3;
        n.group.scale.y += (target - n.group.scale.y) * Math.min(1, dt * 5);
        n.group.position.x = n.def.x + Math.sin(n.shake * 90) * n.shake * 0.35;
      });

      for (const f of foes) {
        const p = f.group.position; f.hit = Math.max(0, f.hit - dt);
        if (f.kind === "moths") {
          p.set(f.cx + Math.sin(elapsed * 1.1 + f.phase) * 1.8, 1.8 + Math.sin(elapsed * 2.3 + f.phase) * 0.5, f.cz + Math.cos(elapsed * 0.9 + f.phase) * 1.8);
          f.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(elapsed * 22 + f.phase) * 0.8; });
          f.group.rotation.y = elapsed + f.phase;
        } else if (f.kind === "vampires") {
          const prey = sheepSlots.filter(s => s.state === "alive" && !s.infected && s.meshData).sort((a, b) => a.meshData.group.position.distanceTo(p) - b.meshData.group.position.distanceTo(p))[0];
          p.y = 0.16 + Math.sin(elapsed * 3.2 + f.phase) * 0.1;
          if (f.arms) f.arms.forEach((a, i) => { a.rotation.x = Math.sin(elapsed * 5 + f.phase + i) * 0.25; });
          if (prey) {
            const t = prey.meshData.group.position, dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz) || 1;
            if (d > 1.65) { p.x += dx / d * 3.6 * dt; p.z += dz / d * 3.6 * dt; f.biteTime = 0; }
            else {
              f.biteTime += dt;
              if (f.biteTime >= 1.8) {
                f.biteTime = 0;
                prey.infected = true; prey.plagueTimer = 22;
                spawnWoolBurst(t.clone().setY(1.1), 0xb922ff, 14);
                spawnBloodBurst(t.clone().setY(1.0), 10, 3);
                out.infected.push(prey);
              }
            }
            f.group.lookAt(t.x, p.y, t.z);
          }
        } else {
          const prey = sheepSlots.filter(s => s.state === "alive").sort((a, b) => a.meshData.group.position.distanceTo(p) - b.meshData.group.position.distanceTo(p))[0];
          if (prey) {
            const t = prey.meshData.group.position, d = p.distanceTo(t) || 1;
            if (d > 1.5) { p.x += (t.x - p.x) / d * 3.4 * dt; p.z += (t.z - p.z) / d * 3.4 * dt; }
            else if (Math.random() < dt * 0.09) { spawnBloodBurst(t.clone().setY(1), 20, 4); spawnBloodDecal(t.x, t.z); removeSheep(prey); }
            f.group.lookAt(t.x, 0, t.z);
            f.legs.forEach((l, i) => { const ph = elapsed * 13 + (i % 3 ? 0 : Math.PI); l.rotation.x = Math.sin(ph) * 0.55; f.shins[i].rotation.x = Math.max(0, Math.cos(ph)) * 0.8; }); f.animal.setLod(p.distanceTo(playerPos));
          }
        }
        f.group.scale.setScalar(f.hit > 0 ? 1.18 : 1);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt; p.vy -= 9.8 * dt;
        p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += dt * 6; p.mesh.rotation.y += dt * 5;
        if (p.mesh.position.y <= 0.06) {
          p.mesh.position.y = 0.06; p.vy *= -0.25; p.vx *= 0.5; p.vz *= 0.5;
          if (p.isBlood && Math.random() < 0.25) spawnBloodDecal(p.mesh.position.x, p.mesh.position.z);
        }
        if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); }
      }
      for (let i = decals.length - 1; i >= 0; i--) {
        decals[i].life -= dt;
        if (decals[i].life <= 0) { scene.remove(decals[i].mesh); decals.splice(i, 1); }
      }
      return out;
    }

    return {
      sheepSlots, foes, nodes, miez, initSheep, serializeSheep, removeSheep, rescaleSheep, reactToHit, refreshLook,
      syncWolves, syncCows, syncMachines, triggerWolfFeast, triggerRitualVFX, spawnBloodBurst, spawnWoolBurst, spawnGoldBurst, spawnFoes, clearFoes, killFoe, update
    };
  }

  return { create };
})();
