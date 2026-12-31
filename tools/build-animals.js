// ============================================================
// Esculpe la oveja y el lobo con campos de distancia (anatomía por músculos),
// calcula su esqueleto y escribe assets/animales.js
//   npm i meshoptimizer   y luego   node tools/build-animals.js
// ============================================================
const fs = require("fs"), path = require("path");
const { pathToFileURL } = require("url");
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: a => Math.hypot(a[0], a[1], a[2]) };
const norm = a => { const l = V.len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- primitivas ----------
const ell = (c, r, k = 0.04, dir, up) => { // elipsoide; dir/up orientan sus ejes z/y
  let B = null; if (dir) { const z = norm(dir), x = norm(cross(up || [0, 1, 0], z)), y = cross(z, x); B = [x, y, z]; }
  return { k, box: Math.max(...r), c, d(p) { let q = V.sub(p, c); if (B) q = [V.dot(q, B[0]), V.dot(q, B[1]), V.dot(q, B[2])]; const a = Math.hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2]), b = Math.hypot(q[0] / r[0] ** 2, q[1] / r[1] ** 2, q[2] / r[2] ** 2); return b < 1e-9 ? -Math.min(...r) : a * (a - 1) / b; } };
};
const cap = (a, b, ra, rb, k = 0.04) => { const ab = V.sub(b, a), L = V.dot(ab, ab); return { k, d(p) { const t = clamp(V.dot(V.sub(p, a), ab) / L, 0, 1); return Math.hypot(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t, p[2] - a[2] - ab[2] * t) - ra - (rb - ra) * t; } }; };
const cut = o => (o.cut = true, o);
const both = f => [f(-1), f(1)];
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
const smax = (a, b, k) => -smin(-a, -b, k);
const solid = prims => p => { let d = 1e3; for (const s of prims) d = s.cut ? smax(d, -s.d(p), s.k) : smin(d, s.d(p), s.k); return d; };

// ---------- ruido celular: mechones de lana ----------
const h3 = (x, y, z, s) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ Math.imul(s, 1103515245); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function worley(p, f) {
  const x = p[0] * f, y = p[1] * f, z = p[2] * f, X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let m = 9;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const a = X + i, b = Y + j, c = Z + k; m = Math.min(m, Math.hypot(a + h3(a, b, c, 1) - x, b + h3(a, b, c, 2) - y, c + h3(a, b, c, 3) - z)); }
  return m;
}

// ---------- superficie: surface nets + proyección al campo ----------
function mesh(f, lo, hi, s) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / s) + 1), [nx, ny, nz] = n, g = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[id(i, j, k)] = f([lo[0] + i * s, lo[1] + j * s, lo[2] + k * s]);
  const vi = new Int32Array(g.length).fill(-1), P = [], I = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0;
    for (let e = 0; e < 12; e++) {
      const ax = e >> 2, u = e & 1, v = e >> 1 & 1, a = ax === 0 ? [0, u, v] : ax === 1 ? [u, 0, v] : [u, v, 0], b = a.slice(); b[ax] = 1;
      const A = g[id(i + a[0], j + a[1], k + a[2])], B = g[id(i + b[0], j + b[1], k + b[2])];
      if (A < 0 !== B < 0) { const t = A / (A - B); x += a[0] + (b[0] - a[0]) * t; y += a[1] + (b[1] - a[1]) * t; z += a[2] + (b[2] - a[2]) * t; c++; }
    }
    if (c) { vi[id(i, j, k)] = P.length; P.push([lo[0] + (i + x / c) * s, lo[1] + (j + y / c) * s, lo[2] + (k + z / c) * s]); }
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const A = g[id(i, j, k)] < 0;
    const q = (B, a, b, c, d) => { if (A === B) return; if (A) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
    q(g[id(i + 1, j, k)] < 0, vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)]);
    q(g[id(i, j + 1, k)] < 0, vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)]);
    q(g[id(i, j, k + 1)] < 0, vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)]);
  }
  const e = s * 0.4, N = P.map(p => norm([0, 1, 2].map(a => { const u = p.slice(), v = p.slice(); u[a] += e; v[a] -= e; return f(u) - f(v); })));
  P.forEach((p, i) => { const d = clamp(f(p), -s, s); for (let a = 0; a < 3; a++) p[a] -= N[i][a] * d * 0.8; });
  return { P, N, I };
}

// ---------- pesos del esqueleto ----------
function skin(P, bones, soft) {
  return P.map(p => {
    const w = bones.map((b, i) => [i, b.seg ? Math.exp(-Math.max(0, cap(b.seg[0], b.seg[1], b.r, b.r).d(p)) / soft) * (b.w || 1) * (b.when && !b.when(p) ? 0 : 1) : 0]).sort((a, b) => b[1] - a[1]).slice(0, 4);
    while (w.length < 4) w.push([0, 0]); const t = w.reduce((a, x) => a + x[1], 0) || 1; return w.map(x => [x[0], x[1] / t]);
  });
}

// ============================================================
// OVEJA (mira a +z, unidades en metros)
// ============================================================
const LEG = { // articulaciones: cadera/hombro, codo/rodilla, carpo/corvejón, menudillo, pezuña
  sheepF: [[.13, .74, .30], [.128, .56, .25], [.122, .33, .305], [.12, .105, .30], [.12, .03, .335]],
  sheepH: [[.125, .74, -.34], [.14, .55, -.25], [.122, .345, -.455], [.12, .11, -.40], [.12, .03, -.365]],
  wolfF: [[.105, .66, .27], [.10, .50, .20], [.092, .27, .245], [.09, .085, .235], [.09, .03, .285]],
  wolfH: [[.10, .66, -.36], [.11, .48, -.24], [.092, .27, -.475], [.09, .085, -.43], [.09, .03, -.375]]
};
const mir = (s, p) => [p[0] * s, p[1], p[2]];
function legPrims(L, r, foot, k = 0.035) {
  return both(s => { const j = L.map(p => mir(s, p)); return [cap(j[0], j[1], r[0], r[1], .06), cap(j[1], j[2], r[1], r[2], k), ell(j[2], [r[3], r[3] * 1.25, r[3] * 1.1], .02), cap(j[2], j[3], r[2], r[4], .02), ell(j[3], [r[5], r[5], r[5] * 1.1], .018), cap(j[3], j[4], r[4], r[4], .015), ...foot(s, j[4])]; }).flat();
}
function sheep() {
  const hoof = (s, c) => [ell([c[0] - .013, .03, c[2] + .005], [.017, .032, .037], .006), ell([c[0] + .013, .03, c[2] + .005], [.017, .032, .037], .006)];
  const torso = o => [ell([0, .78, .14], [.20 + o, .235 + o, .36 + o], .08), ell([0, .73, -.14], [.215 + o, .235 + o, .33 + o], .08), ell([0, .80, -.36], [.185 + o, .21 + o, .24 + o], .08), ell([0, .81, .32], [.165 + o, .22 + o, .19 + o], .08)];
  const body = solid([...torso(0), cap([0, .86, .38], [0, 1.08, .66], .135, .092, .07), cap([0, .84, -.55], [0, .60, -.66], .035, .022, .03),
    ...legPrims(LEG.sheepF, [.075, .043, .026, .031, .021, .026], hoof), ...legPrims(LEG.sheepH, [.115, .055, .025, .032, .021, .026], hoof)]);
  const head = solid([ell([0, 1.16, .745], [.078, .082, .10], .04), cap([0, 1.135, .80], [0, 1.03, .95], .062, .043, .04), cap([0, 1.185, .79], [0, 1.068, .948], .036, .025, .03), ell([0, 1.035, .962], [.040, .033, .028], .02),
    cap([0, 1.085, .755], [0, .995, .92], .048, .028, .03), ...both(s => ell([s * .043, 1.105, .775], [.038, .058, .058], .03)), ...both(s => ell([s * .064, 1.192, .795], [.026, .016, .036], .018)), ...both(s => ell([s * .066, 1.148, .822], [.017, .010, .026], .012)),
    cap([0, 1.12, .70], [0, .90, .46], .085, .12, .05),
    ...both(s => ell([s * .155, 1.165, .69], [.036, .0135, .088], .02, [s, -.22, -.16], [0, .45, 1])), ...both(s => cut(ell([s * .165, 1.172, .703], [.021, .010, .062], .008, [s, -.22, -.16], [0, .45, 1]))),
    ...both(s => cut(ell([s * .088, 1.170, .818], [.019, .016, .022], .010))), ...both(s => cut(ell([s * .021, 1.045, .989], [.0065, .013, .012], .006, [0, .4, 1]))),
    ...both(s => cut(cap([s * .044, 1.022, .905], [s * .012, 1.003, .975], .0045, .0045, .006))), cut(cap([0, 1.03, .993], [0, 1.005, .982], .003, .003, .005))]);
  const legW = both(s => [cap(mir(s, [.12, .72, .30]), mir(s, [.125, .47, .265]), .115, .058, .07), cap(mir(s, [.115, .72, -.35]), mir(s, [.128, .47, -.33]), .15, .072, .07)]).flat();
  const coat = solid([...torso(.055), cap([0, .87, .36], [0, 1.10, .635], .20, .135, .09), ell([0, 1.215, .70], [.078, .05, .075], .05), cap([0, .85, -.56], [0, .60, -.68], .062, .045, .05), ...legW,
    cut(ell([0, 1.06, .93], [.17, .20, .20], .03))]);
  const wool = p => { const d = coat(p); if (Math.abs(d) > .09) return d; const q = [p[0] + .02 * Math.sin(p[1] * 23), p[1] + .02 * Math.sin(p[2] * 21), p[2] + .02 * Math.sin(p[0] * 25)], a = worley(q, 10.5), b = worley(q, 25); return d - .036 * (1 - 1.55 * a * a) - .012 * (1 - 1.6 * b * b); };
  const legB = (n, L, s) => ({ name: n, at: mir(s, L[0]), seg: [mir(s, [L[0][0], L[0][1] - .1, L[0][2]]), mir(s, L[1])], r: .05, w: .8, when: p => p[0] * s > -.01 });
  const lowB = (n, L, s, par) => ({ name: n, par, at: mir(s, L[2]), seg: [mir(s, L[2]), mir(s, L[4])], r: .035, w: 3, when: p => p[0] * s > 0 });
  const bones = [{ name: "body", at: [0, .8, 0], seg: [[0, .82, -.45], [0, .82, .32]], r: .17, w: 1 }, { name: "neck", at: [0, .92, .46], seg: [[0, .96, .50], [0, 1.08, .64]], r: .09 }, { name: "head", par: 1, at: [0, 1.13, .69], seg: [[0, 1.17, .72], [0, 1.04, .95]], r: .08, w: 3 },
    legB("fl", LEG.sheepF, -1), legB("fr", LEG.sheepF, 1), legB("hl", LEG.sheepH, -1), legB("hr", LEG.sheepH, 1), lowB("fl2", LEG.sheepF, -1, 3), lowB("fr2", LEG.sheepF, 1, 4), lowB("hl2", LEG.sheepH, -1, 5), lowB("hr2", LEG.sheepH, 1, 6),
    { name: "tail", at: [0, .84, -.56], seg: [[0, .78, -.62], [0, .6, -.68]], r: .03, w: 2 }];
  // máscara: r = color de cara/patas, g = pezuña/nariz/interior, b = rosa del interior de la oreja, a = largo de pelo corto
  const mask = p => { const face = p[1] > .9 && p[2] > .66 ? 1 : clamp((.52 - p[1]) / .12, 0, 1); const hf = p[1] < .058 ? 1 : 0, nose = Math.max(0, 1 - Math.hypot(p[0] * .8, p[1] - 1.035, p[2] - .985) / .042); const ear = Math.abs(p[0]) > .105 && p[2] > .69 && p[1] > 1.1 ? 1 : 0; return [face, Math.max(hf, nose), ear, hf ? 0 : 1 - nose]; };
  return { name: "oveja", bones, soft: .035, eyes: [.0735, 1.170, .811, .0205], parts: [
    { n: "piel", f: body, lo: [-.36, -.02, -.80], hi: [.36, 1.2, .74], s: .0125, tris: 5200, mask }, { n: "cabeza", f: head, lo: [-.29, .82, .40], hi: [.29, 1.30, 1.04], s: .0062, tris: 5200, mask },
    { n: "vellon", f: wool, lo: [-.46, .36, -.86], hi: [.46, 1.36, .90], s: .0135, tris: 9000, mask: p => [clamp(coat(p) / .045 + .25, 0, 1), 0, 0, 1] }] };
}

// ============================================================
// LOBO
// ============================================================
function wolf() {
  const paw = (s, c) => [ell([c[0], .03, c[2] + .012], [.036, .028, .048], .015), ...[-.022, -.008, .008, .022].map(x => ell([c[0] + x, .024, c[2] + .048 - Math.abs(x) * .5], [.0095, .018, .020], .006)), ...[-.022, -.008, .008, .022].map(x => cap([c[0] + x, .022, c[2] + .062 - Math.abs(x) * .5], [c[0] + x, .008, c[2] + .080 - Math.abs(x) * .5], .0045, .0015, .003))];
  const body = solid([ell([0, .63, .20], [.135, .20, .27], .08), ell([0, .655, -.10], [.118, .135, .30], .08), ell([0, .665, -.36], [.125, .15, .18], .07), ell([0, .73, .30], [.12, .13, .15], .06), cap([0, .74, .34], [0, .92, .60], .135, .105, .08), ell([0, .70, .42], [.10, .14, .10], .06),
    cap([0, .70, -.50], [0, .50, -.70], .040, .060, .04), cap([0, .50, -.70], [0, .27, -.80], .060, .018, .04),
    ...legPrims(LEG.wolfF, [.075, .042, .027, .031, .024, .028], paw), ...legPrims(LEG.wolfH, [.10, .055, .025, .031, .023, .027], paw)]);
  const head = solid([ell([0, .975, .685], [.088, .080, .105], .04), cap([0, .955, .755], [0, .915, .945], .054, .034, .035), cap([0, .992, .755], [0, .938, .95], .026, .018, .025), cap([0, .925, .73], [0, .885, .915], .045, .021, .025), ell([0, .934, .968], [.021, .016, .015], .008),
    ...both(s => ell([s * .062, .94, .675], [.042, .066, .066], .04)), ...both(s => ell([s * .05, 1.012, .745], [.026, .013, .032], .018)), cap([0, .95, .66], [0, .80, .45], .10, .125, .06),
    ...both(s => ({ k: .02, d: p => { // oreja: lámina triangular
      const y = (p[1] - 1.02) / .125, x = p[0] * s - .062 - y * .018, z = p[2] - .655 + y * .012; const w = .040 * (1 - clamp(y, 0, 1)) + .004; return Math.max(Math.hypot(Math.max(Math.abs(x) - w, 0), Math.max(Math.abs(z) - .007, 0)) - .007, p[1] - 1.147, .97 - p[1]); } })),
    ...both(s => cut(ell([s * .064, 1.068, .674], [.022, .046, .012], .008))), ...both(s => cut(ell([s * .064, .985, .772], [.016, .011, .017], .008))), ...both(s => cut(ell([s * .011, .932, .983], [.0045, .005, .008], .004))),
    ...both(s => cut(cap([s * .050, .912, .81], [s * .014, .902, .955], .0045, .004, .006)))]);
  const L = LEG, legB = (n, J, s) => ({ name: n, at: mir(s, J[0]), seg: [mir(s, [J[0][0], J[0][1] - .08, J[0][2]]), mir(s, J[1])], r: .045, w: .8, when: p => p[0] * s > -.01 }), lowB = (n, J, s, par) => ({ name: n, par, at: mir(s, J[2]), seg: [mir(s, J[2]), mir(s, J[4])], r: .03, w: 3, when: p => p[0] * s > 0 });
  const bones = [{ name: "body", at: [0, .66, 0], seg: [[0, .67, -.4], [0, .68, .3]], r: .12 }, { name: "neck", at: [0, .76, .38], seg: [[0, .82, .47], [0, .92, .60]], r: .09 }, { name: "head", par: 1, at: [0, .94, .64], seg: [[0, .97, .68], [0, .92, .95]], r: .075, w: 3 },
    legB("fl", L.wolfF, -1), legB("fr", L.wolfF, 1), legB("hl", L.wolfH, -1), legB("hr", L.wolfH, 1), lowB("fl2", L.wolfF, -1, 3), lowB("fr2", L.wolfF, 1, 4), lowB("hl2", L.wolfH, -1, 5), lowB("hr2", L.wolfH, 1, 6),
    { name: "tail", at: [0, .70, -.50], seg: [[0, .62, -.58], [0, .27, -.80]], r: .05, w: 2, when: p => p[2] < -.48 }];
  // r = lomo oscuro, g = nariz/uñas, b = interior de la oreja, a = largo del pelo
  const mask = p => {
    const nose = Math.max(0, 1 - Math.hypot(p[0], p[1] - .934, p[2] - .972) / .026), claw = p[1] < .02 && Math.abs(p[2] - .36) < .03 ? 1 : 0;
    const muzzle = clamp((p[2] - .72) / .12, 0, 1), low = clamp((.42 - p[1]) / .2, 0, 1), tail = p[2] < -.52 && p[1] < .68 && Math.abs(p[0]) < .08 ? 1 : 0, ruff = clamp(1 - Math.hypot(p[0], p[1] - .82, p[2] - .5) / .3, 0, 1);
    const ear = p[1] > 1.03 ? 1 : 0; let len = .45 + ruff * .6; len *= 1 - muzzle * .92; if (!tail) len *= 1 - low * .8; else len = 1; if (ear) len = .17;
    const back = tail ? .55 : clamp((p[1] - .60) / .16, 0, 1) * (1 - muzzle * .55); return [back, Math.max(nose > .15 ? 1 : 0, claw), ear && p[2] > .655 ? 1 : 0, nose > .1 ? 0 : clamp(len, 0, 1)];
  };
  return { name: "lobo", bones, soft: .03, eyes: [.053, .985, .762, .0165], parts: [{ n: "piel", f: body, lo: [-.27, -.02, -.92], hi: [.27, 1.05, .74], s: .0115, tris: 5200, mask }, { n: "cabeza", f: head, lo: [-.18, .66, .30], hi: [.18, 1.18, 1.02], s: .0056, tris: 4600, mask }] };
}

(async () => {
  const find = ["../node_modules", process.env.NPM_DIR || ""].map(d => path.resolve(__dirname, d, "meshoptimizer/index.js")).find(f => fs.existsSync(f));
  if (!find) throw new Error("Falta meshoptimizer: npm i meshoptimizer");
  const { MeshoptSimplifier: S } = await import(pathToFileURL(find)); await S.ready;
  let out = "";
  for (const def of [sheep(), wolf()]) {
    const bufs = []; let off = 0;
    const push = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = off; bufs.push(b); off += b.length; const pad = (4 - off % 4) % 4; if (pad) { bufs.push(Buffer.alloc(pad)); off += pad; } return [o, b.length]; };
    const meta = { bones: def.bones.map((b, i) => ({ n: b.name, par: i === 0 ? -1 : b.par || 0, at: b.at })), eyes: def.eyes, parts: {} };
    for (const part of def.parts) {
      const m = mesh(part.f, part.lo, part.hi, part.s), n = m.P.length, pos = new Float32Array(m.P.flat()), att = new Float32Array(m.N.flat());
      const [ix] = S.simplifyWithAttributes(new Uint32Array(m.I), pos, 3, att, 3, [.35, .35, .35], null, part.tris * 3, .05, []);
      const [rm, u] = S.compactMesh(ix), sk = skin(m.P, def.bones, def.soft);
      const P = new Uint16Array(u * 3), N = new Int8Array(u * 4), C = new Uint8Array(u * 4), J = new Uint8Array(u * 4), W = new Uint8Array(u * 4), bb = [...part.lo, ...part.hi];
      for (let i = 0; i < n; i++) { const j = rm[i]; if (j === 0xffffffff) continue; const p = m.P[i], c = part.mask(p); let left = 255;
        for (let a = 0; a < 3; a++) { P[j * 3 + a] = Math.round(clamp((p[a] - bb[a]) / (bb[3 + a] - bb[a]), 0, 1) * 65535); N[j * 4 + a] = Math.round(m.N[i][a] * 127); }
        for (let a = 0; a < 4; a++) { C[j * 4 + a] = Math.round(clamp(c[a], 0, 1) * 255); J[j * 4 + a] = sk[i][a][0]; W[j * 4 + a] = Math.min(left, Math.round(sk[i][a][1] * 255)); left -= W[j * 4 + a]; } W[j * 4] += left; }
      meta.parts[part.n] = { v: u, bb, p: push(P), nr: push(N), c: push(C), j: push(J), sw: push(W), i: push(new Uint16Array(ix)), w: 2 };
      console.log(def.name, part.n, m.I.length / 3, "->", ix.length / 3, "tri,", u, "vért.");
    }
    out += `PACK("${def.name}",${JSON.stringify(meta)},"${Buffer.concat(bufs).toString("base64")}");\n`;
  }
  fs.mkdirSync(path.join(__dirname, "../assets"), { recursive: true });
  fs.writeFileSync(path.join(__dirname, "../assets/animales.js"), out); console.log((out.length / 1e6).toFixed(2) + " MB");
})();
