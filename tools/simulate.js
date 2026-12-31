// Simulador de ritmo: node tools/simulate.js [semillas]
// Juega la partida completa con reglas reales y tiempos humanos estimados.
global.window = global;
const path = require("path");
require(path.join(__dirname, "../js/config.js"));
require(path.join(__dirname, "../js/economy.js"));
const CFG = global.GAME_CONFIG;

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// idle: fracción de tiempo extra (mirar menús, pasear, dudar). aim: % de golpes que aciertan
const PROFILES = {
  experto:   { idle: 0.08, aim: 0.95, order: 0.95, events: 0.95 },
  normal:    { idle: 0.30, aim: 0.80, order: 0.80, events: 0.80 },
  tranquilo: { idle: 0.60, aim: 0.70, order: 0.60, events: 0.65 }
};

function xpAll(s) { let t = s.vampXp; for (let i = 1; i < s.vampLevel; i++) t += CFG.getVampireXpRequired(i); return t; }
function play(profile, seed, limitH = 80) {
  const rng = mulberry(seed), P = PROFILES[profile];
  const E = window.Economy.create(null, {}, rng), s = E.state;
  const slots = [];
  const spawn = () => { const t = E.rollBreed(), hp = E.sheepHp(t); return { typeCfg: t, hp, maxHp: hp, woolAwardedSoFar: 0, wait: 0 }; };
  for (let i = 0; i < 20; i++) slots.push(spawn());
  const spent = {};
  const pass = (sec, why) => {
    sec *= 1 + P.idle; spent[why] = (spent[why] || 0) + sec;
    for (let t = 0; t < sec; t += 0.5) {
      E.tick(0.5);
      for (let i = 0; i < slots.length; i++) if (slots[i].wait > 0 && (slots[i].wait -= 0.5) <= 0) slots[i] = spawn();
    }
  };
  const log = [], when = {};
  let lastStage = 1, lastShop = 0;
  const canGather = m => CFG.MATERIALS[m].claw > 0 && s.clawLevel >= CFG.MATERIALS[m].claw;

  function wantedStations() { return CFG.STATIONS.map(d => d.id).filter(id => s.stations[id].tier < 6 && !E.buildBlock(id, s.stations[id].tier + 1).length); }

  while (!s.won && s.stats.playTime < limitH * 3600) {
    // evento con enemigos
    if (s.event && s.event.foes) {
      const foes = s.event.foes;
      if (rng() < P.events) { pass(8, "eventos"); for (let i = 0; i < foes && s.event; i++) { pass(E.foeHp() / (E.dps() * P.aim) + 2.2, "eventos"); E.foeKilled(); } }
      else pass(s.event.left / (1 + P.idle) + 1, "eventos");
    }
    // esquilar: prefiere las razas que pide la etapa
    const need = CFG.STAGES[s.stage - 1].goals.filter(g => g[0] === "shearType").map(g => g[1]);
    const alive = slots.filter(x => x.wait <= 0);
    if (!alive.length) pass(5, "espera");
    else {
      alive.sort((a, b) => (need.includes(b.typeCfg.id) - need.includes(a.typeCfg.id)) || (b.typeCfg.woolValue * b.typeCfg.woolYield / b.maxHp - a.typeCfg.woolValue * a.typeCfg.woolYield / a.maxHp));
      const sh = alive[0], extra = { skittish: 2, blink: 4, charger: 2, float: 2 }[sh.typeCfg.behavior] || 0;
      pass(sh.maxHp / (E.dps() * P.aim) + 2.5 + extra, "esquilar");
      const chunk = sh.maxHp / 20;
      for (let i = 0; i < 25 && sh.hp > 0; i++) E.hitSheep(sh, Math.ceil(chunk), rng() < E.critChance());
      sh.wait = E.respawnSeconds();
      if (!E.has("pack_call")) pass(8, "cargar a los lobos");
      E.feedWolves(sh.typeCfg, E.has("pack_call"));
    }
    // vuelta por el taller y el mercado cada ~2,5 min
    if (s.stats.playTime - lastShop > 150) {
      lastShop = s.stats.playTime;
      pass(10, "viajes");
      E.unloadSack();
      if (s.hay < 0.35 && E.fillTrough().ok) pass(3, "mantenimiento");
      for (const d of CFG.STATIONS) if (s.stations[d.id].tier && s.stations[d.id].cond < 55 && E.repair(d.id)) pass(3, "mantenimiento");
      for (const o of s.orders.slice()) if (E.orderReady(o) && E.deliverOrder(o.id)) pass(3, "encargos");
      if (s.offers.length) pass(4, "encargos");
      for (const o of s.offers.slice()) if (rng() < P.order && s.stage > 1) {
        const c = s.store[o.product][o.breed];
        if (!c.n || c.q >= o.minQ - 1) E.acceptOrder(o.id);
      }
      if (s.stage === 8) E.giveMantle();
      // vender lo que ya no va a seguir la cadena
      const last = ["cloth", "dyed", "yarn", "roving", "raw"].find(p => p === "raw" || s.stations[CFG.STATIONS.find(d => d.to === p).id].tier);
      for (const b of CFG.BREED_ORDER) for (const p of CFG.PRODUCTS) {
        const d = CFG.STATIONS.find(x => x.from === p);
        const stuck = !d || !s.stations[d.id].tier || s.stations[d.id].tier < CFG.SHEEP_TYPES[b].tier;
        const glut = d && s.stations[d.id].tier && s.store[p][b].n > E.stationStats(d.id).rate * 400;
        const keepMantle = p === "cloth" && s.stage === 8 && s.mantle[b] < CFG.MANTLE[b] && s.store.cloth[b].q >= CFG.MANTLE_QUALITY;
        if ((stuck || glut || p === last) && !keepMantle) E.sell(p, b);
      }
      // comprar
      let bought = true, n = 0;
      while (bought && n < 12) {
        bought = false;
        const goals = CFG.STAGES[s.stage - 1].goals;
        const opts = [];
        const wantTool = Object.fromEntries(goals.filter(g => g[0] === "tool").map(g => [g[1], g[2]]));
        for (const id of wantedStations()) { const c = E.buildCost(id); opts.push({ c: c.gold * ((wantTool[id] || 0) > s.stations[id].tier ? 0.4 : 0.8), can: E.canPay(c), go: () => E.build(id) }); }
        for (const d of CFG.STATIONS) { const c = E.refineCost(d.id); if (c) opts.push({ c: c.gold * 1.6, can: E.canPay(c), go: () => E.refine(d.id) }); }
        const w = { claw: 0.4, lineage: 0.5, speed: 1, respawn: 1.4, red: 0.9, black: 0.9, pasture: 0.9, trough: 1.6, wolf: 1, wolfLevel: 1 };
        for (const id in w) {
          const i = E.upgradeInfo(id); if (i.max || i.need) continue;
          if (id === "lineage" && 1000 * E.lineageHp() * CFG.LINEAGE_HP / E.dps() > 45) continue;
          opts.push({ c: i.cost * w[id], can: i.can, go: () => E.upgrade(id) });
        }
        for (const p of CFG.PERKS) if (!E.has(p.id) && !E.perkBlock(p).length) opts.push({ c: p.gold * 0.7, can: E.canPay(p), go: () => E.buyPerk(p.id) });
        opts.sort((a, b) => a.c - b.c);
        const pick = opts.slice(0, 5).find(o => o.can);
        if (pick) { pick.go(); pass(4, "compras"); bought = true; n++; }
      }
      // materiales que faltan
      const lack = {};
      for (const id of wantedStations()) { const c = E.buildCost(id); if (s.gold > c.gold * 0.4) for (const m in c.mats) if (s.mats[m] < c.mats[m]) lack[m] = 1; }
      for (const p of CFG.PERKS) if (!E.has(p.id) && !E.perkBlock(p).length && s.gold > p.gold * 0.4) for (const m in p.mats) if (s.mats[m] < p.mats[m]) lack[m] = 1;
      for (const m in lack) if (canGather(m)) CFG.NODES.forEach((nd, i) => {
        if (nd.mat === m && E.nodeReady(i)) { pass(5 + E.nodeHp(i) / (E.dps() * P.aim), "materiales"); E.hitNode(i, 1e12); }
      });
    }
    E.goals().forEach((g, i) => { const k = s.stage + '.' + i; if (g.done && !when[k]) when[k] = [g.text, ((s.stats.playTime - (s.stageBase.time || 0)) / 3600).toFixed(1)]; });
    E.advanceStage();
    if (s.stage !== lastStage) {
      log.push(`E${lastStage}: ${(s.stats.stageTimes[lastStage - 1] / 3600).toFixed(2)}h  garra ${s.clawLevel} vamp ${s.vampLevel} linaje ${s.lineage} oro/total ${(s.stats.totalGoldEarned).toExponential(1)} máquinas ${CFG.STATIONS.map(d => s.stations[d.id].tier).join("")} blanca ${(1000*E.lineageHp()/E.dps()).toFixed(0)}s negra ${(8000*E.lineageHp()/E.dps()).toFixed(0)}s xp ${(xpAll(s)).toExponential(1)} paño ${s.stats.made.cloth.toExponential(1)}`);
      lastStage = s.stage;
    }
  }
  return { E, s, log, spent, when };
}

if (require.main === module) {
  const seeds = +process.argv[2] || 3;
  for (const p of Object.keys(PROFILES)) {
    const runs = [];
    for (let i = 1; i <= seeds; i++) runs.push(play(p, i * 77));
    const h = runs.map(r => r.s.won ? r.s.wonAt / 3600 : NaN);
    console.log(`\n== ${p}: ${h.map(x => x.toFixed(1)).join(" / ")} h`);
    const r = runs[0];
    if (p === "normal") {
      for (let e = 1; e <= 8; e++) console.log('   ', e, Object.keys(r.when).filter(k => k[0] == e).map(k => r.when[k].join(' ')).join(' | '));
      r.log.forEach(l => console.log("  " + l));
      if (r.s.won) console.log(`  E8: ${(r.s.stats.stageTimes[7] / 3600).toFixed(2)}h xp ${xpAll(r.s).toExponential(1)} oro ${r.s.stats.totalGoldEarned.toExponential(1)} máquinas ${CFG.STATIONS.map(d => r.s.stations[d.id].tier).join("")}`);
      else console.log("  atascado:", r.s.stage, JSON.stringify(r.E.goals().filter(g => !g.done)), "oro", Math.round(r.s.gold), JSON.stringify(r.s.mats));
      const t = Object.values(r.spent).reduce((a, b) => a + b, 0);
      console.log("  reparto:", Object.entries(r.spent).map(([k, v]) => `${k} ${(v / t * 100).toFixed(0)}%`).join(", "));
      console.log("  encargos", r.s.stats.orders, "perdidos", r.s.stats.ordersLost, "eventos", r.s.stats.events, "/", r.s.stats.eventsLost, "ovejas", r.s.stats.sheepSheared);
    }
  }
}
module.exports = { play };
