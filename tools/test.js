// Pruebas de reglas y guardado: node tools/test.js
const assert = require("assert");
global.window = global;
const mem = {};
global.localStorage = { getItem: k => k in mem ? mem[k] : null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
global.location = { reload() {} };
["config", "economy", "save"].forEach(f => require("../js/" + f + ".js"));
const { play } = require("./simulate.js");
const CFG = GAME_CONFIG, S = SaveSystem;
const test = (name, fn) => { fn(); console.log("ok  " + name); };

test("las garras conservan el daño original ×3", () => assert.deepStrictEqual(CFG.CLAWS.map(c => c.damage), [1, 3, 9, 27, 81, 243, 729, 2187]));
test("guardar y cargar devuelve el mismo estado, a mitad de partida", () => {
  const { s } = play("normal", 5, 9);
  s.world = { player: { x: 3, z: -8, yaw: 1, pitch: 0, carrying: "red" }, sheep: [{ t: "black", s: "alive", h: 0.4, w: 3, x: 1, z: -9 }] };
  assert(S.write(S.AUTO, s));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(S.loadLatest().state)), JSON.parse(JSON.stringify(s)));
});
console.warn = () => {}; // los avisos de lectura son esperados aquí
test("un guardado dañado se recupera del respaldo", () => {
  mem.sangre_y_lana_v2_auto_backup = mem.sangre_y_lana_v2_auto;
  mem.sangre_y_lana_v2_auto = mem.sangre_y_lana_v2_auto.replace(/gold/, "gxld");
  assert.strictEqual(S.loadLatest().from, "backup");
  mem.sangre_y_lana_v2_auto_backup = "{roto";
  assert.strictEqual(S.loadLatest().from, "damaged");
});
test("campos ausentes o corruptos toman su valor inicial", () => {
  const s = Economy.hydrate({ gold: null, vampLevel: 99, stations: { spin: { tier: 3 } }, stats: {} });
  assert.strictEqual(s.gold, 0); assert.strictEqual(s.vampLevel, 20);
  assert.strictEqual(s.stations.spin.tier, 3); assert.strictEqual(s.stations.spin.cond, 100); assert.strictEqual(s.stats.made.yarn, 0);
});
test("migra las partidas de la versión 1", () => {
  for (const k in mem) delete mem[k];
  mem.sangre_y_lana_save_v1 = JSON.stringify({ gold: 500, clawLevel: 4, vampLevel: 6, wolfCount: 5, wool: { white: 12, red: 3 }, machines: { spinning_wheel: 4, gothic_loom: 1 }, stats: { sheepSheared: 80 } });
  const r = S.loadLatest();
  assert.strictEqual(r.from, "v1"); assert.strictEqual(r.state.clawLevel, 4); assert.strictEqual(r.state.sack.white.n, 12);
  assert.strictEqual(r.state.stations.spin.tier, 2);
  assert.strictEqual(Economy.create(r.state).goals()[0].now, 0);
});
test("lo apartado para un encargo no se vende ni se procesa", () => {
  const E = Economy.create(), s = E.state;
  s.stations.card.tier = s.stations.spin.tier = 1;
  s.store.roving.white = { n: 50, q: 60 };
  s.orders.push({ id: 1, product: "roving", breed: "white", amount: 50, minQ: 50, left: 999, gold: 100, mats: {}, rep: 2 });
  for (let i = 0; i < 200; i++) E.tick(0.5);
  assert.strictEqual(E.sellAll("roving"), 0);
  assert(E.deliverOrder(1)); assert.strictEqual(s.stats.orders, 1);
});
test("el desgaste frena la máquina y repararla la recupera", () => {
  const E = Economy.create(), s = E.state;
  s.stations.card.tier = 1; s.store.raw.white = { n: 1e6, q: 50 }; s.gold = 1e4;
  for (let i = 0; i < 3000; i++) E.tick(1);
  assert(s.stations.card.cond < 5); assert(E.efficiency(s.stations.card.cond) < 0.45);
  assert(E.repair("card")); assert.strictEqual(s.stations.card.cond, 100);
});
test("la partida normal dura cerca de 24 h", () => {
  const h = [1, 2, 3].map(i => { const r = play("normal", i * 31); assert(r.s.won); return r.s.wonAt / 3600; });
  console.log("    " + h.map(x => x.toFixed(1)).join(", ") + " h");
  h.forEach(x => assert(x > 21 && x < 28));
});
