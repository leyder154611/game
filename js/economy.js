// ============================================================
// SANGRE Y LANA — Núcleo de reglas (sin DOM ni Three.js)
// Lo usan el juego y el simulador de ritmo (tools/simulate.js).
// ============================================================
(function (root) {
  const CFG = root.GAME_CONFIG;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const STATE_VERSION = 2;
  const byId = {};
  CFG.STATIONS.forEach(s => { byId[s.id] = s; });

  const emptyBag = () => Object.fromEntries(CFG.BREED_ORDER.map(b => [b, { n: 0, q: 0 }]));

  function newState() {
    return {
      version: STATE_VERSION,
      gold: 0, vampLevel: 1, vampXp: 0, clawLevel: 1,
      respawnLevel: 0, redChanceLevel: 0, blackChanceLevel: 0, attackSpeedLevel: 0,
      lineage: 0, pasture: 0, troughLevel: 0, hay: 1, welfare: 75,
      wolfCount: CFG.INITIAL_WOLVES, wolfLevel: 1, wolfFedTimer: 0,
      blood: {
        tier: 0,              // 0..5 (1 = Aguja de Oro, 3 = Filtro Mágico, 4 = Establo de Vacas, 5 = Cáliz)
        thirst: 100,          // 0..100 (baja lentamente; <20 = sed crítica)
        maidenCc: 0,          // cm³ de sangre de doncellas almacenada
        cowCc: 0,             // cm³ de sangre filtrada de vacas
        cows: 0,              // vacas en el establo
        cowFeed: 0,           // 0..1 alimento de las vacas
        morality: 50,         // 0 (Señor del Vellón) .. 100 (Pastor de Ceniza / Redención)
        merchantDead: false,
        maidensFreed: false,
        lastVillageDay: 0,    // último Día 7 en que compraste al mercader
        buffTimer: 0          // impulso activo al beber sangre
      },
      sack: emptyBag(),
      store: Object.fromEntries(CFG.PRODUCTS.map(p => [p, emptyBag()])),
      mats: Object.fromEntries(Object.keys(CFG.MATERIALS).map(m => [m, 0])),
      stations: Object.fromEntries(CFG.STATIONS.map(s => [s.id, { tier: 0, lvl: 1, cond: 100, boost: 0, on: true }])),
      perks: {},
      orders: [], offers: [], offerTimer: 0, orderSeq: 1, rep: 0,
      event: null, eventTimer: 300,
      nodes: CFG.NODES.map(() => ({ hp: 0, t: 0 })),
      stage: 1, stageBase: {}, mantle: Object.fromEntries(CFG.BREED_ORDER.map(b => [b, 0])),
      won: false, wonAt: 0,
      stats: {
        playTime: 0, sheepSheared: 0, wolvesFed: 0, totalGoldEarned: 0, slashes: 0, crits: 0,
        byBreed: Object.fromEntries(CFG.BREED_ORDER.map(b => [b, 0])),
        made: { roving: 0, yarn: 0, dyed: 0, cloth: 0 }, wasted: 0,
        orders: 0, ordersLost: 0, fine: {}, events: 0, eventsLost: 0, repairs: 0, matsGathered: 0, bestQuality: 0,
        stageTimes: []
      },
      world: null // posición del jugador, rebaño y carga (lo rellena la vista)
    };
  }

  // Mezcla un guardado sobre un estado nuevo: los campos que falten toman su valor inicial
  function hydrate(saved) {
    const merge = (base, src) => {
      if (Array.isArray(base)) return Array.isArray(src) ? src : base;
      if (base && typeof base === "object") {
        const out = Object.assign({}, base);
        if (src && typeof src === "object") for (const k in src) out[k] = k in base ? merge(base[k], src[k]) : src[k];
        return out;
      }
      if (typeof base === "number") return Number.isFinite(src) ? src : base;
      if (typeof base === "boolean") return typeof src === "boolean" ? src : base;
      return src === undefined ? base : src;
    };
    const s = merge(newState(), saved || {});
    s.clawLevel = clamp(Math.round(s.clawLevel), 1, 8);
    s.vampLevel = clamp(Math.round(s.vampLevel), 1, 20);
    s.stage = clamp(Math.round(s.stage), 1, CFG.STAGES.length);
    while (s.nodes.length < CFG.NODES.length) s.nodes.push({ hp: 0, t: 0 });
    s.version = STATE_VERSION;
    return s;
  }

  // Partidas de la primera versión del juego
  function migrateV1(old) {
    const s = newState();
    ["gold", "vampLevel", "vampXp", "clawLevel", "respawnLevel", "redChanceLevel", "blackChanceLevel", "attackSpeedLevel", "wolfCount", "wolfLevel"]
      .forEach(k => { if (Number.isFinite(old[k])) s[k] = old[k]; });
    s.wolfLevel = Math.min(s.wolfLevel, CFG.MAX_WOLF_LEVEL);
    for (const b in old.wool || {}) if (s.sack[b]) s.sack[b] = { n: old.wool[b] || 0, q: 50 };
    const m = old.machines || {}, tier = l => l > 0 ? Math.min(3, 1 + Math.floor(l / 3)) : 0;
    s.stations.spin.tier = tier(m.spinning_wheel || 0);
    s.stations.loom.tier = tier(Math.max(m.gothic_loom || 0, m.tapestry_press || 0));
    s.stations.dye.tier = tier(m.crimson_vat || 0);
    s.stations.tailor.tier = tier(m.tailor_table || 0);
    s.stations.forge.tier = tier(m.cursed_forge || 0);
    const best = Math.max(...Object.values(s.stations).map(x => x.tier));
    if (best) { s.stations.card.tier = Math.max(1, s.stations.spin.tier); s.stations.forge.tier = Math.max(s.stations.forge.tier, best - 1); }
    const o = old.stats || {};
    s.stats.sheepSheared = o.sheepSheared || 0; s.stats.wolvesFed = o.wolvesFed || 0; s.stats.totalGoldEarned = o.totalGoldEarned || 0;
    s.stageBase = snapshot(s);
    return hydrate(s);
  }

  function snapshot(s) {
    return JSON.parse(JSON.stringify({
      shear: s.stats.sheepSheared, feed: s.stats.wolvesFed, orders: s.stats.orders, events: s.stats.events,
      repair: s.stats.repairs, byBreed: s.stats.byBreed, made: s.stats.made, fine: s.stats.fine, time: s.stats.playTime
    }));
  }

  function create(initial, hooks = {}, rng = Math.random) {
    const s = initial || newState();
    const emit = (type, data) => { if (hooks.on) hooks.on(type, data || {}); };
    const has = id => !!s.perks[id];
    const rand = (a, b) => a + rng() * (b - a);

    // ---------------- derivados ----------------
    const vamp = () => CFG.getVampireStats(s.vampLevel);
    const damage = () => Math.max(1, Math.round(CFG.CLAWS[s.clawLevel - 1].damage * vamp().dmgMult * (s.blood && s.blood.buffTimer > 0 ? (s.blood.tier >= 5 ? 1.35 : 1.2) : 1)));
    const attacksPerSecond = () => vamp().attackSpeed + s.attackSpeedLevel * 0.65;
    const critChance = () => vamp().critChance + (s.event && s.event.id === "moon" ? 0.2 : 0);
    const dps = () => damage() * attacksPerSecond() * (1 + critChance() * (vamp().critMult - 1));
    const lineageHp = () => Math.pow(CFG.LINEAGE_HP, s.lineage);
    const lineageWool = () => Math.pow(CFG.LINEAGE_WOOL, s.lineage);
    const respawnSeconds = () => CFG.RESPAWN_UPGRADES[s.respawnLevel].seconds * (s.welfare < 35 ? 1.4 : 1);
    const packMult = () => 1 + (s.wolfCount - 3) * 0.25 + (s.wolfLevel - 1) * 0.45;
    const repBonus = () => Math.min(0.5, s.rep * 0.004);
    const troughSeconds = () => CFG.TROUGH_SECONDS + s.troughLevel * 300;
    const hayCost = () => Math.max(5, Math.ceil((1 - s.hay) * 30 * lineageWool() * (1 + s.stage * 0.15)));

    function breedChances() {
      const moon = s.event && s.event.id === "moon";
      return {
        lunar: s.stage >= 6 ? (moon ? CFG.LUNAR_CHANCE_MOON : CFG.LUNAR_CHANCE + (s.stage - 6) * 0.012) : 0,
        black: (CFG.BASE_BLACK_CHANCE + s.blackChanceLevel * CFG.BLACK_CHANCE_STEP) * (moon ? 1.6 : 1),
        horned: s.stage >= 4 ? CFG.HORNED_CHANCE : 0,
        red: (CFG.BASE_RED_CHANCE + s.redChanceLevel * CFG.RED_CHANCE_STEP) * (moon ? 1.4 : 1),
        merino: s.stage >= 2 ? CFG.MERINO_CHANCE : 0
      };
    }
    function rollBreed() {
      let r = rng();
      const c = breedChances();
      // racha seca: tras 45 nacimientos sin una lunar, la siguiente lo es
      if (c.lunar) {
        s.lunarDry = (s.lunarDry || 0) + 1;
        if (s.lunarDry >= 45 || r < c.lunar) { s.lunarDry = 0; return CFG.SHEEP_TYPES.lunar; }
      }
      for (const b in c) { if (r < c[b]) return CFG.SHEEP_TYPES[b]; r -= c[b]; }
      return CFG.SHEEP_TYPES.white;
    }
    const sheepHp = type => Math.round(type.maxHp * lineageHp());

    // ---------------- existencias ----------------
    function add(bag, breed, n, q) {
      if (n <= 0) return;
      const c = bag[breed];
      c.q = (c.q * c.n + q * n) / (c.n + n);
      c.n += n;
    }
    const total = bag => CFG.BREED_ORDER.reduce((t, b) => t + bag[b].n, 0);
    const reserved = (product, breed) =>
      s.orders.reduce((t, o) => t + (o.product === product && o.breed === breed ? o.amount : 0), 0);

    function addGold(n) { s.gold += n; s.stats.totalGoldEarned += n; }
    function addXp(n) {
      if (s.vampLevel >= 20) return;
      s.vampXp += n;
      let up = false;
      while (s.vampLevel < 20 && s.vampXp >= CFG.getVampireXpRequired(s.vampLevel)) {
        s.vampXp -= CFG.getVampireXpRequired(s.vampLevel);
        s.vampLevel++; up = true;
      }
      if (s.vampLevel >= 20) s.vampXp = 0;
      if (up) emit("vampLevel", { level: s.vampLevel, rank: vamp().rank });
    }

    // ---------------- esquila y lobos ----------------
    function fleeceQuality(type, clean) {
      return clamp(type.quality + (s.welfare - 50) * 0.3 + s.pasture * 2 + (clean ? 6 : 0), 5, 100);
    }
    // slot: { typeCfg, hp, maxHp, woolAwardedSoFar }
    function hitSheep(slot, dmg, crit) {
      const type = slot.typeCfg;
      const dealt = Math.min(slot.hp, dmg);
      slot.hp = Math.max(0, slot.hp - dmg);
      const wmul = lineageWool() * (s.event && s.event.id === "stampede" ? 1.6 : 1) * (crit && has("claw_card") ? 1.5 : 1);
      const expected = Math.floor((1 - slot.hp / slot.maxHp) * type.woolYield);
      let wool = 0;
      const q = fleeceQuality(type, crit);
      if (expected > slot.woolAwardedSoFar) {
        wool = (expected - slot.woolAwardedSoFar) * wmul;
        slot.woolAwardedSoFar = expected;
      }
      addXp(dealt / lineageHp() * 0.04 * Math.pow(1.35, s.lineage));
      const done = slot.hp <= 0;
      if (done) {
        wool += Math.ceil(type.woolYield * 0.35) * wmul;
        s.stats.sheepSheared++;
        s.stats.byBreed[type.id]++;
      }
      add(s.sack, type.id, wool, q);
      return { wool, done, quality: q };
    }

    function feedWolves(type, auto) {
      const k = packMult() * (auto ? 0.75 : 1);
      const xp = Math.round(type.wolfXp * k * Math.pow(1.35, s.lineage));
      const gold = Math.round(type.wolfGold * k * lineageWool() * 0.8);
      addGold(gold); addXp(xp);
      s.stats.wolvesFed++;
      s.wolfFedTimer = Math.min(360, (s.wolfFedTimer || 0) + 120);
      const bone = 1 + (rng() < 0.15 * s.wolfLevel ? 1 : 0) + (type.maxHp >= 3000 ? 1 : 0);
      s.mats.bone += bone;
      if (has("blood_dye")) s.stations.dye.boost = Math.min(90, s.stations.dye.boost + 25);
      return { xp, gold, bone };
    }
    function sacrificeSheep(type) {
      const xp = Math.round(type.wolfXp * 1.15 * Math.pow(1.35, s.lineage));
      const gold = Math.round(type.wolfGold * 1.25 * lineageWool());
      const bone = 2;
      addGold(gold); addXp(xp); s.mats.bone += bone;
      s.welfare = Math.min(100, s.welfare + 12);
      s.blood.morality = clamp(s.blood.morality + 4, 0, 100);
      s.stats.rituals = (s.stats.rituals || 0) + 1;
      emit("ritual", { type, xp, gold, bone });
      return { xp, gold, bone };
    }

    function unloadSack() {
      const n = total(s.sack);
      for (const b of CFG.BREED_ORDER) { add(s.store.raw, b, s.sack[b].n, s.sack[b].q); s.sack[b] = { n: 0, q: 0 }; }
      return n;
    }

    // ---------------- comedero ----------------
    function fillTrough() {
      const cost = hayCost();
      if (s.hay > 0.95) return { ok: false, why: "El comedero está lleno." };
      if (s.gold < cost) return { ok: false, why: `Necesitas ${cost} de oro para comprar heno.` };
      s.gold -= cost; s.hay = 1;
      return { ok: true, cost };
    }

    // ---------------- vetas de material ----------------
    const nodeHp = i => CFG.MATERIALS[CFG.NODES[i].mat].hp;
    const nodeReady = i => s.nodes[i].t <= 0;
    function hitNode(i, dmg) {
      const n = s.nodes[i], mat = CFG.NODES[i].mat, def = CFG.MATERIALS[mat];
      if (n.t > 0) return { blocked: "empty" };
      if (s.clawLevel < def.claw) return { blocked: "claw", need: def.claw };
      if (n.hp <= 0) n.hp = def.hp;
      n.hp -= dmg;
      if (n.hp > 0) return { ratio: n.hp / def.hp };
      n.hp = 0; n.t = CFG.NODE_RESPAWN;
      const got = def.yield + (rng() < 0.35 ? 1 : 0);
      s.mats[mat] += got; s.stats.matsGathered += got;
      return { ratio: 0, got, mat };
    }

    // ---------------- estaciones ----------------
    function stationStats(id, tier, lvl) {
      const st = s.stations[id];
      tier = tier === undefined ? st.tier : tier; lvl = lvl === undefined ? st.lvl : lvl;
      if (!tier) return null;
      const t = tier - 1;
      if (id === "tailor") return { slots: 1 + Math.ceil(tier / 2), pay: 1 + tier * 0.12 + (lvl - 1) * 0.03, time: 1 + tier * 0.08 };
      if (id === "forge") return { wear: Math.max(0.35, 1 - tier * 0.09 - (lvl - 1) * 0.015), repair: Math.max(0.4, 1 - tier * 0.08 - (lvl - 1) * 0.01), unlocks: Math.min(6, tier + 1) };
      return {
        rate: CFG.TIER_RATE * Math.pow(CFG.TIER_RATE_GROWTH, t) * (1 + (lvl - 1) * CFG.REFINE_RATE) * (id === "loom" && has("shuttle") ? 1.3 : 1),
        waste: CFG.TIER_WASTE[t] * (1 - (lvl - 1) * 0.05),
        gain: CFG.TIER_QGAIN[t] + (id === "dye" && has("deep_color") ? 8 : 0),
        cap: CFG.TIER_QCAP[t], life: CFG.TIER_LIFE[t]
      };
    }
    const efficiency = cond => cond >= 60 ? 1 : 0.35 + 0.65 * (cond / 60);

    function buildCost(id) {
      const def = byId[id], st = s.stations[id];
      if (st.tier >= 6) return null;
      const t = st.tier;
      return { gold: Math.round(CFG.TIER_GOLD[t] * def.costMult), mats: CFG.TIER_MATS[t] };
    }
    function buildBlock(id, tier) { // motivos por los que aún no se puede construir ese nivel
      const def = byId[id], out = [];
      if (s.stations[id].tier < tier - 1) out.push(`Construye antes ${def.tiers[tier - 2][0]}`);
      if (s.stage < def.stage[tier - 1]) out.push(`Se desbloquea en la etapa ${def.stage[tier - 1]}`);
      if (id !== "forge" && tier > 1 && s.stations.forge.tier < tier - 1) out.push(`Necesita ${byId.forge.tiers[tier - 2][0]} en la Forja`);
      return out;
    }
    const canPay = c => !!c && s.gold >= c.gold && Object.keys(c.mats || {}).every(m => s.mats[m] >= c.mats[m]);
    function pay(c) { s.gold -= c.gold; for (const m in c.mats || {}) s.mats[m] -= c.mats[m]; }
    function build(id) {
      const st = s.stations[id], c = buildCost(id);
      if (!c || buildBlock(id, st.tier + 1).length || !canPay(c)) return false;
      pay(c); st.tier++; st.lvl = 1; st.cond = 100;
      emit("built", { id, tier: st.tier, name: byId[id].tiers[st.tier - 1][0] });
      return true;
    }
    function refineCost(id) {
      const st = s.stations[id];
      if (!st.tier || st.lvl >= CFG.REFINE_MAX) return null;
      return { gold: Math.round(CFG.TIER_GOLD[st.tier - 1] * byId[id].costMult * 0.3 * Math.pow(1.5, st.lvl - 1)), mats: {} };
    }
    function refine(id) {
      const c = refineCost(id);
      if (!canPay(c)) return false;
      pay(c); s.stations[id].lvl++;
      emit("refined", { id });
      return true;
    }
    function repairCost(id) {
      const st = s.stations[id], miss = 100 - st.cond;
      const k = (s.stations.forge.tier ? stationStats("forge").repair : 1) * (has("lanolin") ? 0.7 : 1);
      const lan = Math.ceil(miss / 14);
      const enough = s.mats.lanolin >= lan;
      const gold = Math.round(CFG.TIER_GOLD[Math.max(0, st.tier - 1)] * byId[id].costMult * 0.05 * (miss / 100) * k * (enough ? 1 : 2.5));
      return { gold: Math.max(2, gold), mats: enough ? { lanolin: lan } : {}, dry: !enough };
    }
    function repair(id, auto) {
      const st = s.stations[id];
      if (!st.tier || st.cond > 97) return false;
      const c = repairCost(id);
      if (!canPay(c)) return false;
      pay(c); st.cond = 100; if (!auto) s.stats.repairs++;
      emit("repaired", { id, auto });
      return true;
    }
    function boost(id) { // un zarpazo impulsa la máquina
      const st = s.stations[id];
      if (!st.tier || !byId[id].from) return false;
      st.boost = Math.min(has("momentum") ? 120 : 60, st.boost + (has("momentum") ? 2.4 : 1.2));
      return true;
    }

    const perkBlock = p => {
      const out = [];
      if (s.stations[p.station].tier < p.tier) out.push(`Necesita ${byId[p.station].tiers[p.tier - 1][0]}`);
      return out;
    };
    function buyPerk(id) {
      const p = CFG.PERKS.find(x => x.id === id);
      if (!p || has(id) || perkBlock(p).length || !canPay(p)) return false;
      pay(p); s.perks[id] = true;
      emit("perk", { name: p.name });
      return true;
    }

    function pickBreed(product, tier) {
      // primero lo que piden los encargos, luego lo más valioso
      let best = null, bestScore = -1;
      for (const b of CFG.BREED_ORDER) {
        const type = CFG.SHEEP_TYPES[b];
        if (type.tier > tier) continue;
        const free = s.store[product][b].n - reserved(product, b);
        if (free <= 0.01) continue;
        const wanted = s.orders.some(o => o.breed === b && CFG.PRODUCTS.indexOf(o.product) > CFG.PRODUCTS.indexOf(product)
          && s.store[o.product][b].n < o.amount);
        const mantle = s.stage === 8 && s.mantle[b] + s.store.cloth[b].n < CFG.MANTLE[b];
        const score = type.woolValue + (wanted ? 1000 : 0) + (mantle ? 500 : 0);
        if (score > bestScore) { bestScore = score; best = b; }
      }
      return best;
    }

    function tickStation(def, dt) {
      const st = s.stations[def.id];
      st.busy = null;
      if (st.boost > 0) st.boost = Math.max(0, st.boost - dt);
      if (!st.tier || !st.on || !def.from) return;
      const ss = stationStats(def.id);
      let speed = ss.rate * efficiency(st.cond) * (st.boost > 0 ? 2 : 1);
      if (s.event && s.event.id === "frost" && st.boost <= 0) speed *= 0.5;
      let budget = speed * dt, worked = false;
      for (let guard = 0; guard < 6 && budget > 1e-6; guard++) {
        const b = pickBreed(def.from, st.tier);
        if (!b) break;
        const src = s.store[def.from][b];
        const take = Math.min(budget, src.n - reserved(def.from, b));
        const waste = clamp(ss.waste + (st.cond < 60 ? 0.10 * (1 - st.cond / 60) : 0), 0, 0.6);
        const out = take * (1 - waste) * (def.id === "spin" && has("double_ply") ? 1.15 : 1);
        // la herramienta sube la calidad hasta su techo, pero nunca estropea una fibra mejor
        const q = Math.max(src.q - 2, Math.min(ss.cap, src.q + ss.gain - (st.cond < 40 ? 4 : 0)));
        src.n -= take; budget -= take; worked = true; st.busy = b;
        add(s.store[def.to], b, out, q);
        s.stats.made[def.to] += out; s.stats.wasted += take - out > 0 ? take - out : 0;
        if (def.to === "cloth") s.stats.bestQuality = Math.max(s.stats.bestQuality, q);
      }
      if (worked) {
        const wear = s.stations.forge.tier ? stationStats("forge").wear : 1;
        st.cond = Math.max(0, st.cond - 100 / ss.life * wear * dt);
        if (def.id === "card") s.mats.lanolin += dt * 0.022 * (has("lanolin") ? 2 : 1);
        if (st.cond < 40 && has("gargoyle")) repair(def.id, true);
      }
    }

    // ---------------- venta ----------------
    function price(product, breed) {
      const c = s.store[product][breed];
      const m = s.event && s.event.id === "merchant" && s.event.product === product && s.event.breed === breed ? 2 : 1;
      return CFG.SHEEP_TYPES[breed].woolValue * CFG.PRODUCT_INFO[product].mult * (0.5 + (c.q || 50) / 100)
        * (1 + repBonus()) * m * (product === "cloth" && has("heraldry") ? 1.2 : 1);
    }
    const sellable = (product, breed) => Math.max(0, s.store[product][breed].n - reserved(product, breed));
    function sell(product, breed) {
      const n = sellable(product, breed);
      const gold = Math.round(n * price(product, breed));
      if (gold <= 0) return 0;
      s.store[product][breed].n -= n;
      addGold(gold);
      return gold;
    }
    const sellAll = product => CFG.BREED_ORDER.reduce((t, b) => t + sell(product, b), 0);

    // ---------------- encargos ----------------
    const orderSlots = () => s.stations.tailor.tier ? stationStats("tailor").slots : 1;
    function chainTier(product) { // nivel mínimo de máquina hasta llegar a ese producto
      let t = 6;
      for (const d of CFG.STATIONS) {
        if (!d.from) continue;
        if (CFG.PRODUCTS.indexOf(d.to) <= CFG.PRODUCTS.indexOf(product)) t = Math.min(t, s.stations[d.id].tier);
      }
      return t;
    }
    function makeOffer() {
      const products = CFG.PRODUCTS.slice(1).filter(p => chainTier(p) > 0);
      if (!products.length) return null;
      const product = products[Math.min(products.length - 1, Math.floor(Math.pow(rng(), 0.55) * products.length))];
      const chances = breedChances();
      const pool = CFG.BREED_ORDER.filter(b => {
        const c = b === "white" ? 1 : chances[b] || 0;
        return c >= 0.045 && CFG.SHEEP_TYPES[b].tier <= chainTier(product);
      });
      const breed = pool[Math.floor(rng() * pool.length)];
      const type = CFG.SHEEP_TYPES[breed];
      const share = breed === "white" ? Math.max(0.2, 1 - Object.values(chances).reduce((a, b) => a + b, 0)) : chances[breed];
      const minutes = rand(5, 10);
      let keep = 1;
      for (const d of CFG.STATIONS) {
        if (d.from && CFG.PRODUCTS.indexOf(d.to) <= CFG.PRODUCTS.indexOf(product)) keep *= 1 - CFG.TIER_WASTE[Math.max(0, s.stations[d.id].tier - 1)];
      }
      let flow = 1.5 * share * type.woolYield * 1.35 * lineageWool() * keep;
      const rate = Math.min(...CFG.STATIONS.filter(d => d.from && CFG.PRODUCTS.indexOf(d.to) <= CFG.PRODUCTS.indexOf(product)).map(d => stationStats(d.id).rate));
      flow = Math.min(flow, rate * 60 * 0.5);
      const raw = Math.max(6, flow * minutes * 0.8);
      const mag = Math.pow(10, Math.max(0, Math.floor(Math.log10(raw)) - 1));
      const amount = Math.max(5, Math.round(raw / mag) * mag);
      const urgent = rng() < 0.18;
      const need = clamp(28 + s.stage * 7 - rand(0, 12) + (type.quality - 50) * 0.25, 20, 93);
      const minQ = Math.round(need);
      const tail = s.stations.tailor.tier ? stationStats("tailor") : { pay: 1, time: 1 };
      const time = Math.round((minutes * 60 * 1.5 + 420) * (urgent ? 0.55 : 1) * tail.time);
      const unit = type.woolValue * CFG.PRODUCT_INFO[product].mult * (0.5 + minQ / 100);
      const gold = Math.round(amount * unit * (urgent ? 3.2 : 2.1) * tail.pay + 40 * s.stage);
      const mats = {};
      const pool2 = ["wood", "bone"].concat(s.stage >= 3 ? ["iron"] : [], s.stage >= 5 ? ["silver"] : [], s.stage >= 7 ? ["obsidian"] : []);
      mats[pool2[Math.floor(rng() * pool2.length)]] = 2 + Math.floor(rng() * 4);
      return { id: s.orderSeq++, client: CFG.CLIENTS[Math.floor(rng() * CFG.CLIENTS.length)], product, breed, amount, minQ, time, left: time, gold, mats, urgent, rep: urgent ? 3 : 2 };
    }
    function acceptOrder(id) {
      const i = s.offers.findIndex(o => o.id === id);
      if (i < 0 || s.orders.length >= orderSlots()) return false;
      s.orders.push(s.offers.splice(i, 1)[0]);
      return true;
    }
    function orderReady(o) { const c = s.store[o.product][o.breed]; return c.n >= o.amount && c.q >= o.minQ; }
    function deliverOrder(id) {
      const i = s.orders.findIndex(o => o.id === id), o = s.orders[i];
      if (!o || !orderReady(o)) return false;
      const c = s.store[o.product][o.breed], q = c.q;
      c.n -= o.amount;
      s.orders.splice(i, 1);
      addGold(o.gold);
      for (const m in o.mats) s.mats[m] += o.mats[m] * (has("patron") ? 2 : 1);
      s.rep += o.rep * (has("label") ? 2 : 1);
      s.stats.orders++;
      const bucket = Math.floor(q);
      s.stats.fine[bucket] = (s.stats.fine[bucket] || 0) + 1;
      emit("order", { order: o, quality: q });
      return true;
    }
    function dropOrder(id) {
      const i = s.orders.findIndex(o => o.id === id);
      if (i < 0) return false;
      s.orders.splice(i, 1); s.rep = Math.max(0, s.rep - 2); s.stats.ordersLost++;
      return true;
    }
    function tickOrders(dt) {
      for (let i = s.orders.length - 1; i >= 0; i--) {
        const o = s.orders[i];
        o.left -= dt;
        if (o.left <= 0) {
          s.orders.splice(i, 1);
          s.rep = Math.max(0, s.rep - 3); s.stats.ordersLost++;
          emit("orderLost", { order: o });
        }
      }
      if (s.stage < 2) return;
      s.offerTimer -= dt;
      if (s.offerTimer <= 0) {
        s.offerTimer = 80;
        if (s.offers.length >= 4) s.offers.shift();
        const o = makeOffer();
        if (o) { s.offers.push(o); emit("offer", { order: o }); }
      }
    }

    // ---------------- eventos ----------------
    function startEvent(id) {
      const def = CFG.EVENTS[id];
      s.event = { id, left: def.time, foes: def.foes || 0 };
      if (id === "merchant") {
        const p = CFG.PRODUCTS.filter(x => x === "raw" || chainTier(x) > 0), pr = p[Math.floor(rng() * p.length)];
        const have = CFG.BREED_ORDER.filter(b => s.store[pr][b].n > 1);
        s.event.product = pr; s.event.breed = have.length ? have[Math.floor(rng() * have.length)] : "white";
      }
      emit("eventStart", { id, def });
    }
    function endEvent(ok) {
      const id = s.event.id, def = CFG.EVENTS[id];
      s.event = null;
      s.eventTimer = rand(CFG.EVENT_GAP[0], CFG.EVENT_GAP[1]);
      if (ok) {
        s.stats.events++;
        if (def.foes) { s.rep += 2; addGold(Math.round(120 * lineageWool() * s.stage)); s.mats.bone += 4; }
      } else {
        s.stats.eventsLost++;
        if (id === "moths") for (const p of CFG.PRODUCTS) for (const b of CFG.BREED_ORDER) s.store[p][b].n *= 0.88;
        if (id === "raid") s.welfare = Math.max(10, s.welfare - 35);
        if (id === "vampires") s.welfare = Math.max(10, s.welfare - 25);
      }
      emit("eventEnd", { id, ok, def });
    }
    function foeKilled() {
      if (!s.event || !s.event.foes) return;
      s.event.foes--;
      if (s.event.foes <= 0) endEvent(true);
    }
    const foeHp = () => Math.max(4, Math.round(dps() * (s.event && (s.event.id === "raid" || s.event.id === "vampires") ? 3.8 : 1.3)));
    function tickEvent(dt) {
      if (s.event) {
        s.event.left -= dt;
        if (s.event.left <= 0) endEvent(!CFG.EVENTS[s.event.id].foes);
        return;
      }
      if (s.stage < 2) return;
      s.eventTimer -= dt;
      if (s.eventTimer <= 0) {
        const pool = Object.keys(CFG.EVENTS).filter(id => CFG.EVENTS[id].stage <= s.stage && id !== s.lastEvent);
        s.lastEvent = pool[Math.floor(rng() * pool.length)];
        startEvent(s.lastEvent);
      }
    }

    // ---------------- etapas ----------------
    function goalStatus(g) {
      const b = s.stageBase, st = s.stats, k = g[0];
      const of = (now, was) => now - (was || 0);
      switch (k) {
        case "shear": return { now: of(st.sheepSheared, b.shear), max: g[1], text: "Esquila ovejas" };
        case "shearType": return { now: of(st.byBreed[g[1]], b.byBreed && b.byBreed[g[1]]), max: g[2], text: `Esquila: ${CFG.SHEEP_TYPES[g[1]].name}` };
        case "feed": return { now: of(st.wolvesFed, b.feed), max: g[1], text: "Alimenta a los lobos" };
        case "claw": return { now: s.clawLevel, max: g[1], text: `Consigue ${CFG.CLAWS[g[1] - 1].name}` };
        case "tool": return { now: s.stations[g[1]].tier, max: g[2], text: `Construye ${byId[g[1]].tiers[g[2] - 1][0]}` };
        case "make": return { now: of(st.made[g[1]], b.made && b.made[g[1]]), max: g[2], text: `Produce ${CFG.PRODUCT_INFO[g[1]].name.toLowerCase()}` };
        case "orders": return { now: of(st.orders, b.orders), max: g[1], text: "Entrega encargos" };
        case "fine": {
          let n = 0;
          for (const q in st.fine) if (+q >= g[2]) n += st.fine[q] - ((b.fine && b.fine[q]) || 0);
          return { now: n, max: g[1], text: `Entrega encargos de calidad ${g[2]} o más` };
        }
        case "events": return { now: of(st.events, b.events), max: g[1], text: "Supera eventos" };
        case "repair": return { now: of(st.repairs, b.repair), max: g[1], text: "Repara herramientas" };
        case "wolves": return { now: s.wolfCount, max: g[1], text: "Reúne lobos en la manada" };
        case "perks": return { now: Object.keys(s.perks).length, max: g[1], text: "Aprende talentos del taller" };
        case "vamp": return { now: s.vampLevel, max: g[1], text: "Alcanza el nivel de vampiro" };
        case "lineage": return { now: s.lineage, max: g[1], text: "Mejora el linaje del rebaño" };
        case "mantle": {
          const need = Object.keys(CFG.MANTLE);
          return { now: Math.floor(need.reduce((t, x) => t + Math.min(1, s.mantle[x] / CFG.MANTLE[x]), 0) / need.length * 100), max: 100, text: "Teje el Manto (% completado)" };
        }
      }
    }
    const goals = () => CFG.STAGES[s.stage - 1].goals.map(g => { const r = goalStatus(g); r.done = r.now >= r.max; return r; });
    function advanceStage() {
      if (s.won || !goals().every(g => g.done)) return false;
      s.stats.stageTimes.push(Math.round(s.stats.playTime - (s.stageBase.time || 0)));
      if (s.stage >= CFG.STAGES.length) {
        s.won = true; s.wonAt = s.stats.playTime;
        emit("won");
        return true;
      }
      s.stage++;
      s.stageBase = snapshot(s);
      const bonus = Math.round(CFG.TIER_GOLD[Math.min(5, s.stage - 2)] * 0.5);
      addGold(bonus);
      s.offerTimer = 5;
      emit("stage", { stage: s.stage, bonus });
      return true;
    }
    function giveMantle() {
      let n = 0;
      for (const b in CFG.MANTLE) {
        const c = s.store.cloth[b];
        if (c.q < CFG.MANTLE_QUALITY) continue;
        const take = Math.min(CFG.MANTLE[b] - s.mantle[b], sellable("cloth", b));
        if (take > 0) { c.n -= take; s.mantle[b] += take; n += take; }
      }
      return n;
    }

    // ---------------- mejoras simples ----------------
    const upgrades = {
      claw: { max: () => s.clawLevel >= 8, cost: () => CFG.CLAWS[s.clawLevel].cost, need: () => s.stage < CFG.CLAW_STAGE[s.clawLevel] ? `Etapa ${CFG.CLAW_STAGE[s.clawLevel]}` : "", buy: () => s.clawLevel++ },
      speed: { max: () => s.attackSpeedLevel >= CFG.SPEED_MAX_LVL, cost: () => CFG.getSpeedCost(s.attackSpeedLevel), buy: () => s.attackSpeedLevel++ },
      respawn: { max: () => s.respawnLevel >= CFG.RESPAWN_UPGRADES.length - 1, cost: () => CFG.RESPAWN_UPGRADES[s.respawnLevel + 1].cost, buy: () => s.respawnLevel++ },
      red: { max: () => s.redChanceLevel >= CFG.RED_CHANCE_MAX_LVL, cost: () => CFG.getRedChanceCost(s.redChanceLevel), buy: () => s.redChanceLevel++ },
      black: { max: () => s.blackChanceLevel >= CFG.BLACK_CHANCE_MAX_LVL, cost: () => CFG.getBlackChanceCost(s.blackChanceLevel), buy: () => s.blackChanceLevel++ },
      lineage: { max: () => s.lineage >= CFG.LINEAGE_MAX, cost: () => CFG.getLineageCost(s.lineage), need: () => s.stage < s.lineage + 1 ? `Etapa ${s.lineage + 1}` : "", buy: () => s.lineage++ },
      pasture: { max: () => s.pasture >= CFG.PASTURE_MAX, cost: () => CFG.getPastureCost(s.pasture), buy: () => s.pasture++ },
      trough: { max: () => s.troughLevel >= CFG.TROUGH_MAX, cost: () => CFG.getTroughCost(s.troughLevel), buy: () => s.troughLevel++ },
      wolf: { max: () => s.wolfCount >= CFG.MAX_WOLVES, cost: () => CFG.getBuyWolfCost(s.wolfCount), buy: () => s.wolfCount++ },
      wolfLevel: { max: () => s.wolfLevel >= CFG.MAX_WOLF_LEVEL, cost: () => CFG.getUpgradeWolfLevelCost(s.wolfLevel), buy: () => s.wolfLevel++ }
    };
    function upgradeInfo(id) {
      const u = upgrades[id];
      if (u.max()) return { max: true };
      const cost = u.cost(), need = u.need ? u.need() : "";
      return { cost, need, can: !need && s.gold >= cost };
    }
    function upgrade(id) {
      const i = upgradeInfo(id);
      if (!i.can) return false;
      s.gold -= i.cost; upgrades[id].buy();
      emit("upgrade", { id });
      return true;
    }

    // ---------------- paso de tiempo ----------------
    function tick(dt) {
      s.stats.playTime += dt;
      const drain = dt / troughSeconds() * (s.event && s.event.id === "frost" ? 2 : 1);
      const before = s.hay;
      s.hay = Math.max(0, s.hay - drain);
      if (before > 0.2 && s.hay <= 0.2) emit("hayLow");
      const goal = s.hay > 0 ? 75 + s.pasture * 3 : 12;
      s.welfare += clamp(goal - s.welfare, -1, 1) * dt * (s.hay > 0 ? 0.35 : 0.12);
      for (const d of CFG.STATIONS) {
        const was = s.stations[d.id].cond;
        tickStation(d, dt);
        if (was >= 40 && s.stations[d.id].cond < 40) emit("worn", { id: d.id });
      }
      for (const n of s.nodes) if (n.t > 0) n.t -= dt;
      if (s.tendCd > 0) s.tendCd = Math.max(0, s.tendCd - dt);
      if (s.wolfFedTimer > 0) s.wolfFedTimer = Math.max(0, s.wolfFedTimer - dt);
      // Calendario (1 día = 90s; cada 7 días abre el Pueblo de Bușteni) + Sed de Sangre + Filtro Mágico
      const b = s.blood;
      if (b.buffTimer > 0) b.buffTimer = Math.max(0, b.buffTimer - dt);
      const prevThirst = b.thirst;
      b.thirst = Math.max(0, b.thirst - dt * 0.145); // ~11.5 min de 100% a 0% (coincide con el ciclo semanal)
      if (prevThirst >= 20 && b.thirst < 20) emit("thirstLow");
      if (b.tier >= 3 && b.cows > 0 && b.cowFeed > 0) {
        b.cowFeed = Math.max(0, b.cowFeed - dt / 240);
        const rate = b.cows * (b.tier >= 4 ? 2.4 : 1.2); // cm³ por segundo
        b.cowCc = Math.min(2000, b.cowCc + rate * dt);
      }
      const prevDay = Math.floor((s.stats.playTime - dt) / CFG.DAY_SECONDS) + 1;
      const nowDay = Math.floor(s.stats.playTime / CFG.DAY_SECONDS) + 1;
      if (nowDay > prevDay && nowDay % 7 === 0) emit("villageOpen", { day: nowDay });
      tickOrders(dt);
      tickEvent(dt);
    }
    const currentDay = () => Math.floor(s.stats.playTime / CFG.DAY_SECONDS) + 1;
    const isVillageOpen = () => currentDay() % 7 === 0;
    const daysToVillage = () => { const r = currentDay() % 7; return r === 0 ? 0 : 7 - r; };

    function buildBloodNode() {
      const next = CFG.BLOOD_TREE[s.blood.tier];
      if (!next || !canPay(next)) return false;
      pay(next);
      s.blood.tier++;
      if (s.blood.tier === 3 && s.blood.cows === 0) { s.blood.cows = 1; s.blood.cowFeed = 1; } // 1ª vaca al crear el Filtro Mágico
      emit("bloodBuilt", { node: next });
      return true;
    }
    function buyMaidenBlood() {
      const b = s.blood, day = currentDay();
      if (!isVillageOpen()) return { ok: false, why: "El Pueblo solo abre cada 7 días." };
      if (b.merchantDead) return { ok: false, why: "El mercader ya ha caído." };
      if (b.tier < 1) return { ok: false, why: "Necesitas la Aguja de Oro en el Árbol de Gestión." };
      if (b.lastVillageDay === day) return { ok: false, why: "Solo puedes extraer 200 cm³ en esta visita." };
      if (s.gold < CFG.MAIDEN_BLOOD_COST) return { ok: false, why: `Necesitas ${CFG.MAIDEN_BLOOD_COST} oro.` };
      s.gold -= CFG.MAIDEN_BLOOD_COST;
      b.lastVillageDay = day;
      b.maidenCc += CFG.MAIDEN_BLOOD_CC;
      b.morality = clamp(b.morality - 15, 0, 100);
      emit("maidenBlood", { cc: CFG.MAIDEN_BLOOD_CC, morality: b.morality });
      return { ok: true, cc: CFG.MAIDEN_BLOOD_CC };
    }
    function killMerchant() {
      const b = s.blood;
      if (!isVillageOpen() || b.merchantDead) return { ok: false, why: "El mercader no está disponible." };
      b.merchantDead = true;
      b.maidensFreed = true;
      b.morality = clamp(b.morality + 40, 0, 100);
      s.rep += 15;
      const loot = Math.round(350 * (1 + s.stage * 0.5));
      addGold(loot); addXp(180);
      emit("merchantKilled", { loot });
      return { ok: true, loot };
    }
    function buyCow() {
      const b = s.blood, cap = b.tier >= 4 ? CFG.COW_MAX : 2;
      if (b.tier < 3) return { ok: false, why: "Construye primero el Filtro Mágico." };
      if (b.cows >= cap) return { ok: false, why: b.tier < 4 ? "Construye el Establo de Vacas para tener más." : "Establo lleno." };
      const cost = CFG.getCowCost(b.cows);
      if (s.gold < cost) return { ok: false, why: `Necesitas ${cost} oro.` };
      s.gold -= cost; b.cows++; b.cowFeed = Math.max(b.cowFeed, 0.7);
      return { ok: true };
    }
    function feedCows() {
      const b = s.blood;
      if (b.tier < 3 || b.cows <= 0) return { ok: false, why: "Aún no tienes vacas." };
      const cost = Math.round(CFG.COW_FEED_COST * b.cows);
      if (s.gold < cost) return { ok: false, why: `Necesitas ${cost} oro.` };
      s.gold -= cost; b.cowFeed = 1;
      b.morality = clamp(b.morality + 2, 0, 100);
      return { ok: true };
    }
    function drinkBlood(kind) {
      const b = s.blood;
      if (kind === "maiden") {
        if (b.maidenCc < 100) return { ok: false, why: "Necesitas al menos 100 cm³." };
        b.maidenCc -= 100;
        b.thirst = Math.min(100, b.thirst + 55);
        b.buffTimer = Math.max(b.buffTimer, 90);
        addXp(110);
        b.morality = clamp(b.morality - 5, 0, 100);
        return { ok: true, kind };
      }
      if (b.cowCc < 100) return { ok: false, why: "Necesitas al menos 100 cm³ de sangre filtrada." };
      b.cowCc -= 100;
      b.thirst = Math.min(100, b.thirst + (b.tier >= 5 ? 60 : 45));
      b.buffTimer = Math.max(b.buffTimer, b.tier >= 5 ? 120 : 75);
      addXp(b.tier >= 5 ? 130 : 85);
      b.morality = clamp(b.morality + 3, 0, 100);
      return { ok: true, kind };
    }
    function tendFlock() {
      if (s.tendCd > 0) return { ok: false, left: s.tendCd };
      s.welfare = Math.min(100, s.welfare + 12);
      s.tendCd = 90;
      return { ok: true, welfare: s.welfare };
    }

    return {
      state: s, station: byId, tick, has, vamp, damage, attacksPerSecond, critChance, dps, lineageHp, lineageWool, respawnSeconds, packMult,
      repBonus, troughSeconds, hayCost, breedChances, rollBreed, sheepHp, hitSheep, feedWolves, sacrificeSheep, unloadSack, fillTrough, tendFlock,
      currentDay, isVillageOpen, daysToVillage, buildBloodNode, buyMaidenBlood, killMerchant, buyCow, feedCows, drinkBlood,
      nodeHp, nodeReady, hitNode, stationStats, efficiency, buildCost, buildBlock, canPay, build, refineCost, refine, repairCost, repair,
      boost, perkBlock, buyPerk, price, sellable, sell, sellAll, total, reserved, orderSlots, acceptOrder, orderReady, deliverOrder, dropOrder,
      startEvent, foeKilled, foeHp, goals, advanceStage, giveMantle, upgradeInfo, upgrade
    };
  }

  root.Economy = { create, newState, hydrate, migrateV1, STATE_VERSION };
})(typeof window !== "undefined" ? window : globalThis);
