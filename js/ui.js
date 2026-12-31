// ============================================================
// SANGRE Y LANA — Interfaz: HUD y Libro del taller
// ============================================================
window.GameUI = (function () {
  const CFG = window.GAME_CONFIG;
  const $ = id => document.getElementById(id);

  const ICONS = {
    card: '<rect x="3" y="8" width="18" height="6" rx="1"/><path d="M6 8V4M10 8V4M14 8V4M18 8V4M12 14v7"/>',
    spin: '<circle cx="12" cy="10" r="7"/><circle cx="12" cy="10" r="1.6"/><path d="M12 3v14M5 10h14M7 5l10 10M17 5 7 15M8 21l4-5 4 5"/>',
    dye: '<path d="M4 10h16l-2 10H6zM3 10h18M9 6c0-2 3-2 3-4M14 7c0-2 2-2 2-3"/>',
    loom: '<path d="M4 3v18M20 3v18M4 5h16M4 19h16M8 5v14M12 5v14M16 5v14M4 13h16"/>',
    tailor: '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8 16 17 3M16 16 7 3"/>',
    forge: '<path d="M3 9h12c0 3 2 4 6 4v2h-7l2 6H7l2-6c-4 0-6-3-6-6zM11 9V4h6"/>',
    orders: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
    flock: '<path d="M7 9a4 4 0 0 1 8-1 4 4 0 0 1 3 7H7a3 3 0 0 1 0-6zM8 15v5M15 15v5M18 9l3 1-2 3"/>',
    wolf: '<path d="M4 3l4 4h8l4-4v9l-5 5-3 4-3-4-5-5zM9 12h.01M15 12h.01"/>',
    claw: '<path d="M5 3c4 5 4 11 1 18M11 3c4 5 4 11 1 18M17 3c4 5 4 11 1 18"/>',
    bat: '<path d="M12 8l2-3v4c3-3 6-3 8-1-3 1-3 4-4 6-2-1-4 0-6 4-2-4-4-5-6-4-1-2-1-5-4-6 2-2 5-2 8 1V5z"/>',
    chronicle: '<path d="M4 4h7c1 0 1 1 1 2v14c0-1-1-2-2-2H4zM20 4h-7c-1 0-1 1-1 2v14c0-1 1-2 2-2h6z"/>',
    save: '<path d="M4 4h13l3 3v13H4zM8 4v5h7V4M8 20v-6h8v6"/>',
    store: '<path d="M3 9l9-6 9 6v12H3zM8 21v-7h8v7"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9.5 9.5c0-1.2 1.1-2 2.5-2s2.5.8 2.5 2-1.1 2-2.5 2-2.5.8-2.5 2 1.1 2 2.5 2 2.5-.8 2.5-2"/>',
    hay: '<path d="M4 17h16l-2-8H6zM7 9l2-4M12 9V4M17 9l-2-4"/>',
    market: '<path d="M4 9l1-5h14l1 5M4 9h16v2a3 3 0 0 1-4 0 3 3 0 0 1-4 0 3 3 0 0 1-4 0 3 3 0 0 1-4 0V9zM6 12v8h12v-8"/>',
    valley: '<path d="M3 19h18M4 19l5-9 4 6 3-4 4 7M12 4v2M7 6l1 1M17 6l-1 1"/>',
    heart: '<path d="M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z"/>',
    village: '<path d="M3 20h18M5 20v-8l4-4 4 4v8M13 20v-6l4-3 3 3v6M8 20v-4h2v4"/>',
    drop: '<path d="M12 3c-4 6-6 9-6 12a6 6 0 0 0 12 0c0-3-2-6-6-12z"/>'
  };
  const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
  const THREAD = { card: "#d6b17f", spin: "#efe6d2", dye: "#e0566a", loom: "#c98aa0", tailor: "#b58ad6", forge: "#a9b2c9" };

  function fmt(n) {
    n = Math.floor(n + 1e-6);
    if (n >= 1e6) return (n / 1e6).toLocaleString("es-ES", { maximumFractionDigits: n >= 1e8 ? 0 : 2 }) + " M";
    if (n >= 1e4) return (n / 1e3).toLocaleString("es-ES", { maximumFractionDigits: 1 }) + " k";
    return n.toLocaleString("es-ES");
  }
  const dec = (n, d = 1) => n.toLocaleString("es-ES", { maximumFractionDigits: d });
  function clock(sec) { const s = Math.max(0, Math.ceil(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }
  function hours(sec) { const m = Math.floor(sec / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // 6 pestañas maestras estilo Stardew Valley (sin duplicidades)
  const TABS = [
    ["valley", "Valle", "valley"],
    ["tree", "Árbol", "spin"],
    ["trade", "Comercio", "store"],
    ["village", "Pueblo", "village"],
    ["dragan", "Drăgan", "claw"],
    ["chronicle", "Crónica", "chronicle"]
  ];
  const TAB_ALIAS = { store: "trade", orders: "trade", flock: "valley", wolves: "valley", claws: "dragan", vampire: "dragan", save: "chronicle" };

  function create(eco, actions) {
    const s = eco.state, body = $("book-body");
    let tab = "valley", sel = { st: "spin", tier: 1 }, open = false, pointerDown = false, hold = null, saveNote = null;
    const breed = b => CFG.SHEEP_TYPES[b];
    const dot = c => `<i class="dot" style="--c:${c}"></i>`;
    // Estrellas de calidad estilo Stardew Valley (Normal / Bronce / Plata / Oro / Carmesí)
    function qStar(q) {
      if (q >= 95) return `<i class="q-star crimson" title="Calidad Carmesí (${Math.round(q)})">★</i>`;
      if (q >= 85) return `<i class="q-star gold" title="Calidad Oro (${Math.round(q)})">★</i>`;
      if (q >= 70) return `<i class="q-star silver" title="Calidad Plata (${Math.round(q)})">★</i>`;
      if (q >= 55) return `<i class="q-star bronze" title="Calidad Bronce (${Math.round(q)})">★</i>`;
      return "";
    }
    function hearts(pct) {
      const filled = Math.round(pct / 20);
      return `<span class="hearts" title="Bienestar ${Math.round(pct)}%">${[0, 1, 2, 3, 4].map(i => `<i class="${i < filled ? "on" : ""}">♥</i>`).join("")}</span>`;
    }
    function totalStoreGold() {
      let g = 0;
      for (const p of CFG.PRODUCTS) for (const b of CFG.BREED_ORDER) { const n = eco.sellable(p, b); if (n >= 1) g += n * eco.price(p, b); }
      return g;
    }

    // -------------------- piezas comunes --------------------
    function costHtml(c) {
      let h = `<span class="${s.gold >= c.gold ? "" : "no"}">${fmt(c.gold)} oro</span>`;
      for (const m in c.mats || {}) h += `<span class="${s.mats[m] >= c.mats[m] ? "" : "no"}">${dot(CFG.MATERIALS[m].css)}${CFG.MATERIALS[m].name} ${Math.floor(s.mats[m])}/${c.mats[m]}</span>`;
      const lack = Object.keys(c.mats || {}).filter(m => s.mats[m] < c.mats[m]).map(m => `<li>${CFG.MATERIALS[m].name}: ${CFG.MATERIALS[m].where.toLowerCase()}${CFG.MATERIALS[m].claw > s.clawLevel ? ` (garra ${CFG.MATERIALS[m].claw})` : ''}</li>`).join("");
      return `<div class="cost">${h}</div>${lack ? `<ul class="why">${lack}</ul>` : ""}`;
    }
    const holdBtn = (act, id, label, can, cls = "primary") => `<button class="btn ${cls} hold" data-hold="${act}" data-id="${id}" data-key="${act}-${id}" ${can ? "" : "disabled"}><span>${label}</span></button>`;
    const btn = (act, id, label, can = true, cls = "") => `<button class="btn ${cls}" data-act="${act}" data-id="${id}" data-key="${act}-${id}" ${can ? "" : "disabled"}>${label}</button>`;
    function upgradeCard(id, title, level, text) {
      const i = eco.upgradeInfo(id);
      return `<div class="card"><h3>${title}<small>${level}</small></h3><p>${text}</p>${i.max ? `<button class="btn" disabled>Al máximo</button>`
        : i.need ? `<button class="btn" disabled>Se desbloquea en la ${i.need.toLowerCase()}</button>` : btn("upgrade", id, `Mejorar · ${fmt(i.cost)} oro`, i.can, "primary")}</div>`;
    }

    // -------------------- árbol --------------------
    function statRows(id, tier, lvl, nTier, nLvl) {
      const a = tier ? eco.stationStats(id, tier, lvl) : null, b = nTier ? eco.stationStats(id, nTier, nLvl) : null;
      const rows = id === "tailor" ? [["Encargos a la vez", x => x.slots], ["Paga", x => "×" + dec(x.pay, 2)], ["Plazo", x => "×" + dec(x.time, 2)]]
        : id === "forge" ? [["Desgaste del taller", x => dec(x.wear * 100, 0) + " %"], ["Coste de reparar", x => dec(x.repair * 100, 0) + " %"], ["Permite herramientas", x => "nivel " + x.unlocks]]
        : [["Ritmo", x => dec(x.rate * 60, 0) + "/min"], ["Desperdicio", x => dec(x.waste * 100, 1) + " %"], ["Calidad", x => "+" + x.gain + " (máx. " + x.cap + ")"], ["Aguante", x => hours(x.life / (s.stations.forge.tier ? eco.stationStats("forge").wear : 1))]];
      return rows.map(([n, f]) => {
        const A = a && f(a), B = b && f(b);
        return `<div class="stat"><span>${n}</span><span>${A || ""}${B && B !== A ? (A ? " → " : "") + `<em>${B}</em>` : ""}</span></div>`;
      }).join("");
    }
    function detail() {
      if (sel.blood) {
        const node = CFG.BLOOD_TREE[sel.blood - 1], bt = s.blood.tier;
        const built = bt >= node.tier, next = bt === node.tier - 1;
        return `<div><p>Alquimia de Sangre · Nv.${node.tier}</p><h3>${node.name}</h3></div>
          <p style="color:var(--bone)">${node.desc}</p>
          ${node.tier === 1 && !built ? `<span class="mini-tag">★ Prioridad Semana 1 (antes del Día 7)</span>` : ""}
          ${built ? `<p style="color:var(--moss)">Desbloqueado.</p>` : costHtml(node) + (next ? btn("buildBlood", "x", `Forjar ${node.name}`, eco.canPay(node), "primary") : `<button class="btn" disabled>Desbloquea antes el nivel ${node.tier - 1}</button>`)}`;
      }
      if (sel.perk) {
        const p = CFG.PERKS.find(x => x.id === sel.perk), block = eco.perkBlock(p), got = eco.has(p.id);
        return `<div><p>Talento de ${eco.station[p.station].name.toLowerCase()}</p><h3>${p.name}</h3></div><p style="color:var(--bone)">${p.desc}</p>
          ${got ? `<p style="color:var(--moss)">Aprendido.</p>` : costHtml(p) + (block.length ? `<ul class="why">${block.map(b => `<li>${b}</li>`).join("")}</ul>` : "") + btn("perk", p.id, "Aprender talento", !block.length && eco.canPay(p), "primary")}`;
      }
      const def = eco.station[sel.st], st = s.stations[sel.st], t = sel.tier, [name] = def.tiers[t - 1];
      const fibers = def.from ? CFG.BREED_ORDER.filter(b => breed(b).tier === t).map(b => breed(b).short) : [];
      let h = `<div><p>${def.name} · Nv.${t}</p><h3>${name}</h3></div>`;
      if (fibers.length) h += `<div class="tag-row"><span class="mini-tag">Lana: ${fibers.join(", ")}</span></div>`;
      if (t < st.tier) return h + `<div>${statRows(sel.st, t, 1)}</div><p class="muted">Superada</p>`;
      if (t === st.tier) {
        const rc = eco.refineCost(sel.st), rep = eco.repairCost(sel.st);
        h += `<div>${statRows(sel.st, t, st.lvl, rc ? t : 0, st.lvl + 1)}</div>`;
        h += rc ? `<p class="muted">Refuerzo ${st.lvl}/${CFG.REFINE_MAX}</p>${costHtml(rc)}${btn("refine", sel.st, "Reforzar", eco.canPay(rc), "primary")}` : `<p class="muted">Refuerzo al máximo</p>`;
        if (def.from) {
          h += `<div><div class="row"><span>Estado</span><b>${Math.round(st.cond)}%</b></div><div class="bar ${st.cond > 60 ? "ok" : st.cond > 35 ? "brass" : ""}"><i style="width:${st.cond}%"></i></div></div>`;
          if (st.cond < 97) h += costHtml(rep) + btn("repair", sel.st, "Reparar", eco.canPay(rep));
          h += btn("toggle", sel.st, st.on ? "Pausar" : "Activar");
        }
        return h;
      }
      const c = { gold: Math.round(CFG.TIER_GOLD[t - 1] * def.costMult), mats: CFG.TIER_MATS[t - 1] }, block = eco.buildBlock(sel.st, t);
      return h + `<div>${statRows(sel.st, st.tier, st.lvl, t, 1)}</div>${costHtml(c)}${block.length ? `<ul class="why">${block.map(b => `<li>${b}</li>`).join("")}</ul>` : ""}${btn("build", sel.st, "Construir", !block.length && eco.canPay(c), "primary")}`;
    }
    function treeHtml() {
      const builtStations = CFG.STATIONS.filter(d => d.from && s.stations[d.id].tier > 0);
      const wornCount = builtStations.filter(d => s.stations[d.id].cond < 97).length;
      const anyOn = builtStations.some(d => s.stations[d.id].on);
      const bar = builtStations.length ? `<div class="mgmt-bar">
        ${btn("repairAll", "x", wornCount ? `Reparar todo (${wornCount})` : "Todo al 100%", wornCount > 0, wornCount ? "primary" : "")}
        ${btn("toggleAll", "x", anyOn ? "Pausar máquinas" : "Activar máquinas")}
      </div>` : "";
      const bloodCells = CFG.BLOOD_TREE.map(node => {
        const bt = s.blood.tier, built = bt >= node.tier, next = bt === node.tier - 1, can = next && eco.canPay(node);
        const selOn = sel.blood === node.tier;
        return `<div class="cell ${built ? "lit" : ""}"><button class="node ${built ? "built" : can ? "can" : next ? "next" : ""} ${selOn ? "sel" : ""}" data-blood="${node.tier}" data-key="b-${node.tier}" aria-label="${node.name}">${ico("drop")}${node.tier === 1 && !built ? `<span class="lvl">S1</span>` : ""}</button><div class="nm">${node.name}</div></div>`;
      }).join("");
      const bloodRow = `<div class="branch blood-branch" style="--thread:#e03c55"><div class="branch-name">Sangre${s.blood.tier === 0 ? `<div class="mini-tag" style="margin-top:5px">Semana 1</div>` : ""}</div>${bloodCells}</div>`;
      const rows = bloodRow + CFG.STATIONS.map(def => {
        const st = s.stations[def.id];
        const cells = def.tiers.map(([name], i) => {
          const t = i + 1, built = st.tier >= t, next = st.tier === t - 1 && !eco.buildBlock(def.id, t).length, can = next && eco.canPay(eco.buildCost(def.id));
          const perk = CFG.PERKS.find(p => p.station === def.id && p.tier === t);
          const pk = perk ? `<button class="perk ${eco.has(perk.id) ? "built" : !eco.perkBlock(perk).length && eco.canPay(perk) ? "can" : ""} ${sel.perk === perk.id ? "sel" : ""}" data-perk="${perk.id}" data-key="p-${perk.id}" aria-label="Talento: ${perk.name}" title="${perk.name}"></button>` : "";
          return `<div class="cell ${built ? "lit" : ""}"><button class="node ${built ? "built" : can ? "can" : next ? "next" : ""} ${!sel.perk && sel.st === def.id && sel.tier === t ? "sel" : ""}" data-node="${def.id}" data-tier="${t}" data-key="n-${def.id}-${t}" aria-label="${name}">${ico(def.id)}${st.tier === t ? `<span class="lvl">+${st.lvl - 1}</span>` : ""}</button>${pk}<div class="nm">${name}</div></div>`;
        }).join("");
        return `<div class="branch" style="--thread:${THREAD[def.id]}"><div class="branch-name">${def.name}${def.from && st.tier ? `<div class="bar ${st.cond > 60 ? "ok" : st.cond > 35 ? "brass" : ""}" title="Estado ${Math.round(st.cond)}%"><i style="width:${st.cond}%"></i></div>` : ""}</div>${cells}</div>`;
      }).join("");
      return `<div class="tree-col">${bar}<div class="tree-wrap"><div class="tree" data-scroll="tree">${rows}</div><aside class="detail" data-scroll="detail">${detail()}</aside></div></div>`;
    }

    // -------------------- valle (tablero de gestión estilo Stardew Valley) --------------------
    function valleyHtml() {
      const near = actions.canTrade(), totGold = totalStoreGold(), sackN = eco.total(s.sack);
      const chainDefs = [
        { prod: "raw", st: null, label: "Lana" },
        { prod: "roving", st: "card", label: "Mecha" },
        { prod: "yarn", st: "spin", label: "Hilo" },
        { prod: "dyed", st: "dye", label: "Teñido" },
        { prod: "cloth", st: "loom", label: "Paño" }
      ];
      const flow = chainDefs.map((c, idx) => {
        const amt = eco.total(s.store[c.prod]);
        const st = c.st ? s.stations[c.st] : null;
        const def = c.st ? eco.station[c.st] : null;
        const built = !st || st.tier > 0;
        const worn = st && st.tier > 0 && st.cond < 97;
        return `${idx ? `<span class="flow-arr">→</span>` : ""}<div class="flow-card ${built ? "built" : "locked"}">
          <div class="flow-head">${def ? ico(c.st) : ico("flock")}<b>${c.label}</b><span>${fmt(amt)}</span></div>
          ${st ? (st.tier
            ? `<div class="bar ${st.cond > 60 ? "ok" : st.cond > 35 ? "brass" : ""}"><i style="width:${st.cond}%"></i></div>
               <div class="flow-acts">
                 <button class="mini-btn ${st.on ? "on" : ""}" data-act="toggle" data-id="${c.st}">${st.on ? "ON" : "OFF"}</button>
                 ${worn ? `<button class="mini-btn" data-act="repair" data-id="${c.st}" ${eco.canPay(eco.repairCost(c.st)) ? "" : "disabled"}>Rep. ${Math.round(st.cond)}%</button>` : `<span class="mini-ok">100%</span>`}
               </div>`
            : `<button class="mini-btn build-go" data-tab="tree">Construir</button>`)
            : `<div class="muted" style="font-size:11px;margin-top:6px">Del Corral</div>`}
        </div>`;
      }).join("");

      const tendReady = !(s.tendCd > 0);
      const readyOrders = s.orders.filter(eco.orderReady);
      return `<div class="sv-grid">
        <section class="sv-box sv-wide">
          <div class="sv-head"><h3>Cadena de producción</h3><div class="sv-actions">
            ${btn("repairAll", "x", "Reparar todo", CFG.STATIONS.some(d => d.from && s.stations[d.id].tier && s.stations[d.id].cond < 97))}
            ${btn("toggleAll", "x", "ON / OFF todo", CFG.STATIONS.some(d => d.from && s.stations[d.id].tier))}
          </div></div>
          <div class="flow-row">${flow}</div>
        </section>

        <section class="sv-box">
          <div class="sv-head"><h3>Establo y rebaño</h3>${hearts(s.welfare)}</div>
          <div class="sv-stat"><span>Bienestar</span><b>${Math.round(s.welfare)}%</b></div>
          <div class="bar ${s.welfare > 55 ? "ok" : ""}"><i style="width:${s.welfare}%"></i></div>
          <div class="sv-stat" style="margin-top:8px"><span>Comedero</span><b>${clock(s.hay * eco.troughSeconds())}</b></div>
          <div class="bar brass"><i style="width:${s.hay * 100}%"></i></div>
          <div class="sv-btn-row">
            ${btn("tendFlock", "x", tendReady ? "♥ Cuidar rebaño" : `Cuidado (${clock(s.tendCd)})`, tendReady, tendReady ? "primary" : "")}
            ${btn("fillHay", "x", s.hay < 0.95 ? `Llenar heno · ${fmt(eco.hayCost())} oro` : "Heno lleno", s.hay < 0.95 && s.gold >= eco.hayCost())}
          </div>
        </section>

        <section class="sv-box">
          <div class="sv-head"><h3>Caja de ventas</h3><span class="gold">+${fmt(totGold)} oro</span></div>
          <div class="sv-stat"><span>En tu saco</span><b>${fmt(sackN)} lana</b></div>
          <div class="sv-stat"><span>Bono reputación</span><b class="gold">+${dec(eco.repBonus() * 100, 0)}%</b></div>
          <div class="sv-btn-row">
            ${sackN >= 1 ? btn("unloadInMenu", "x", "Descargar saco", near) : ""}
            ${btn("sellAllStore", "x", totGold >= 1 ? `Vender todo · +${fmt(totGold)} oro` : "Almacén vacío", near && totGold >= 1, "primary")}
          </div>
          ${near ? "" : `<div class="mini-warn" style="margin-top:6px">Acércate al Taller o Mercado para comerciar</div>`}
        </section>

        <section class="sv-box">
          <div class="sv-head"><h3>Manada de lobos</h3><span class="gold">×${dec(eco.packMult(), 2)}</span></div>
          <div class="sv-stat"><span>Lobos</span><b>${s.wolfCount}/${CFG.MAX_WOLVES}</b></div>
          <div class="sv-stat"><span>Nivel alfa</span><b>Nv.${s.wolfLevel}/${CFG.MAX_WOLF_LEVEL}</b></div>
          <div class="sv-stat"><span>Defensa vs. Vampiros</span><b class="${s.wolfFedTimer > 0 ? "gold" : "muted"}">${s.wolfFedTimer > 0 ? "Activa · " + clock(s.wolfFedTimer) : "Sin alimentar"}</b></div>
          <div class="sv-btn-row">
            ${(() => { const i = eco.upgradeInfo("wolf"); return i.max ? `<button class="btn" disabled>Manada llena</button>` : btn("upgrade", "wolf", `+1 Lobo · ${fmt(i.cost)} oro`, i.can); })()}
            ${(() => { const i = eco.upgradeInfo("wolfLevel"); return i.max ? `<button class="btn" disabled>Alfa máx.</button>` : btn("upgrade", "wolfLevel", `Alfa · ${fmt(i.cost)} oro`, i.can); })()}
          </div>
        </section>

        <section class="sv-box">
          <div class="sv-head"><h3>Encargos activos</h3><span>${s.orders.length}/${eco.orderSlots()}</span></div>
          ${s.orders.length ? s.orders.map(o => {
            const c = s.store[o.product][o.breed], ready = eco.orderReady(o);
            return `<div class="sv-order"><span>${dot(breed(o.breed).css)}<b>${fmt(Math.min(c.n, o.amount))}/${fmt(o.amount)}</b> ${CFG.PRODUCT_INFO[o.product].name}</span>${ready ? btn("deliver", o.id, "Entregar", near, "primary") : `<small class="muted">${clock(o.left)}</small>`}</div>`;
          }).join("") : `<p class="muted" style="margin:8px 0">Sin encargos activos.</p>`}
          ${readyOrders.length === 0 ? `<div class="sv-btn-row"><button class="btn quiet" data-tab="orders">Ir al tablón</button></div>` : ""}
        </section>
        <section class="sv-box">
          <div class="sv-head"><h3>Pueblo y Sangre</h3><span class="${eco.isVillageOpen() ? "gold" : "muted"}">Día ${eco.currentDay()} · ${eco.isVillageOpen() ? "¡Abierto!" : `en ${eco.daysToVillage()}d`}</span></div>
          <div class="sv-stat"><span>Aguja de Oro</span><b class="${s.blood.tier >= 1 ? "gold" : ""}">${s.blood.tier >= 1 ? "Forjada" : "Pendiente (Semana 1)"}</b></div>
          <div class="sv-stat"><span>Vacas / Filtro Mágico</span><b>${s.blood.tier >= 3 ? `${s.blood.cows} vacas · ${Math.floor(s.blood.cowCc)} cm³` : "Sin construir"}</b></div>
          <div class="sv-stat"><span>Moral</span><b>${Math.round(s.blood.morality)}%</b></div>
          <div class="sv-btn-row">
            <button class="btn ${eco.isVillageOpen() ? "primary" : ""}" data-tab="village">Ir al Pueblo</button>
            ${s.blood.tier >= 3 && s.blood.cows > 0 ? btn("feedCows", "x", `Alimentar vacas · ${fmt(CFG.COW_FEED_COST * s.blood.cows)} oro`, s.gold >= CFG.COW_FEED_COST * s.blood.cows) : `<button class="btn quiet" data-tab="tree">Árbol de Sangre</button>`}
          </div>
        </section>
      </div>
      <h4 style="margin-top:18px">Mejoras del Rebaño</h4>
      <div class="cards">
        ${upgradeCard("lineage", "Linaje", `${s.lineage}/${CFG.LINEAGE_MAX}`, `×${dec(CFG.LINEAGE_WOOL)} lana · ×${dec(CFG.LINEAGE_HP, 2)} resistencia.`)}
        ${upgradeCard("respawn", "Parideras", clock(CFG.RESPAWN_UPGRADES[s.respawnLevel].seconds), "Nacen más rápido.")}
        ${upgradeCard("pasture", "Pastos", `${s.pasture}/${CFG.PASTURE_MAX}`, "+2 calidad y bienestar.")}
        ${upgradeCard("trough", "Comedero", hours(eco.troughSeconds()), "+5 min de heno.")}
        ${upgradeCard("red", "Cría Rojas", dec(eco.breedChances().red * 100, 0) + "%", "+3% probabilidad.")}
        ${upgradeCard("black", "Cría Negras", dec(eco.breedChances().black * 100, 0) + "%", "+2% probabilidad.")}
      </div>`;
    }

    // -------------------- comercio (Almacén por ranuras ★ + Tablón de Encargos) --------------------
    function tradeHtml() {
      return storeHtml() + `<h4 style="margin-top:22px">Encargos</h4>` + ordersHtml();
    }

    // -------------------- Drăgan (Garras + Evolución vampírica) --------------------
    function draganHtml() {
      return clawsHtml() + `<h4 style="margin-top:22px">Evolución Vampírica</h4>` + vampireHtml();
    }

    // -------------------- crónica + partida --------------------
    function fullChronicleHtml() {
      return chronicleHtml() + `<h4 style="margin-top:24px">Partida y Ajustes</h4>` + saveHtml();
    }

    // -------------------- pueblo de Bușteni (cada 7 días) + vacas + moral --------------------
    function villageHtml() {
      const b = s.blood, day = eco.currentDay(), openNow = eco.isVillageOpen(), left = eco.daysToVillage();
      const moralTitle = b.morality >= 70 ? "Pastor de Ceniza (Luz)" : b.morality <= 30 ? "Señor del Vellón (Oscuridad)" : "Pastor en Duda (Equilibrio)";
      const cowCap = b.tier >= 4 ? CFG.COW_MAX : 2;
      const cowCost = CFG.getCowCost(b.cows);
      const feedCost = Math.round(CFG.COW_FEED_COST * Math.max(1, b.cows));
      const alreadyBought = b.lastVillageDay === day;
      return `<div class="mgmt-bar">
          <span><b>Día ${day}</b> · ${openNow ? `<span class="gold">★ Pueblo de Bușteni ABIERTO hoy</span>` : `<span class="muted">Abre cada 7 días (faltan ${left} días)</span>`}</span>
          <span><b>Sed:</b> <span class="${b.thirst < 20 ? "warn" : "gold"}">${Math.round(b.thirst)}%</span></span>
          <div class="spacer"></div>
          <span><b>Moral:</b> ${Math.round(b.morality)}% <span class="mini-tag">${moralTitle}</span></span>
        </div>
        <div class="bar moral-bar" style="margin-bottom:14px"><i style="width:${b.morality}%"></i></div>
        <div class="sv-grid">
          <section class="sv-box">
            <div class="sv-head"><h3>Mercader de Sangre</h3><span class="${b.merchantDead ? "muted" : "gold"}">${b.merchantDead ? "Muerto" : openNow ? "En la plaza" : "Ausente"}</span></div>
            ${b.merchantDead
              ? `<p class="muted" style="margin:6px 0">El mercader ha caído y las doncellas de Bușteni huyeron libres hacia el sur. Tu sangre pura proviene ahora del Filtro Mágico.</p>`
              : `<p class="muted" style="margin-bottom:8px">Vende <b>200 cm³</b> de sangre de doncellas mediante un punto de oro en el brazo. Alimenta tu sed, pero corrompe tu moral (−15).</p>
                 <div class="sv-stat"><span>Aguja de Oro</span><b class="${b.tier >= 1 ? "gold" : "warn"}">${b.tier >= 1 ? "Equipada" : "Falta forjar (Taller)"}</b></div>
                 <div class="sv-stat"><span>Reserva de doncella</span><b>${Math.floor(b.maidenCc)} cm³</b></div>
                 <div class="sv-btn-row">
                   ${b.tier < 1
                     ? `<button class="btn primary" data-tab="tree">Forjar Aguja de Oro</button>`
                     : btn("buyMaidenBlood", "x", !openNow ? `Vuelve en ${left} días` : alreadyBought ? "Ya extrajiste 200 cm³ hoy" : `Extraer 200 cm³ · ${CFG.MAIDEN_BLOOD_COST} oro`, openNow && !alreadyBought && s.gold >= CFG.MAIDEN_BLOOD_COST, "primary")}
                   ${b.maidenCc >= 100 ? btn("drinkBlood", "maiden", "Beber 100 cm³ (+Daño, −5 Moral)") : ""}
                 </div>
                 <div class="sv-btn-row" style="padding-top:6px">
                   ${holdBtn("killMerchant", "x", openNow ? "Mantén: Matar al Mercader y liberar Doncellas (+40 Moral)" : "Matar al Mercader (disponible al abrir el Pueblo)", openNow, b.morality <= 40 || b.tier >= 3 ? "primary" : "quiet")}
                 </div>`}
          </section>

          <section class="sv-box">
            <div class="sv-head"><h3>Filtro Mágico y Vacas</h3><span class="gold">${Math.floor(b.cowCc)} cm³ pura</span></div>
            ${b.tier < 3
              ? `<p class="muted" style="margin:6px 0">Desbloquea el <b>Filtro Mágico</b> (Nv. 3 en la rama de Sangre del Taller) para filtrar sangre de vacas sin dañar a las doncellas y poder alimentarlas.</p>
                 <div class="sv-btn-row"><button class="btn primary" data-tab="tree">Ir al Árbol de Sangre</button></div>`
              : `<div class="sv-stat"><span>Vacas en establo</span><b>${b.cows}/${cowCap}</b></div>
                 <div class="sv-stat"><span>Alimento de vacas</span><b>${Math.round(b.cowFeed * 100)}%</b></div>
                 <div class="bar ok"><i style="width:${b.cowFeed * 100}%"></i></div>
                 <div class="sv-stat" style="margin-top:6px"><span>Impulso de sangre</span><b class="${b.buffTimer > 0 ? "gold" : "muted"}">${b.buffTimer > 0 ? clock(b.buffTimer) : "Inactivo"}</b></div>
                 <div class="sv-btn-row">
                   ${btn("feedCows", "x", `Alimentar vacas · ${fmt(feedCost)} oro`, b.cows > 0 && s.gold >= feedCost, b.cowFeed < 0.5 ? "primary" : "")}
                   ${b.cows < cowCap ? btn("buyCow", "x", `+1 Vaca · ${fmt(cowCost)} oro`, s.gold >= cowCost) : `<button class="btn" disabled>Establo lleno</button>`}
                 </div>
                 <div class="sv-btn-row" style="padding-top:6px">
                   ${btn("drinkBlood", "cow", "Beber 100 cm³ filtrada (+Daño, +3 Moral)", b.cowCc >= 100, b.cowCc >= 100 ? "primary" : "")}
                 </div>`}
          </section>
        </div>`;
    }

    // -------------------- almacén / inventario de ranuras estilo Stardew Valley --------------------
    function storeHtml() {
      const near = actions.canTrade(), ev = s.event && s.event.id === "merchant" ? s.event : null;
      const totalVal = totalStoreGold();
      const sackChips = eco.total(s.sack) >= 1 ? CFG.BREED_ORDER.filter(b => s.sack[b].n >= 1).map(b => `<span class="chip">${dot(breed(b).css)}<b>${fmt(s.sack[b].n)}</b></span>`).join("") : `<span class="muted">Vacío</span>`;
      const groups = CFG.PRODUCTS.map(p => {
        const items = CFG.BREED_ORDER.filter(b => s.store[p][b].n >= 1);
        const colSell = near && items.some(b => eco.sellable(p, b) >= 1);
        const slots = items.map(b => {
          const c = s.store[p][b], n = eco.sellable(p, b), res = eco.reserved(p, b);
          const hot = ev && ev.product === p && ev.breed === b;
          return `<button class="inv-slot ${hot ? "hot" : ""}" data-act="sell" data-id="${p}:${b}" data-key="s-${p}-${b}" ${near && n >= 1 ? "" : "disabled"} title="${breed(b).name} · Calidad ${Math.round(c.q)}${res ? ` · ${fmt(res)} apartado` : ""}">
            <span class="slot-top">${dot(breed(b).css)}${qStar(c.q)}</span>
            <span class="slot-name">${breed(b).short}</span>
            <span class="slot-bot"><b>×${fmt(c.n)}</b><em class="gold">+${fmt(n * eco.price(p, b))}</em></span>
          </button>`;
        }).join("");
        return `<div class="inv-group">
          <div class="inv-ghead"><h4>${CFG.PRODUCT_INFO[p].name}</h4>${items.length ? btn("sellAll", p, "Vender grupo", colSell) : ""}</div>
          <div class="inv-slots">${slots || `<div class="inv-empty">Vacío</div>`}</div>
        </div>`;
      }).join("");
      return `<div class="mgmt-bar">
          ${btn("sellAllStore", "x", totalVal >= 1 ? `Caja de ventas · +${fmt(totalVal)} oro` : "Caja vacía", near && totalVal >= 1, "primary")}
          ${near ? "" : `<span class="mini-warn">Acércate al Taller o Mercado para vender</span>`}
          <div class="spacer"></div>
          <div class="sack-inline"><span class="muted">Saco:</span> ${sackChips}</div>
        </div>
        ${ev ? `<div class="notice ok">Mercader ×2: ${CFG.PRODUCT_INFO[ev.product].name} (${breed(ev.breed).short}) · ${clock(ev.left)}</div>` : ""}
        <div class="inv-board">${groups}</div>`;
    }

    // -------------------- encargos --------------------
    function orderCard(o, mine) {
      const c = s.store[o.product][o.breed], ready = eco.orderReady(o), full = s.orders.length >= eco.orderSlots();
      const mats = Object.keys(o.mats).map(m => `+${o.mats[m] * (eco.has("patron") ? 2 : 1)} ${CFG.MATERIALS[m].name}`).join(" · ");
      return `<div class="card ${o.urgent ? "urgent" : ""}"><h3>${o.client}<small>${o.urgent ? "Urgente · " : ""}${clock(o.left)}</small></h3>
        <div class="order-req">${dot(breed(o.breed).css)}<b>${fmt(o.amount)}</b> ${CFG.PRODUCT_INFO[o.product].name} (${breed(o.breed).short}) <span class="mini-tag">Q≥${o.minQ}</span></div>
        <div class="order-pay"><span class="gold">+${fmt(o.gold)} oro</span> · ${mats} · +${o.rep * (eco.has("label") ? 2 : 1)} rep.</div>
        ${mine ? `<div><div class="row muted"><span>${fmt(c.n)}/${fmt(o.amount)}</span><span style="${c.n >= 1 && c.q < o.minQ ? "color:var(--blood-hi)" : ""}">Q${Math.round(c.q)}</span></div><div class="bar ${ready ? "ok" : "brass"}"><i style="width:${Math.min(100, c.n / o.amount * 100)}%"></i></div></div>
          ${btn("deliver", o.id, ready && !actions.canTrade() ? "Ir al Taller/Mercado" : "Entregar", ready && actions.canTrade(), "primary")}${holdBtn("drop", o.id, "Renunciar (−2 rep.)", true, "quiet")}`
          : btn("accept", o.id, full ? "Lleno" : "Aceptar", !full, "primary")}</div>`;
    }
    function ordersHtml() {
      if (s.stage < 2) return `<div class="notice">Los encargos se desbloquean en la Etapa 2.</div>`;
      return `<div class="mgmt-bar"><span><b>Aceptados:</b> ${s.orders.length}/${eco.orderSlots()}</span><span><b>Reputación:</b> ${Math.round(s.rep)} <span class="gold">(+${dec(eco.repBonus() * 100, 0)}% ventas)</span></span></div>
        ${s.orders.length ? `<div class="cards">${s.orders.map(o => orderCard(o, true)).join("")}</div>` : `<p class="muted">Sin encargos activos.</p>`}
        <h4>Tablón</h4>${s.offers.length ? `<div class="cards">${s.offers.map(o => orderCard(o, false)).join("")}</div>` : `<p class="muted">Esperando ofertas…</p>`}`;
    }

    // -------------------- rebaño, manada, garras, evolución --------------------
    function flockHtml() {
      const ch = eco.breedChances(), white = Math.max(0, 1 - Object.values(ch).reduce((a, b) => a + b, 0));
      return `<div class="mgmt-bar">
          <div style="width:170px"><div class="row"><span>Bienestar</span><b>${Math.round(s.welfare)}%</b></div><div class="bar ${s.welfare > 55 ? "ok" : ""}"><i style="width:${s.welfare}%"></i></div></div>
          <div style="width:170px"><div class="row"><span>Comedero</span><b>${clock(s.hay * eco.troughSeconds())}</b></div><div class="bar brass"><i style="width:${s.hay * 100}%"></i></div></div>
          ${btn("fillHay", "x", s.hay < 0.95 ? `Llenar comedero · ${fmt(eco.hayCost())} oro` : "Comedero lleno", s.hay < 0.95 && s.gold >= eco.hayCost(), s.hay < 0.95 ? "primary" : "")}
        </div>
        <div class="cards">
        ${upgradeCard("lineage", "Linaje", `${s.lineage}/${CFG.LINEAGE_MAX}`, `×${dec(CFG.LINEAGE_WOOL)} lana · ×${dec(CFG.LINEAGE_HP, 2)} resistencia.`)}
        ${upgradeCard("respawn", "Parideras", clock(CFG.RESPAWN_UPGRADES[s.respawnLevel].seconds), "Nacen más rápido.")}
        ${upgradeCard("pasture", "Pastos", `${s.pasture}/${CFG.PASTURE_MAX}`, "+2 calidad y bienestar.")}
        ${upgradeCard("trough", "Comedero", hours(eco.troughSeconds()), "+5 min de heno.")}
        ${upgradeCard("red", "Cría Rojas", dec(ch.red * 100, 0) + "%", "+3% probabilidad.")}
        ${upgradeCard("black", "Cría Negras", dec(ch.black * 100, 0) + "%", "+2% probabilidad.")}</div>
        <h4>Razas</h4><table><thead><tr><th>Raza</th><th>%</th><th>HP</th><th>Lana</th><th>Cal.</th><th>Nv.</th></tr></thead><tbody>
        ${CFG.BREED_ORDER.map(b => { const t = breed(b), k = t.stage <= s.stage; return `<tr><td>${dot(t.css)}${k ? t.name : "???"}</td>${k ? `<td>${dec((b === "white" ? white : ch[b]) * 100, 1)}%</td><td>${fmt(eco.sheepHp(t))}</td><td>${fmt(t.woolYield * 1.35 * eco.lineageWool())}</td><td>${t.quality}</td><td>${t.tier}</td>` : `<td colspan="5" class="none">Etapa ${t.stage}</td>`}</tr>`; }).join("")}</tbody></table>`;
    }
    const wolvesHtml = () => `<div class="mgmt-bar"><span><b>Multiplicador de manada:</b> <span class="gold">×${dec(eco.packMult(), 2)}</span></span><span class="muted">Entrega automática al entrar en la Guarida</span></div><div class="cards">
      ${upgradeCard("wolf", "Reclutar lobo", `${s.wolfCount}/${CFG.MAX_WOLVES}`, "+25% recompensa por lobo.")}
      ${upgradeCard("wolfLevel", "Sangre de alfa", `Nv.${s.wolfLevel}/${CFG.MAX_WOLF_LEVEL}`, "+45% recompensa y hueso extra.")}</div>`;
    function clawsHtml() {
      return `<div class="mgmt-bar"><span><b>Daño actual:</b> <span class="gold">${fmt(eco.damage())}</span></span><span><b>Velocidad:</b> ${dec(eco.attacksPerSecond())}/s</span></div><div class="cards">
        ${upgradeCard("speed", "Frenesí", `${s.attackSpeedLevel}/${CFG.SPEED_MAX_LVL}`, "+0,65 zarpazos/s.")}
        ${CFG.CLAWS.map(c => { const got = s.clawLevel >= c.level, now = s.clawLevel === c.level, i = s.clawLevel + 1 === c.level ? eco.upgradeInfo("claw") : null;
          const mat = Object.values(CFG.MATERIALS).find(m => m.claw === c.level && c.level > 1);
          return `<div class="card ${now ? "on" : got ? "past" : ""}"><h3>${c.name}<small>${fmt(c.damage)} daño</small></h3><p>${mat ? `Extrae ${mat.name.toLowerCase()}.` : `Nivel ${c.level} · ×3 daño base.`}</p>${got ? `<button class="btn" disabled>${now ? "Equipadas" : "Superadas"}</button>`
            : i ? (i.need ? `<button class="btn" disabled>Requiere ${i.need.toLowerCase()}</button>` : btn("upgrade", "claw", `Afilar · ${fmt(i.cost)} oro`, i.can, "primary")) : `<button class="btn" disabled>${fmt(c.cost)} oro</button>`}</div>`; }).join("")}</div>`;
    }
    function vampireHtml() {
      const v = eco.vamp();
      return `<div class="mgmt-bar"><span><b>Daño:</b> ×${dec(v.dmgMult, 2)}</span><span><b>Crítico:</b> ${dec(eco.critChance() * 100, 0)}%</span><span><b>Velocidad:</b> ${dec(v.moveSpeed)}</span></div>
        <div class="levels">${CFG.VAMPIRE_RANKS.map((r, i) => { const st = CFG.getVampireStats(i + 1); return `<div class="${i < s.vampLevel ? "got" : ""} ${i + 1 === s.vampLevel ? "now" : ""}"><b>${i + 1}. ${r}</b><br><small>×${dec(st.dmgMult, 2)} daño · ${dec(st.critChance * 100, 0)}% crít.</small></div>`; }).join("")}</div>`;
    }

    // -------------------- crónica --------------------
    const goalsHtml = () => eco.goals().map(g => `<div class="goal ${g.done ? "done" : ""}"><span>${g.text}</span><b>${fmt(Math.min(g.now, g.max))}/${fmt(g.max)}</b></div>`).join("");
    function mantleHtml() {
      if (s.stage < CFG.STAGES.length) return "";
      return `<h4>El Manto</h4><p class="muted">Paño Q≥${CFG.MANTLE_QUALITY} de todas las razas.</p>${CFG.BREED_ORDER.map(b => `<div style="margin:7px 0"><div class="row"><span>${dot(breed(b).css)}${breed(b).cloth}</span><b>${fmt(s.mantle[b])}/${fmt(CFG.MANTLE[b])}</b></div><div class="bar ${s.mantle[b] >= CFG.MANTLE[b] ? "ok" : "brass"}"><i style="width:${s.mantle[b] / CFG.MANTLE[b] * 100}%"></i></div></div>`).join("")}${s.won ? "" : btn("mantle", "x", "Tejer al Manto", CFG.BREED_ORDER.some(b => s.store.cloth[b].q >= CFG.MANTLE_QUALITY && eco.sellable("cloth", b) >= 1 && s.mantle[b] < CFG.MANTLE[b]), "primary")}`;
    }
    const LORE_ACTS = [
      ["Prólogo · La campana de bronce", "En los altos de Prahova, Drăgan siguió a Miez hacia el Codru y recibió la sangre antigua de un strigoi moribundo.", 1],
      ["Acto I · El pastor de la sombra", "La lana de su rebaño absorbe el calor y oculta la sangre. Los Cardadores del Alba ya acechan los apriscos de Bușteni.", 1],
      ["Acto II · La Corte del Abeto", "Mircea Cantacuzino codicia el tejido que filtra el sol. Ruxandra, exiliada de los Cardadores, revela el tinte de sangre y las runas pastoriles.", 3],
      ["Acto III · El último invierno", "Sitiado entre la Corte y las piras de cal, Drăgan deberá llevar el rebaño hasta la Cueva del Hato en la noche más larga.", 5]
    ];
    function chronicleHtml() {
      const st = s.stats, rows = [["Tiempo", hours(st.playTime)], ["Esquiladas", fmt(st.sheepSheared)], ["A los lobos", fmt(st.wolvesFed)], ["Oro ganado", fmt(st.totalGoldEarned)],
        ["Hilo", fmt(st.made.yarn)], ["Paño", fmt(st.made.cloth)], ["Mejor calidad", Math.round(st.bestQuality)], ["Encargos", st.orders], ["Eventos", st.events]];
      const lore = LORE_ACTS.map(([t, p, req]) => `<div class="lore-act ${s.stage >= req ? "open" : ""}"><b>${t}</b><p>${s.stage >= req ? p : `Se desbloquea en la Etapa ${req}.`}</p></div>`).join("");
      return `<div class="two"><div><h4>Crónica de Prahova</h4><div class="lore-list">${lore}</div><h4>Etapas</h4><ol class="stages">${CFG.STAGES.map((e, i) => { const n = i + 1, now = n === s.stage && !s.won, got = n < s.stage || s.won;
        return `<li class="${now ? "now" : got ? "got" : ""}"><span class="num">${n}</span><div><h3>${n <= s.stage ? e.name : "Por descubrir"}</h3>${now ? goalsHtml() : ""}</div><span class="muted">${st.stageTimes[i] ? hours(st.stageTimes[i]) : now ? "Activa" : ""}</span></li>`; }).join("")}</ol></div>
        <div>${mantleHtml()}<h4>Estadísticas</h4>${rows.map(([a, b]) => `<div class="stat"><span>${a}</span><b>${b}</b></div>`).join("")}</div></div>`;
    }

    // -------------------- partida --------------------
    function describe(d) {
      if (!d) return "Vacía";
      if (d.error) return d.error;
      const x = d.state;
      return `Etapa ${x.stage}, ${CFG.STAGES[x.stage - 1].name}. Vampiro nivel ${x.vampLevel}, ${hours(x.stats.playTime)} jugadas.<br>Guardada el ${new Date(d.savedAt).toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short" })}.`;
    }
    function saveHtml() {
      const S = window.SaveSystem, back = S.read(S.BACKUP);
      return `<p class="lead">La partida se guarda sola cada 15 segundos y al cerrar. El valle se detiene mientras no juegas. Las ranuras son copias que solo cambias tú.</p>
        ${S.available ? "" : `<div class="notice">Este navegador no permite guardar aquí. Exporta la partida a un archivo antes de salir.</div>`}
        ${saveNote ? `<div class="notice ${saveNote.ok ? "ok" : ""}">${esc(saveNote.text)}</div>` : ""}
        <div class="cards">${S.SLOTS.map((k, i) => { const d = S.read(k), ok = d && !d.error; return `<div class="card"><h3>Ranura ${i + 1}</h3><p>${describe(d)}</p>${d ? holdBtn("saveSlot", k, "Mantén para sobrescribir", S.available, "") : btn("saveSlot", k, "Guardar aquí", S.available, "primary")}${ok ? holdBtn("loadSlot", k, "Mantén para cargar", true, "") : ""}</div>`; }).join("")}
        <div class="card"><h3>Respaldo automático</h3><p>${describe(back)}</p>${back && !back.error ? holdBtn("loadSlot", S.BACKUP, "Mantén para recuperar", true, "") : ""}</div></div>
        <h4>Archivo</h4><div class="vat">${btn("export", "x", "Exportar partida")}${btn("import", "x", "Importar partida")}</div>
        <h4>Sonido</h4><div class="vat"><input type="range" min="0" max="100" value="${Math.round(window.SoundFX.getVolume() * 100)}" id="volume" aria-label="Volumen"></div>
        <h4>Calidad gráfica</h4><div class="vat">${[["alta", "Alta"], ["media", "Media"], ["baja", "Baja"]].map(([k, n]) => btn("quality", k, n, true, actions.getQuality() === k ? "primary" : "")).join("")}<span class="muted">Si el equipo se queda corto, la resolución baja sola para mantener la fluidez.</span></div>
        <h4>Empezar de cero</h4><div class="vat">${holdBtn("reset", "x", "Mantén 2 segundos para empezar otra partida", true, "")}<span class="muted">La actual queda en el respaldo automático.</span></div>`;
    }

    // -------------------- libro --------------------
    const views = { valley: valleyHtml, tree: treeHtml, trade: tradeHtml, village: villageHtml, dragan: draganHtml, chronicle: fullChronicleHtml };
    function pips() {
      const n = {};
      const bloodCan = CFG.BLOOD_TREE[s.blood.tier] && eco.canPay(CFG.BLOOD_TREE[s.blood.tier]) ? 1 : 0;
      n.tree = bloodCan + CFG.STATIONS.filter(d => eco.buildCost(d.id) && !eco.buildBlock(d.id, s.stations[d.id].tier + 1).length && eco.canPay(eco.buildCost(d.id))).length + CFG.PERKS.filter(p => !eco.has(p.id) && !eco.perkBlock(p).length && eco.canPay(p)).length;
      n.village = (eco.isVillageOpen() && !s.blood.merchantDead && s.blood.lastVillageDay !== eco.currentDay()) || s.blood.thirst < 20 ? 1 : 0;
      n.trade = s.orders.filter(eco.orderReady).length;
      n.dragan = eco.upgradeInfo("claw").can ? 1 : 0;
      return n;
    }
    let lastHtml = "", lastNav = "", lastPurse = "";
    function render(resetScroll) {
      if (!open) return;
      const p = pips();
      const nav = TABS.map(([id, name, ic]) => `<button data-tab="${id}" class="${tab === id ? "active" : ""}" title="${name}">${ico(ic)}<span>${name}</span>${p[id] ? `<span class="pip">${p[id]}</span>` : ""}</button>`).join("");
      if (nav !== lastNav) { const f = document.activeElement && document.activeElement.dataset.tab; $("book-nav").innerHTML = lastNav = nav; if (f) $("book-nav").querySelector(`[data-tab="${f}"]`).focus(); }
      $("book-title").textContent = TABS.find(t => t[0] === tab)[1];
      const purse = `<span class="gold">${fmt(s.gold)} oro</span>` + Object.keys(CFG.MATERIALS).filter(m => s.mats[m] >= 1).map(m => `<span class="mat" title="${CFG.MATERIALS[m].name}">${dot(CFG.MATERIALS[m].css)}${CFG.MATERIALS[m].name} ${fmt(s.mats[m])}</span>`).join("");
      if (purse !== lastPurse) $("book-purse").innerHTML = lastPurse = purse;
      const html = views[tab]();
      if (html === lastHtml && !resetScroll) return;
      lastHtml = html;
      const y = body.scrollTop, inner = {}, key = body.contains(document.activeElement) ? document.activeElement.dataset.key : null;
      body.querySelectorAll("[data-scroll]").forEach(e => { inner[e.dataset.scroll] = e.scrollTop; });
      body.innerHTML = html;
      body.scrollTop = resetScroll ? 0 : y;
      if (!resetScroll) body.querySelectorAll("[data-scroll]").forEach(e => { e.scrollTop = inner[e.dataset.scroll] || 0; });
      if (key) { const e = body.querySelector(`[data-key="${key}"]`); if (e) e.focus({ preventScroll: true }); }
    }
    function setTab(t) { tab = TAB_ALIAS[t] || t; saveNote = null; render(true); }
    function show(t, focus) {
      if (focus) { const st = s.stations[focus]; sel = { st: focus, tier: Math.max(1, Math.min(6, st.tier || 1)) }; }
      open = true; if (t) tab = TAB_ALIAS[t] || t; $("book").classList.remove("hidden"); render(true);
    }
    function hide() { open = false; stopHold(); pointerDown = false; $("book").classList.add("hidden"); }

    function run(act, id) {
      const r = actions[act](id);
      if (act === "build" && r) sel = { st: id, tier: s.stations[id].tier };
      if (r && r.note) saveNote = { text: r.note, ok: r.ok };
      render();
    }
    function stopHold() { if (hold) { clearTimeout(hold.timer); hold.el.classList.remove("holding"); hold = null; } }
    $("book").addEventListener("pointerdown", e => {
      pointerDown = true;
      const b = e.target.closest("[data-hold]");
      if (!b || b.disabled || e.button) return;
      const ms = b.dataset.hold === "reset" ? 2000 : 450;
      b.style.setProperty("--hold", ms + "ms"); b.classList.add("holding");
      hold = { el: b, timer: setTimeout(() => { stopHold(); pointerDown = false; run(b.dataset.hold, b.dataset.id); }, ms) };
      b.addEventListener("pointerleave", stopHold, { once: true });
    });
    ["pointerup", "pointercancel"].forEach(ev => window.addEventListener(ev, () => { stopHold(); setTimeout(() => { pointerDown = false; }, 30); }));
    $("book").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b || b.disabled) return;
      const d = b.dataset;
      if (d.tab) setTab(d.tab);
      else if (d.blood) { sel = { st: "spin", tier: 1, blood: +d.blood }; render(); }
      else if (d.node) { sel = { st: d.node, tier: +d.tier }; render(); }
      else if (d.perk) { sel = { st: "spin", tier: 1, perk: d.perk }; render(); }
      else if (d.act) run(d.act, d.id);
      else if (d.hold && e.detail === 0 && d.hold !== "reset") run(d.hold, d.id); // teclado
    });
    $("book").addEventListener("input", e => { if (e.target.id === "volume") window.SoundFX.setVolume(e.target.value / 100); });

    // -------------------- HUD --------------------
    const cache = {};
    const set = (id, html) => { if (cache[id] !== html) { cache[id] = html; $(id).innerHTML = html; } };
    function hud(info) {
      const v = eco.vamp(), req = CFG.getVampireXpRequired(s.vampLevel), max = s.vampLevel >= 20;
      set("hud-vamp-lvl", String(s.vampLevel)); set("hud-vamp-rank", v.rank);
      set("hud-xp-text", max ? "Nivel máximo" : `${fmt(s.vampXp)} / ${fmt(req)} EXP`);
      $("hud-xp-fill").style.width = max ? "100%" : Math.min(100, s.vampXp / req * 100) + "%";
      set("hud-gold", `${ico("coin")}<b>${fmt(s.gold)}</b>`);
      set("hud-dmg", `${ico("claw")}<b>Nv.${s.clawLevel}</b><span>${fmt(eco.damage())}</span>`);
      const th = Math.round(s.blood.thirst);
      set("hud-thirst-val", th + "%");
      set("hud-thirst-lbl", th < 20 ? "¡Sed crítica! · Pueblo (B)" : s.blood.buffTimer > 0 ? "Sed saciada · +Daño" : "Sed de sangre");
      $("hud-thirst-fill").style.width = th + "%";
      $("hud-thirst-lbl").parentElement.classList.toggle("low", th < 20);
      set("hud-goals", s.won ? `<h3>El Manto está terminado</h3><div class="muted">El valle es tuyo. Sigue tejiendo.</div>` : `<h3><span class="stage-tag">ETAPA ${s.stage}</span>${CFG.STAGES[s.stage - 1].name}</h3>${goalsHtml()}`);
      set("hud-zone", info.zone);
      set("hud-corral", `<span>${ico("flock")}<b>${info.alive}/${CFG.CORRAL_CAPACITY}</b>${info.next < Infinity ? ` <small>(${clock(info.next)})</small>` : ""}</span><i class="pill-sep"></i><span>${ico("hay")}${s.hay > 0 ? `<b>${clock(s.hay * eco.troughSeconds())}</b>` : `<b class="warn">Vacío</b>`}</span><i class="pill-sep"></i><span class="${eco.isVillageOpen() ? "guard-pill" : ""}">Día <b>${eco.currentDay()}</b>${eco.isVillageOpen() ? " · Pueblo" : ""}</span>${info.infected ? `<i class="pill-sep"></i><span class="plague-pill">☠ Plaga: <b>${info.infected}</b></span>` : ""}${s.wolfFedTimer > 0 ? `<i class="pill-sep"></i><span class="guard-pill">${ico("wolf")}<b>${clock(s.wolfFedTimer)}</b></span>` : ""}`);
      const ev = s.event, el = $("hud-event");
      el.classList.toggle("hidden", !ev);
      if (ev) {
        const d = CFG.EVENTS[ev.id];
        el.classList.toggle("good", !!d.good);
        set("hud-event", `<div class="event-top"><b>${d.name}</b><span>${clock(ev.left)}</span></div><p>${ev.id === "merchant" ? `Paga el doble por ${CFG.PRODUCT_INFO[ev.product].name.toLowerCase()} de oveja ${breed(ev.breed).short.toLowerCase()}.` : d.desc}${d.foes ? ` · Quedan ${ev.foes}` : ""}</p>`);
      }
      // Guía directa paso a paso al iniciar el juego (desaparece cuando ya dominas el bucle)
      const guideEl = $("hud-guide");
      if (guideEl) {
        let step = "";
        const hasBuilt = s.stations.card.tier > 0 || s.stations.spin.tier > 0;
        if (s.stage === 1 && !(s.stats.sheepSheared >= 1 && s.stats.wolvesFed >= 1 && hasBuilt)) {
          if (info.carrying) step = "Lleva la oveja a la Guarida (Oeste) — se entrega sola";
          else if (info.sheared > 0 && s.stats.wolvesFed === 0) step = "Acércate a la oveja esquilada y pulsa E o Clic Der.";
          else if (s.stats.sheepSheared === 0) step = "Ve al Corral (Norte) y mantén Clic Izq. para esquilar";
          else if (eco.total(s.sack) >= 1 && eco.total(s.store.raw) === 0) step = "Entra al Taller (Este) — tu lana se descarga sola";
          else if (!hasBuilt) step = "Pulsa B para vender lana, afilar garras o construir tu Taller";
        }
        guideEl.classList.toggle("hidden", !step || !!ev);
        if (step) set("hud-guide", `<span class="guide-dot"></span><b>Siguiente paso:</b> ${step}`);
      }

      const sack = CFG.BREED_ORDER.filter(b => s.sack[b].n >= 1).map(b => `<span class="chip">${dot(breed(b).css)}<b>${fmt(s.sack[b].n)}</b></span>`).join("");
      const chain = CFG.STATIONS.filter(d => d.from && s.stations[d.id].tier).map(d => { const st = s.stations[d.id]; return `<div class="row ${st.cond < 40 ? "late" : ""}"><span>${CFG.PRODUCT_INFO[d.to].name}</span><span><b>${fmt(eco.total(s.store[d.to]))}</b>${st.cond < 60 ? ` <small>· ${Math.round(st.cond)}%</small>` : ""}</span></div>`; }).join("");
      const ord = s.orders.map(o => { const c = s.store[o.product][o.breed]; return `<div class="row ${eco.orderReady(o) ? "ready" : o.left < 90 ? "late" : ""}"><span>${dot(breed(o.breed).css)}${CFG.PRODUCT_INFO[o.product].name} <b>${fmt(Math.min(c.n, o.amount))}/${fmt(o.amount)}</b></span><span>${clock(o.left)}</span></div>`; }).join("");
      const mats = Object.keys(CFG.MATERIALS).filter(m => s.mats[m] >= 1).map(m => `<span class="chip" title="${CFG.MATERIALS[m].name}">${dot(CFG.MATERIALS[m].css)}<b>${fmt(s.mats[m])}</b></span>`).join("");
      const storeEl = $("hud-store");
      const emptyStore = !sack && !chain && !ord && !mats;
      storeEl.classList.toggle("compact", emptyStore);
      set("hud-store", emptyStore
        ? `<div class="row"><span class="muted">Saco de lana</span><span class="muted">Vacío</span></div>`
        : `<h3>Saco</h3><div class="chips">${sack || `<span class="muted">Vacío</span>`}</div>${chain ? `<h3>Almacén</h3><div class="row"><span>Lana</span><b>${fmt(eco.total(s.store.raw))}</b></div>${chain}` : ""}${ord ? `<h3>Encargos</h3>${ord}` : ""}${mats ? `<h3>Materiales</h3><div class="chips">${mats}</div>` : ""}`);

      // Indicador de mejora disponible en el botón [B] Taller
      const p = pips(), totalPips = (p.tree || 0) + (p.trade || 0) + (p.dragan || 0) + (p.village || 0);
      const pipEl = $("hint-book-pip");
      if (pipEl) {
        pipEl.classList.toggle("hidden", totalPips <= 0);
        if (totalPips > 0) pipEl.textContent = totalPips;
      }
    }

    // Brújula direccional AAA (60 FPS, sin re-crear DOM)
    const compassTrack = $("compass-track");
    const CARDINALS = [["N", 0, -1], ["E", 1, 0], ["S", 0, 1], ["O", -1, 0]];
    const LANDMARKS = [
      ["corral", "Corral", "flock"],
      ["wolves", "Guarida", "wolf"],
      ["textile", "Taller", "spin"],
      ["market", "Mercado", "market"]
    ];
    const compassNodes = [];
    if (compassTrack) {
      CARDINALS.forEach(([label, dx, dz]) => {
        const el = document.createElement("span");
        el.className = "cmp-card";
        el.textContent = label;
        compassTrack.appendChild(el);
        compassNodes.push({ kind: "card", el, dx, dz });
      });
      LANDMARKS.forEach(([id, label, ic]) => {
        const el = document.createElement("span");
        el.className = "cmp-pin cmp-" + id;
        el.innerHTML = `${ico(ic)}<em>${label}</em><b></b>`;
        compassTrack.appendChild(el);
        compassNodes.push({ kind: "zone", id, el, distEl: el.querySelector("b") });
      });
    }
    function compass(pos, yaw, zones) {
      if (!compassTrack) return;
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      const rx = Math.cos(yaw), rz = -Math.sin(yaw);
      const fov = 1.25; // radianes a cada lado visibles en la cinta
      for (const n of compassNodes) {
        let dx, dz, dist = 0;
        if (n.kind === "card") { dx = n.dx; dz = n.dz; }
        else { const z = zones[n.id]; dx = z.x - pos.x; dz = z.z - pos.z; dist = Math.hypot(dx, dz); }
        const rel = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz);
        if (Math.abs(rel) > fov) {
          n.el.style.opacity = "0";
          continue;
        }
        const pct = 50 + (rel / fov) * 48;
        const fade = Math.min(1, (fov - Math.abs(rel)) / 0.25);
        n.el.style.left = pct.toFixed(2) + "%";
        n.el.style.opacity = fade.toFixed(2);
        if (n.distEl) n.distEl.textContent = Math.round(dist) + "m";
      }
    }

    const toastBox = $("toast-container");
    function toast(msg, type = "") {
      const el = document.createElement("div"); el.className = "toast " + type; el.textContent = msg; toastBox.appendChild(el);
      while (toastBox.children.length > 5) toastBox.firstChild.remove();
      setTimeout(() => el.remove(), 4200);
    }
    let bannerTimer = 0;
    function banner(title, text, sec = 6) {
      const b = $("banner"); b.innerHTML = `<h2>${title}</h2><p>${text}</p>`; b.classList.remove("hidden");
      b.style.animation = "none"; void b.offsetWidth; b.style.animation = "";
      clearTimeout(bannerTimer); bannerTimer = setTimeout(() => b.classList.add("hidden"), sec * 1000);
    }
    let chipTimer = 0;
    function saveChip(ok) {
      const c = $("save-chip"); c.textContent = ok ? "Partida guardada" : "No se pudo guardar: exporta la partida"; c.classList.toggle("bad", !ok); c.classList.add("show");
      clearTimeout(chipTimer); chipTimer = setTimeout(() => c.classList.remove("show"), ok ? 1500 : 6000);
    }

    return { show, hide, render, setTab, isOpen: () => open, busy: () => pointerDown, hud, compass, toast, banner, saveChip, fmt, clock, hours, note: (text, ok) => { saveNote = { text, ok }; render(); } };
  }
  return { create, fmt, clock, hours };
})();
