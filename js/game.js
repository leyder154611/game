// ============================================================
// SANGRE Y LANA — Controlador: une reglas, mundo 3D, interfaz y guardado
// ============================================================
(function () {
  THREE.ColorManagement.legacyMode = false; // colores en espacio lineal: luz físicamente coherente
  function boot() {
  const CFG = window.GAME_CONFIG, Save = window.SaveSystem, SFX = window.SoundFX;
  const $ = id => document.getElementById(id);
  const fmt = window.GameUI.fmt;

  const loaded = Save.loadLatest();
  const state = loaded.state || window.Economy.newState();
  let ui = null;
  const eco = window.Economy.create(state, { on: (type, d) => onEco(type, d) });

  // ----------------------------------------------------------
  // Escena
  // ----------------------------------------------------------
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, 0.08, 420);
  camera.rotation.order = "YXZ";
  scene.add(camera);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputEncoding = THREE.LinearEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const view = window.PostFX.create(renderer, scene, camera);
  $("game-container").appendChild(renderer.domElement);

  const world = window.WorldBuilder.build(scene);
  world.captureEnv(renderer);
  const hands = window.VampireHands.create(camera);
  const entities = window.EntitiesManager.create(scene, eco, world.tuft);
  const saved = state.world || {};
  entities.initSheep(saved.sheep);
  entities.syncWolves(state.wolfCount, state.wolfLevel);
  entities.syncCows(state.blood.cows || 0);
  entities.syncMachines();
  hands.rebuild(state.clawLevel, state.vampLevel);
  if (state.event && state.event.foes) entities.spawnFoes(state.event.id, state.event.foes);

  const player = { pos: new THREE.Vector3(0, 1.75, 4), velY: 0, yaw: 0, pitch: -0.06, onGround: true, carrying: null, carryingInfected: false, push: new THREE.Vector3() };
  if (saved.player) {
    player.pos.set(saved.player.x, 1.75, saved.player.z);
    player.yaw = saved.player.yaw; player.pitch = saved.player.pitch;
    if (CFG.SHEEP_TYPES[saved.player.carrying]) setCarrying(CFG.SHEEP_TYPES[saved.player.carrying], !!saved.player.carryingInfected);
  }
  function setCarrying(type, infected = false) {
    player.carrying = type;
    player.carryingInfected = !!(type && infected);
    hands.setCarryingSheep(!!type, type);
  }

  // ----------------------------------------------------------
  // Guardado
  // ----------------------------------------------------------
  let started = false, otherTab = false, saveTimer = 0;
  function snapshot() {
    state.world = {
      player: { x: +player.pos.x.toFixed(2), z: +player.pos.z.toFixed(2), yaw: player.yaw, pitch: player.pitch, carrying: player.carrying ? player.carrying.id : null, carryingInfected: player.carryingInfected ? 1 : 0 },
      sheep: entities.serializeSheep()
    };
    return state;
  }
  function autosave() {
    if (!started || otherTab) return true;
    saveTimer = 0;
    return Save.write(Save.AUTO, snapshot());
  }
  function manualSave() { const ok = !otherTab && autosave(); ui.saveChip(ok); return ok; }
  document.addEventListener("visibilitychange", () => { if (document.hidden) autosave(); });
  window.addEventListener("pagehide", autosave);
  window.addEventListener("storage", e => { // la misma partida abierta en otra pestaña
    if (started && !otherTab && e.key && e.key.endsWith("_v2_auto")) { otherTab = true; ui.banner("Partida abierta en otra pestaña", "Aquí ya no se guarda el progreso. Cierra esta pestaña o recárgala.", 20); }
  });

  // ----------------------------------------------------------
  // Interfaz
  // ----------------------------------------------------------
  const dist = z => Math.hypot(player.pos.x - z.x, player.pos.z - z.z);
  const canTrade = () => started && (dist(CFG.ZONES.textile) < CFG.ZONES.textile.radius || dist(CFG.ZONES.market) < CFG.ZONES.market.radius);
  const sold = gold => { if (gold) { SFX.playCoins(); ui.toast(`Venta: +${fmt(gold)} de oro`, "gold"); } return gold; };

  ui = window.GameUI.create(eco, {
    canTrade,
    build: id => eco.build(id), refine: id => eco.refine(id), perk: id => eco.buyPerk(id), upgrade: id => eco.upgrade(id),
    repair: id => eco.repair(id),
    toggle: id => { const st = state.stations[id]; st.on = !st.on; SFX.playWood(); },
    sell: id => { const [p, b] = id.split(":"); return canTrade() && sold(eco.sell(p, b)); },
    sellAll: p => canTrade() && sold(eco.sellAll(p)),
    sellAllStore: () => { if (!canTrade()) return 0; let g = 0; for (const p of CFG.PRODUCTS) g += eco.sellAll(p); return sold(g); },
    repairAll: () => { let n = 0; for (const d of CFG.STATIONS) { const st = state.stations[d.id]; if (d.from && st.tier && st.cond < 97 && eco.repair(d.id)) n++; } if (n) ui.toast(`Reparadas ${n} máquinas`, "gold"); else ui.toast("Sin oro o ya reparadas", "bad"); },
    toggleAll: () => { const active = CFG.STATIONS.filter(d => d.from && state.stations[d.id].tier); const anyOn = active.some(d => state.stations[d.id].on); active.forEach(d => { state.stations[d.id].on = !anyOn; }); SFX.playWood(); },
    fillHay: () => { const r = eco.fillTrough(); if (r.ok) { SFX.playWood(); ui.toast("Comedero lleno", "gold"); } else ui.toast(r.why, "bad"); },
    tendFlock: () => { const r = eco.tendFlock(); if (r.ok) { SFX.playSheepBleat("white"); ui.toast(`Rebaño cuidado · Bienestar ${Math.round(r.welfare)}%`, "gold"); } },
    unloadInMenu: () => { if (!canTrade()) return; const n = eco.unloadSack(); if (n) { SFX.playWood(); ui.toast(`${fmt(n)} de lana al almacén`, "gold"); } },
    buildBlood: () => eco.buildBloodNode(),
    buyMaidenBlood: () => { const r = eco.buyMaidenBlood(); if (r.ok) { SFX.playBloodHit(true); } else ui.toast(r.why, "bad"); },
    killMerchant: () => { const r = eco.killMerchant(); if (!r.ok) ui.toast(r.why, "bad"); },
    buyCow: () => { const r = eco.buyCow(); if (r.ok) { entities.syncCows(state.blood.cows); SFX.playCoins(); ui.toast("Nueva vaca en el establo", "gold"); } else ui.toast(r.why, "bad"); },
    feedCows: () => { const r = eco.feedCows(); if (r.ok) { SFX.playWood(); ui.toast("Vacas alimentadas · Filtro Mágico activo", "gold"); } else ui.toast(r.why, "bad"); },
    drinkBlood: k => { const r = eco.drinkBlood(k); if (r.ok) { SFX.playLevelUp(); ui.toast(k === "maiden" ? "Bebes sangre de doncella · +20% daño (−5 Moral)" : "Bebes sangre filtrada pura · +Daño (+3 Moral)", k === "maiden" ? "bad" : "gold"); } else ui.toast(r.why, "bad"); },
    accept: id => { if (eco.acceptOrder(+id)) SFX.playWood(); },
    deliver: id => canTrade() && eco.deliverOrder(+id),
    drop: id => eco.dropOrder(+id),
    mantle: () => { const n = eco.giveMantle(); if (n) { SFX.playBuild(); ui.toast(`${fmt(n)} de paño cosido al Manto`, "level"); } },
    saveSlot: k => Save.write(k, snapshot()) ? { note: "Partida guardada.", ok: true } : { note: "No se pudo guardar: el almacenamiento del navegador está lleno o bloqueado.", ok: false },
    loadSlot: k => { const d = Save.read(k); if (!d || d.error) return { note: "Esa partida no se puede leer.", ok: false }; return Save.activate(d.state) ? null : { note: "No se pudo cargar.", ok: false }; },
    export: () => { Save.exportFile(snapshot()); },
    import: () => { $("save-file").click(); },
    quality: q => view.setQuality(q), getQuality: () => view.quality(),
    reset: () => Save.reset(window.Economy.newState())
  });
  $("save-file").addEventListener("change", async e => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    try { const d = Save.unpack(await f.text()); if (!Save.activate(d.state)) ui.note("El navegador no permite guardar la partida importada.", false); }
    catch (err) { ui.note(err instanceof SyntaxError ? "El archivo no es una partida de Sangre y Lana." : err.message, false); }
  });

  const EV_GO = { moths: "¡Al taller!", raid: "¡Al corral!", vampires: "¡Al corral! Tus lobos saciados te ayudarán" };
  function onEco(type, d) {
    if (!ui) return;
    switch (type) {
      case "vampLevel":
        hands.rebuild(state.clawLevel, state.vampLevel); SFX.playLevelUp();
        ui.toast(`Nivel ${d.level}: ahora eres ${d.rank}`, "level"); break;
      case "built":
        entities.syncMachines(); SFX.playBuild();
        ui.toast(`${d.name}: lista para trabajar`, "level"); break;
      case "refined": SFX.playMetal(); break;
      case "repaired": if (!d.auto) SFX.playMetal(); break;
      case "perk": SFX.playLevelUp(); ui.toast(`Talento aprendido: ${d.name}`, "level"); break;
      case "upgrade":
        if (d.id === "claw") { hands.rebuild(state.clawLevel, state.vampLevel); SFX.playLevelUp(); }
        else if (d.id === "wolf" || d.id === "wolfLevel") { entities.syncWolves(state.wolfCount, state.wolfLevel); SFX.playWolfHowl(); }
        else SFX.playCoins();
        if (d.id === "lineage") entities.rescaleSheep();
        if (d.id === "respawn") entities.sheepSlots.forEach(s => { if (s.state === "respawning") s.respawnTimer = Math.min(s.respawnTimer, eco.respawnSeconds()); });
        break;
      case "order": SFX.playCoins(); ui.toast(`${d.order.client} recibe su encargo: +${fmt(d.order.gold)} de oro`, "gold"); break;
      case "orderLost": ui.toast(`Se acabó el plazo de ${d.order.client}. −3 de reputación`, "bad"); break;
      case "offer": if (d.order.urgent) ui.toast(`Encargo urgente de ${d.order.client} en el tablón`); break;
      case "eventStart":
        if (d.def.foes) { entities.spawnFoes(d.id, d.def.foes); SFX.playAlarm(); SFX.playBronzeBell(); } else if (d.id === "moon") SFX.playWolfHowl(); else SFX.playMetal();
        ui.banner(d.def.name, d.def.desc + (EV_GO[d.id] ? " " + EV_GO[d.id] : ""), 3.5); break;
      case "eventEnd":
        entities.clearFoes();
        if (d.def.foes) ui.toast(d.ok ? `${d.def.name}: peligro superado` : d.id === "moths" ? "Las polillas devoraron parte del almacén" : d.id === "vampires" ? "Los vampiros del alba infectaron el rebaño" : "Los lobos salvajes espantaron al rebaño", d.ok ? "gold" : "bad");
        break;
      case "hayLow": ui.toast("Queda poco heno en el comedero", "bad"); break;
      case "worn": ui.toast(`${eco.station[d.id].tiers[state.stations[d.id].tier - 1][0]}: muy gastada, repárala con E`, "bad"); break;
      case "stage": SFX.playLevelUp(); { const e = CFG.STAGES[d.stage - 1]; ui.banner(`${d.stage}. ${e.name}`, e.text, 8); } break;
      case "won": SFX.playLevelUp(); SFX.playWolfHowl(); showEnding(); break;
      case "thirstLow": SFX.playAlarm(); ui.toast("Sed crítica de sangre: bebe en el Pueblo (B) o tu paso decaerá", "bad"); break;
      case "villageOpen": SFX.playCoins(); ui.banner(`Día ${d.day} · Pueblo de Bușteni abierto`, state.blood.merchantDead ? "El pueblo está abierto. Las doncellas descansan libres." : state.blood.tier >= 1 ? "El Mercader te aguarda con tu Aguja de Oro. Abre el Libro (B) → Pueblo." : "El Pueblo abrió, pero aún no tienes la Aguja de Oro. Fórjala en el Árbol (B).", 7); break;
      case "bloodBuilt": entities.syncCows(state.blood.cows); SFX.playBuild(); ui.toast(`${d.node.name} desbloqueado en el Árbol de Sangre`, "level"); break;
      case "maidenBlood": ui.toast(`200 cm³ de sangre extraídos con la Aguja de Oro · Moral ${d.morality}%`, "bad"); break;
      case "merchantKilled": SFX.playLevelUp(); SFX.playWolfHowl(); ui.banner("El Mercader ha caído", `Liberaste a las doncellas de Bușteni. +40 Moral, +15 reputación y +${fmt(d.loot)} oro.`, 9); break;
    }
    if (["built", "perk", "upgrade", "order", "eventEnd", "stage", "won", "vampLevel"].includes(type)) saveTimer = Math.max(saveTimer, 13);
  }

  // ----------------------------------------------------------
  // Pausa, ratón y teclado
  // ----------------------------------------------------------
  let playing = false;          // false = portada o pausa
  let freeLook = false, everLocked = false; // si el navegador no permite capturar el ratón
  let mouseDown = false, cooldown = 0;
  const keys = {};
  const overlay = $("start-overlay");
  const introEl = $("intro-overlay");
  const PROLOGUE = [
    {
      kicker: "Prólogo · Altos de Prahova",
      title: "La campana de bronce",
      text: "En los altos de Prahova, la vida se mide en inviernos y cabezas de ganado. Drăgan era un pastor silencioso, curtido por la nieve y el humo de enebro. Su única riqueza era un rebaño de montaña, guiado por Miez, una oveja negra de campana gastada que siempre presentía las tormentas."
    },
    {
      kicker: "Prólogo · El bosque prohibido",
      title: "El Codru",
      text: "Una noche de luna nueva, Miez rompió el corral y huyó hacia el Codru, el bosque prohibido donde los árboles crecen torcidos hacia el suelo. Entre raíces oscuras, un strigoi moribundo desgarró la garganta de Drăgan — no para matarlo, sino para verter en él una sangre antigua que jamás se extingue."
    },
    {
      kicker: "Prólogo · El despertar",
      title: "Lana de penumbra",
      text: "Drăgan despertó en la penumbra de una cueva. El alba quemaba su piel y una sed implacable le taladraba el cráneo. Pero al fondo, balando en la sombra, seguía Miez: su lana ahora es densa, tibia y grisácea, capaz de absorber el calor del sol y ocultar el olor a sangre."
    },
    {
      kicker: "Acto I · El pastor de la sombra",
      title: "Domina la noche",
      text: "Con el vellón de tu primera esquila tejerás tu manto contra el alba. Los Cardadores del Alba y la Corte del Abeto ya miran hacia Prahova. Protege tu rebaño, alimenta a tu manada… y domina la noche."
    }
  ];
  let introIdx = -1, introPlayAfter = false, introManual = false, introSeen = false;
  // Puntos de cambio de escena proporcionales a la narración (4 actos)
  const INTRO_CUES = [0, 0.25, 0.53, 0.80];
  // Planos cinematográficos 3D para cada escena del Prólogo: [x, y, z, pitch, yaw]
  const INTRO_SHOTS = [
    [0, 3.6, 8, -0.08, 0.0],          // Escena 1: Corral de Prahova bajo la luna
    [-12, 4.4, -14, -0.06, 0.65],     // Escena 2: Bosque prohibido del Codru
    [-16, 3.2, 7, -0.05, 1.38],       // Escena 3: Guarida iluminada por braseros
    [13, 4.2, 12, -0.10, -0.78]       // Escena 4: Taller nocturno y mercado
  ];
  const introCam = { x: 0, y: 3.6, z: 8, pitch: -0.08, yaw: 0 };
  const introSlides = Array.from(introEl.querySelectorAll(".intro-slide"));
  function renderIntro() {
    const s = PROLOGUE[introIdx];
    introSlides.forEach((img, i) => {
      const on = i === introIdx;
      img.classList.remove("active");
      if (on) { void img.offsetWidth; img.classList.add("active"); }
    });
    $("intro-kicker").textContent = s.kicker;
    $("intro-title").textContent = s.title;
    $("intro-text").textContent = s.text;
    $("intro-dots").innerHTML = PROLOGUE.map((_, i) => `<i class="${i === introIdx ? "on" : i < introIdx ? "done" : ""}"></i>`).join("");
    $("btn-intro-next").textContent = introIdx === PROLOGUE.length - 1 ? (introPlayAfter ? "Entrar al valle" : "Cerrar") : "Continuar";
    const fill = $("intro-progress-fill");
    if (fill && introManual) fill.style.width = ((introIdx + 1) / PROLOGUE.length * 100) + "%";
    const st = introEl.querySelector(".intro-stage");
    st.classList.remove("fade-in"); void st.offsetWidth; st.classList.add("fade-in");
  }
  function openIntro(playAfter) {
    introIdx = 0; introPlayAfter = !!playAfter; introManual = false; introSeen = true;
    Object.assign(introCam, { x: INTRO_SHOTS[0][0], y: INTRO_SHOTS[0][1], z: INTRO_SHOTS[0][2], pitch: INTRO_SHOTS[0][3], yaw: INTRO_SHOTS[0][4] });
    const fill = $("intro-progress-fill"); if (fill) fill.style.width = "0%";
    overlay.classList.add("hidden");
    introEl.classList.remove("hidden");
    SFX.playMenuMusic();
    renderIntro();
    SFX.playNarration(
      (cur, dur) => {
        if (introIdx < 0 || !dur) return;
        const p = Math.min(1, cur / dur);
        if (fill && !introManual) fill.style.width = (p * 100).toFixed(1) + "%";
        if (introManual) return;
        let target = 0;
        for (let i = 0; i < INTRO_CUES.length; i++) if (p >= INTRO_CUES[i]) target = i;
        if (target > introIdx) { introIdx = target; renderIntro(); }
      },
      () => {
        if (fill) fill.style.width = "100%";
        if (introIdx >= 0 && introIdx < PROLOGUE.length - 1) { introIdx = PROLOGUE.length - 1; renderIntro(); }
      }
    );
  }
  function closeIntro() {
    introIdx = -1;
    SFX.stopNarration();
    introEl.classList.add("hidden");
    if (introPlayAfter) resumeNow();
    else overlay.classList.remove("hidden");
  }
  function nextIntro() {
    if (introIdx < 0) return;
    introManual = true;
    if (introIdx < PROLOGUE.length - 1) { introIdx++; renderIntro(); }
    else closeIntro();
  }
  $("btn-intro-next").addEventListener("click", nextIntro);
  $("btn-intro-skip").addEventListener("click", closeIntro);
  $("btn-prologue").addEventListener("click", () => openIntro(false));

  // 3 Finales según la Moral (0..100) al completar El Manto
  function showEnding() {
    const m = Math.round(state.blood.morality);
    const end = m >= 75
      ? { kicker: "Final Redentor · Moral " + m + "%", title: "La Última Esquila", text: "Para romper la maldición, Drăgan sacrifica su propia sangre en el telar sagrado y entrega el resto del hato a Ruxandra para que lo guíe al sur. Cuando el sol rompe las montañas de Prahova, Drăgan se deshace en un puñado de lana gris que el viento lleva por el valle." }
      : m <= 34
      ? { kicker: "Final Oscuro · Moral " + m + "%", title: "El Señor del Vellón", text: "Drăgan devora el linaje de la Corte del Abeto y somete a los Cardadores del Alba. Su rebaño se convierte en un ejército de bestias cubiertas de sombra, y Prahova cae bajo una noche perpetua." }
      : { kicker: "Final Equilibrado · Moral " + m + "%", title: "El Pastor de Ceniza", text: "Drăgan derrota a Mircea Cantacuzino y sella la Cueva del Hato. Permanece en el valle como una leyenda rural: un fantasma de lana gris que protege los hatos perdidos y nunca entra en las tabernas." };
    $("end-kicker").textContent = end.kicker;
    $("end-title").textContent = end.title;
    $("end-text").textContent = end.text;
    $("end-stats").innerHTML = `<span>Tiempo <b>${window.GameUI.hours(state.wonAt || state.stats.playTime)}</b></span><span>Esquiladas <b>${fmt(state.stats.sheepSheared)}</b></span><span>Rituales <b>${state.stats.rituals || 0}</b></span><span>Doncellas <b>${state.blood.maidensFreed ? "Libres" : "Cautivas"}</b></span>`;
    mouseDown = false; clearKeys();
    if (document.pointerLockElement) document.exitPointerLock();
    $("ending-overlay").classList.remove("hidden");
  }
  $("btn-end-close").addEventListener("click", () => { $("ending-overlay").classList.add("hidden"); if (playing) lock(); });

  let newGameArmed = false, newGameTimer = 0;
  function resetNewGameBtn() {
    newGameArmed = false; clearTimeout(newGameTimer);
    const ng = $("btn-new-game");
    if (ng) { ng.textContent = "Nueva partida"; ng.classList.remove("confirm-danger"); }
  }
  $("btn-new-game").addEventListener("click", () => {
    const ng = $("btn-new-game");
    if (!newGameArmed) {
      newGameArmed = true;
      ng.textContent = "¿Confirmar nueva partida?";
      ng.classList.add("confirm-danger");
      clearTimeout(newGameTimer);
      newGameTimer = setTimeout(resetNewGameBtn, 3500);
      return;
    }
    resetNewGameBtn();
    Save.reset(window.Economy.newState());
  });

  function describeStart() {
    resetNewGameBtn();
    const t = $("start-status"), b = $("btn-play"), ng = $("btn-new-game");
    const hasSave = !!(started || loaded.state);
    if (ng) ng.classList.toggle("hidden", !hasSave);
    if (started) { t.textContent = `En pausa · Etapa ${state.stage}: ${CFG.STAGES[state.stage - 1].name}`; b.textContent = "Continuar"; return; }
    if (!loaded.state) { t.textContent = (loaded.from === "damaged" ? "La partida guardada estaba dañada.\n" : "") + "Prahova cae en sombra. Protege el rebaño de Drăgan, alimenta a la manada y teje la noche."; b.textContent = "Nueva partida"; return; }
    b.textContent = "Continuar";
    t.textContent = `Etapa ${state.stage}: ${CFG.STAGES[state.stage - 1].name} · ${window.GameUI.hours(state.stats.playTime)} jugadas`
      + (loaded.from === "backup" ? "\nRecuperada del respaldo automático." : loaded.from === "v1" ? "\nPartida anterior convertida." : "");
  }
  function lock() {
    if (freeLook) return;
    try { const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(lockFailed); } catch (e) { lockFailed(); }
  }
  function lockFailed() { if (!everLocked) freeLook = true; else ui.toast("Haz clic para volver a mirar"); }
  function resumeNow() {
    overlay.classList.add("hidden"); $("hud").classList.remove("hidden");
    playing = true; SFX.playGameMusic();
    if (!started) {
      started = true;
      if (!loaded.state || loaded.from === "v1") ui.banner("Acto I · El pastor de la sombra", "Desgarra ovejas en el Corral, llévalas a la Guarida y levanta tu Taller.", 6);
      autosave();
    }
    lock();
  }
  function resume() {
    // Arranca siempre con la cinemática introductoria al entrar por primera vez en la sesión (saltable con Esc o botón Saltar)
    if (!started && !introSeen) { openIntro(true); return; }
    resumeNow();
  }
  function pause() { playing = false; SFX.playMenuMusic(); mouseDown = false; clearKeys(); overlay.classList.remove("hidden"); describeStart(); autosave(); }
  const clearKeys = () => { for (const k in keys) keys[k] = false; };
  function openBook(tab, focus) {
    mouseDown = false; clearKeys();
    SFX.playMenuMusic();
    ui.show(tab, focus);
    if (document.pointerLockElement) document.exitPointerLock();
  }
  function closeBook() { ui.hide(); if (playing) { SFX.playGameMusic(); lock(); } }

  $("btn-play").addEventListener("click", resume);
  $("btn-saves").addEventListener("click", () => openBook("save"));
  $("btn-close-book").addEventListener("click", closeBook);
  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement) everLocked = true;
    else if (playing && !ui.isOpen()) pause();
  });
  document.addEventListener("pointerlockerror", lockFailed);
  const looking = () => playing && !ui.isOpen() && (freeLook || document.pointerLockElement === renderer.domElement);
  document.addEventListener("mousemove", e => {
    if (!looking()) return;
    player.yaw -= e.movementX * 0.0022;
    player.pitch = Math.max(-1.42, Math.min(1.42, player.pitch - e.movementY * 0.0022));
  });
  document.addEventListener("contextmenu", e => { if (playing && !ui.isOpen()) e.preventDefault(); });
  document.addEventListener("mousedown", e => {
    if (!playing || ui.isOpen()) return;
    if (e.button === 2) {
      e.preventDefault();
      if (!looking()) { lock(); return; }
      interact();
      return;
    }
    if (e.button !== 0) return;
    if (!looking()) { lock(); return; }
    mouseDown = true; trySlash();
  });
  document.addEventListener("mouseup", e => { if (e.button === 0) mouseDown = false; });
  window.addEventListener("blur", () => { mouseDown = false; clearKeys(); });
  document.addEventListener("keydown", e => {
    if (introIdx >= 0) {
      if (e.code === "Escape") { e.preventDefault(); closeIntro(); }
      else if (e.code === "Space" || e.code === "Enter" || e.code === "ArrowRight") { e.preventDefault(); nextIntro(); }
      return;
    }
    if (ui.isOpen()) { if (e.code === "KeyB" || e.code === "Escape") { e.preventDefault(); closeBook(); } return; }
    if (!playing) return;
    keys[e.code] = true;
    if (e.code === "Space" || e.code === "Tab") e.preventDefault();
    if (e.repeat) return;
    if (e.code === "KeyB" || e.code === "Tab") openBook();
    else if (e.code === "KeyE") interact();
    else if (e.code === "KeyG") manualSave();
    else if (e.code === "Escape" && freeLook) pause();
  });
  document.addEventListener("keyup", e => { keys[e.code] = false; });
  window.addEventListener("resize", () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); view.resize(); });

  // ----------------------------------------------------------
  // Zarpazos
  // ----------------------------------------------------------
  const fwd = new THREE.Vector3(), tmp = new THREE.Vector3();
  function aim(maxDist, cone, list, posOf) {
    fwd.set(0, 0, -1).applyEuler(camera.rotation);
    let best = null, score = Infinity;
    for (const x of list) {
      const p = posOf(x);
      if (!p) continue;
      tmp.copy(p).sub(player.pos);
      const d = tmp.length();
      if (d > maxDist) continue;
      const dot = fwd.dot(tmp.normalize());
      if (dot > cone && d * (1.2 - dot) < score) { score = d * (1.2 - dot); best = x; }
    }
    return best;
  }
  const at = new THREE.Vector3();
  const lookSheep = d => aim(d, 0.78, entities.sheepSlots, s => s.state === "respawning" ? null : at.copy(s.meshData.group.position).setY(s.meshData.group.position.y + 0.9));
  const lookMiez = d => aim(d, 0.80, [entities.miez], m => at.copy(m.meshData.group.position).setY(0.95));
  const lookFoe = d => aim(d, 0.74, entities.foes, f => at.copy(f.group.position).setY(f.kind === "moths" ? f.group.position.y : 0.9));
  const lookNode = d => aim(d, 0.72, entities.nodes, n => at.set(n.def.x, 0.8, n.def.z));
  const lookStation = d => aim(d, 0.7, CFG.STATIONS, m => at.set(m.pos.x, 1.4, m.pos.z));

  const floats = $("floating-texts"), flash = $("blood-flash-overlay"), cross = $("crosshair");
  function floatText(text, crit, color) {
    if (floats.children.length > 14) floats.firstChild.remove();
    const el = document.createElement("div");
    el.className = "float-dmg" + (crit ? " crit" : ""); el.textContent = text; el.style.color = color;
    el.style.left = `calc(50% + ${(Math.random() - 0.5) * 90}px)`; el.style.top = `calc(46% + ${(Math.random() - 0.5) * 45}px)`;
    floats.appendChild(el); setTimeout(() => el.remove(), 760);
  }
  function flashBlood(v) { flash.style.opacity = v; setTimeout(() => { flash.style.opacity = 0; }, 110); }
  function hitMark(crit) {
    cross.classList.remove("hit", "crit");
    void cross.offsetWidth;
    cross.classList.add("hit");
    if (crit) cross.classList.add("crit");
    setTimeout(() => cross.classList.remove("hit", "crit"), crit ? 140 : 95);
  }

  let blockedMsg = 0;
  function trySlash() {
    if (cooldown > 0) return;
    const aps = eco.attacksPerSecond();
    cooldown = 1 / aps;
    hands.triggerSlash(aps / 4.5);
    SFX.playSlash(state.clawLevel >= 5);
    state.stats.slashes++;

    const crit = Math.random() < eco.critChance();
    let dmg = eco.damage();
    if (crit) { dmg = Math.round(dmg * eco.vamp().critMult); }

    const foe = lookFoe(4.8);
    if (foe) {
      foe.hp -= dmg; foe.hit = 0.1; hitMark(crit); SFX.playBloodHit(crit);
      floatText(fmt(dmg), crit, "#ffcf8a");
      if (foe.kind === "raid" || foe.kind === "vampires") entities.spawnBloodBurst(foe.group.position.clone().setY(1), 7);
      if (foe.hp <= 0) { entities.killFoe(foe); eco.foeKilled(); }
      return;
    }

    const target = lookSheep(4.6);
    if (target) {
      if (target.state !== "alive") return;
      if (crit) state.stats.crits++;
      const type = target.typeCfg, pos = target.meshData.group.position.clone(); pos.y += 0.95;
      const r = eco.hitSheep(target, dmg, crit);
      entities.spawnBloodBurst(pos, crit ? 14 : 7, crit ? 4.2 : 2.8);
      entities.spawnWoolBurst(pos, type.woolColor, crit ? 8 : 4);
      SFX.playBloodHit(crit);
      if (Math.random() < 0.28) SFX.playSheepBleat(type.id);
      flashBlood(crit ? 0.6 : 0.28); hitMark(crit);
      floatText(fmt(dmg), crit, type.id === "black" ? "#d580ff" : type.id === "lunar" ? "#cfe4ff" : "#ff6b7c");
      if (r.done) {
        target.state = "sheared"; target.collect = 0;
        entities.refreshLook(target);
        entities.spawnBloodBurst(pos, 20, 4.5);
        ui.toast(eco.has("pack_call") ? `${type.name} esquilada: la manada va a por ella` : `${type.name} esquilada. Recógela con E o clic derecho`);
      } else if (entities.reactToHit(target, player.pos) === "charge") SFX.playSheepBleat("black");
      return;
    }

    const node = lookNode(4.2);
    if (node) {
      const i = entities.nodes.indexOf(node), r = eco.hitNode(i, dmg), mat = CFG.MATERIALS[node.def.mat];
      if (r.blocked === "claw") { if (performance.now() - blockedMsg > 2500) { blockedMsg = performance.now(); ui.toast(`Necesitas ${CFG.CLAWS[r.need - 1].name} para extraer ${mat.name.toLowerCase()}`, "bad"); } SFX.playMetal(); return; }
      if (r.blocked) return;
      node.shake = 0.2; hitMark(crit); (node.def.mat === "wood" ? SFX.playWood : SFX.playMetal)();
      entities.spawnWoolBurst(new THREE.Vector3(node.def.x, 1, node.def.z), mat.color, r.got ? 14 : 3);
      floatText(fmt(dmg), crit, mat.css);
      if (r.got) ui.toast(`+${r.got} de ${mat.name.toLowerCase()}`, "gold");
      return;
    }

    const st = lookStation(4.2);
    if (st && eco.boost(st.id)) {
      hitMark(); SFX.playWood();
      entities.spawnGoldBurst(new THREE.Vector3(st.pos.x, 1.6, st.pos.z), 2);
    }
  }

  // ----------------------------------------------------------
  // Interacción con E
  // ----------------------------------------------------------
  function currentAction() {
    const P = player.pos;
    if (!player.carrying) {
      let best = null, min = 4.2;
      for (const s of entities.sheepSlots) {
        if ((s.state === "sheared" || s.infected) && s.meshData) {
          const d = P.distanceTo(s.meshData.group.position);
          if (d < min) { min = d; best = s; }
        }
      }
      if (best) return { type: "pickup", sheep: best, label: best.infected ? `Recoger ${best.typeCfg.name.toLowerCase()} INFECTADA (para ritual)` : `Recoger ${best.typeCfg.name.toLowerCase()}` };
    }
    if (dist(CFG.TROUGH) < 3.4 && state.hay < 0.95) return { type: "hay", label: `Llenar el comedero (${fmt(eco.hayCost())} de oro)` };
    if (dist(CFG.ZONES.wolves) < CFG.ZONES.wolves.radius) {
      if (player.carrying && player.carryingInfected) return { type: "sacrifice", label: "Realizar Ritual de Sacrificio a los Dioses" };
      return player.carrying ? { type: "feed", label: "Entregar la oveja a la manada" } : { type: "wolves", label: "Ver la manada" };
    }
    if (dist(CFG.ZONES.textile) < CFG.ZONES.textile.radius) {
      const wool = eco.total(state.sack);
      if (wool >= 1) return { type: "unload", label: `Descargar ${fmt(wool)} de lana` };
      const near = CFG.STATIONS.map(d => [d, Math.hypot(P.x - d.pos.x, P.z - d.pos.z)]).sort((a, b) => a[1] - b[1])[0];
      if (near[1] < 3.6) {
        const d = near[0], st = state.stations[d.id];
        if (st.tier && d.from && st.cond < 75) { const c = eco.repairCost(d.id); return { type: "repair", id: d.id, label: `Reparar ${d.tiers[st.tier - 1][0].toLowerCase()} (${fmt(c.gold)} de oro)` }; }
        return { type: "station", id: d.id, label: st.tier ? d.tiers[st.tier - 1][0] : `Construir: ${d.name.toLowerCase()}` };
      }
      return { type: "store", label: "Abrir el almacén" };
    }
    if (dist(CFG.ZONES.market) < CFG.ZONES.market.radius) return state.orders.some(eco.orderReady) ? { type: "orders", label: "Entregar encargos" } : { type: "market", label: "Abrir el mercado" };
    return null;
  }
  function interact() {
    const a = currentAction();
    if (!a) return;
    switch (a.type) {
      case "pickup": setCarrying(a.sheep.typeCfg, !!a.sheep.infected); entities.removeSheep(a.sheep); SFX.playSheepBleat(a.sheep.typeCfg.id); if (player.carryingInfected) ui.toast("Oveja infectada: llévala al Altar en la Guarida para el ritual de sacrificio", "bad"); break;
      case "hay": { const r = eco.fillTrough(); if (r.ok) { SFX.playWood(); ui.toast("Comedero lleno", "gold"); } else ui.toast(r.why, "bad"); break; }
      case "sacrifice": {
        const r = eco.sacrificeSheep(player.carrying); setCarrying(null);
        entities.triggerRitualVFX(); SFX.playLevelUp(); SFX.playWolfHowl();
        ui.toast(`Ritual cumplido: plaga purificada · +${fmt(r.gold)} oro, +${fmt(r.xp)} EXP, +12% bienestar`, "level"); break;
      }
      case "feed": {
        const r = eco.feedWolves(player.carrying); setCarrying(null);
        entities.triggerWolfFeast(); SFX.playWolfHowl();
        ui.toast(`La manada devora la oveja: +${fmt(r.xp)} de experiencia, +${fmt(r.gold)} de oro, +${r.bone} de hueso`, "gold"); break;
      }
      case "unload": { const n = eco.unloadSack(); SFX.playWood(); ui.toast(state.stations.card.tier ? `${fmt(n)} de lana al almacén` : `${fmt(n)} de lana al almacén. Véndela o construye un cardador`); break; }
      case "repair": if (!eco.repair(a.id)) ui.toast("No tienes suficiente oro para reparar", "bad"); break;
      case "station": openBook("tree", a.id); break;
      case "store": openBook("store"); break;
      case "wolves": openBook("wolves"); break;
      case "orders": openBook("orders"); break;
      case "market": openBook("claws"); break;
    }
  }

  // ----------------------------------------------------------
  // HUD
  // ----------------------------------------------------------
  let hudTimer = 0, bookTimer = 0, stageTimer = 0;
  function drawTarget() {
    const T = $("target-hud");
    let name = "", ratio = 0, sub = "";
    const foe = lookFoe(7), miezHit = !foe && lookMiez(6), sheep = !foe && !miezHit && lookSheep(6.5), node = !foe && !miezHit && !sheep && lookNode(5), st = !foe && !miezHit && !sheep && !node && lookStation(4.2);
    if (foe) { name = foe.kind === "moths" ? "Polilla" : foe.kind === "vampires" ? "Vampiro del Alba" : "Lobo salvaje"; ratio = foe.hp / foe.maxHp; sub = fmt(foe.hp); }
    else if (miezHit) { name = "Miez · Campana de bronce"; ratio = 1; sub = "Tu compañera eterna · Presiente la tormenta"; }
    else if (sheep && (sheep.state === "alive" || sheep.infected)) { name = sheep.typeCfg.name + (sheep.infected ? " · INFECTADA" : ""); ratio = sheep.hp / sheep.maxHp; sub = sheep.infected ? "Recógela (E) para el Ritual" : `${fmt(sheep.hp)} / ${fmt(sheep.maxHp)}`; }
    else if (node) { const i = entities.nodes.indexOf(node), n = state.nodes[i], m = CFG.MATERIALS[node.def.mat]; name = m.name; ratio = n.t > 0 ? 0 : (n.hp || m.hp) / m.hp; sub = n.t > 0 ? `Vuelve en ${window.GameUI.clock(n.t)}` : state.clawLevel < m.claw ? `Requiere garra de nivel ${m.claw}` : fmt(n.hp || m.hp); }
    else if (st && st.from && state.stations[st.id].tier) { const x = state.stations[st.id]; name = st.tiers[x.tier - 1][0]; ratio = x.cond / 100; sub = x.boost > 0 ? `Impulsada ${Math.ceil(x.boost)} s` : x.busy ? "Golpéala para acelerarla" : x.on ? "Sin material" : "Detenida"; }
    T.classList.toggle("hidden", !name);
    if (name) { $("target-name").textContent = name; $("target-bar-fill").style.width = Math.max(0, ratio) * 100 + "%"; $("target-hp").textContent = sub; }
  }
  function drawHud() {
    let alive = 0, sheared = 0, infected = 0, next = Infinity, zone = "Valle de Prahova", bd = Infinity;
    for (const s of entities.sheepSlots) {
      if (s.state === "respawning") next = Math.min(next, s.respawnTimer);
      else { alive++; if (s.state === "sheared") sheared++; if (s.infected) infected++; }
    }
    const ways = [];
    for (const k in CFG.ZONES) { const z = CFG.ZONES[k], d = dist(z); ways.push([{ corral: "Corral", wolves: "Guarida", textile: "Taller", market: "Mercado" }[k], d]); if (d < z.radius && d < bd) { bd = d; zone = { corral: "Corral", wolves: "Guarida de lobos", textile: "Taller", market: "Mercado de sangre" }[k]; } }
    ui.hud({ alive, sheared, infected, carrying: !!player.carrying, carryingInfected: player.carryingInfected, next, zone, ways });
    const ch = $("carry-hud");
    ch.classList.toggle("hidden", !player.carrying);
    ch.classList.toggle("plague", player.carryingInfected);
    if (player.carrying) {
      $("carry-title").textContent = player.carryingInfected ? `${player.carrying.name} INFECTADA` : `${player.carrying.name} a cuestas`;
      ch.querySelector("span").textContent = player.carryingInfected ? "Llévala al Altar (Guarida) y pulsa E para sacrificarla a los dioses" : "Acércate a la Guarida para alimentar a la manada";
    }
    const a = currentAction();
    $("interact-prompt").classList.toggle("hidden", !a || ui.isOpen());
    if (a) $("interact-text").textContent = a.label;
  }

  // ----------------------------------------------------------
  // Bucle principal
  // ----------------------------------------------------------
  const clock = new THREE.Clock(), dir = new THREE.Vector3();
  function step(dt, elapsed) {
    let moving = false, sprint = false;
    if (looking()) {
      sprint = !!(keys.ShiftLeft || keys.ShiftRight);
      const speed = eco.vamp().moveSpeed * (sprint ? 1.52 : 1) * (state.blood.thirst < 20 ? 0.84 : 1);
      const f = ((keys.KeyW || keys.ArrowUp) ? 1 : 0) - ((keys.KeyS || keys.ArrowDown) ? 1 : 0);
      const r = ((keys.KeyD || keys.ArrowRight) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft) ? 1 : 0);
      if (f || r) {
        dir.set(-Math.sin(player.yaw) * f + Math.cos(player.yaw) * r, 0, -Math.cos(player.yaw) * f - Math.sin(player.yaw) * r).normalize();
        player.pos.addScaledVector(dir, speed * dt); moving = true;
      }
      if (keys.Space && player.onGround) { player.velY = 6.8; player.onGround = false; }
      if (cooldown > 0) cooldown -= dt;
      if (mouseDown && cooldown <= 0) trySlash();
    }
    player.velY -= 18 * dt; player.pos.y += player.velY * dt;
    if (player.pos.y <= 1.75) { player.pos.y = 1.75; player.velY = 0; player.onGround = true; }
    player.pos.addScaledVector(player.push, dt); player.push.multiplyScalar(Math.max(0, 1 - dt * 6));
    // las máquinas son sólidas
    for (const d of CFG.STATIONS) { const x = player.pos.x - d.pos.x, z = player.pos.z - d.pos.z, l = Math.hypot(x, z); if (l < 1.95 && l > 0.001) { player.pos.x = d.pos.x + x / l * 1.95; player.pos.z = d.pos.z + z / l * 1.95; } }
    // muros y mostradores: se sale por el lado más cercano; postes, estatuas y barriles son redondos
    for (const [cx, cz, hw, hd] of world.walls) {
      const x = player.pos.x - cx, z = player.pos.z - cz, ox = hw + 0.4 - Math.abs(x), oz = hd + 0.4 - Math.abs(z);
      if (ox > 0 && oz > 0) { if (ox < oz) player.pos.x += ox * (x < 0 ? -1 : 1); else player.pos.z += oz * (z < 0 ? -1 : 1); }
    }
    for (const [cx, cz, r] of world.posts) { const x = player.pos.x - cx, z = player.pos.z - cz, l = Math.hypot(x, z), m = r + 0.3; if (l < m && l > 0.001) { player.pos.x = cx + x / l * m; player.pos.z = cz + z / l * m; } }
    player.pos.x = Math.max(-42, Math.min(42, player.pos.x)); player.pos.z = Math.max(-38, Math.min(38, player.pos.z));

    eco.tick(dt);
    const out = entities.update(dt, elapsed, player.pos);
    if (out.shove) { player.push.set(out.shove.x * 13, 0, out.shove.z * 13); player.velY = 3; player.onGround = false; flashBlood(0.7); SFX.playBloodHit(true); }
    for (const s of out.collected) {
      const r = eco.feedWolves(s.typeCfg, true);
      entities.removeSheep(s); entities.triggerWolfFeast();
      ui.toast(`La manada recoge la oveja: +${fmt(r.gold)} de oro`, "gold");
    }
    hands.update(dt, moving, sprint);

    // Entrega automática al entrar en zona: ovejas sanas alimentan lobos; ovejas infectadas requieren Ritual manual en el Altar
    if (player.carrying && !player.carryingInfected && dist(CFG.ZONES.wolves) < CFG.ZONES.wolves.radius) {
      const r = eco.feedWolves(player.carrying); setCarrying(null);
      entities.triggerWolfFeast(); SFX.playWolfHowl();
      ui.toast(`Manada alimentada (defensa activa): +${fmt(r.xp)} EXP, +${fmt(r.gold)} oro, +${r.bone} hueso`, "gold");
    }
    if (out.infected.length) { SFX.playBronzeBell(); SFX.playAlarm(); ui.toast("🔔 La campana de Miez resuena: ¡oveja infectada! Recógela (E) para el Ritual", "bad"); }
    if (out.spread > 0) { ui.toast("¡La plaga se propaga por el corral! Sacrifica las ovejas infectadas en el Altar", "bad"); }
    for (const v of out.wolfKills) { entities.killFoe(v); eco.foeKilled(); SFX.playWolfHowl(); ui.toast("¡Tu manada destruyó a un Vampiro del Alba!", "gold"); }
    if (eco.total(state.sack) >= 1 && dist(CFG.ZONES.textile) < CFG.ZONES.textile.radius) {
      const n = eco.unloadSack(); SFX.playWood();
      ui.toast(state.stations.card.tier ? `${fmt(n)} de lana descargada en el taller` : `${fmt(n)} de lana en el almacén. Véndela o construye un cardador`);
    }

    if ((stageTimer += dt) > 1) { stageTimer = 0; eco.advanceStage(); }
    if ((saveTimer += dt) > 15 && !otherTab && !autosave()) ui.saveChip(false);
    if ((hudTimer += dt) > 0.12) { hudTimer = 0; drawHud(); }
    if (ui.isOpen()) { if ((bookTimer += dt) > 0.4 && !ui.busy()) { bookTimer = 0; ui.render(); } }
    else { drawTarget(); ui.compass(player.pos, player.yaw, CFG.ZONES); }
  }

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.1), elapsed = clock.elapsedTime;
    if (playing) step(dt, elapsed);
    if (introIdx >= 0) {
      const sh = INTRO_SHOTS[introIdx] || INTRO_SHOTS[0], k = Math.min(1, dt * 1.4);
      introCam.x += (sh[0] - introCam.x) * k; introCam.y += (sh[1] - introCam.y) * k; introCam.z += (sh[2] - introCam.z) * k;
      introCam.pitch += (sh[3] - introCam.pitch) * k; introCam.yaw += (sh[4] - introCam.yaw) * k;
      camera.position.set(introCam.x + Math.sin(elapsed * 0.22) * 1.4, introCam.y + Math.sin(elapsed * 0.17) * 0.25, introCam.z + Math.cos(elapsed * 0.18) * 1.1);
      camera.rotation.set(introCam.pitch, introCam.yaw + Math.sin(elapsed * 0.14) * 0.08, 0);
    } else if (playing || started) { camera.position.copy(player.pos); camera.rotation.set(player.pitch, player.yaw, 0); }
    else { camera.position.set(-9 + Math.sin(elapsed * 0.1) * 2, 3.1, 11); camera.rotation.set(-0.02, -0.42 + Math.sin(elapsed * 0.07) * 0.08, 0); } // vista de portada
    camera.children.forEach(c => { c.visible = started && introIdx < 0; }); // sin manos en portada ni cinemática
    const hasPlague = player.carryingInfected || entities.sheepSlots.some(s => s.state !== "respawning" && s.infected);
    const mood = state.event ? state.event.id : hasPlague ? "plague" : "none";
    world.update(dt, elapsed, mood, state.hay, camera);
    view.render(dt);
  }
  describeStart();
  SFX.playMenuMusic();
  frame();

  window.LEYDER = { hands, eco, state, player, entities, renderer, view, camera, scene }; // acceso para pruebas desde la consola
  }

  // Portada de carga: los recursos son locales, tarda unos segundos
  const status = document.getElementById("start-status"), play = document.getElementById("btn-play"), slots = document.getElementById("btn-saves"), newBtn = document.getElementById("btn-new-game"), proBtn = document.getElementById("btn-prologue"), label = play.textContent;
  play.disabled = slots.disabled = newBtn.disabled = proBtn.disabled = true; play.textContent = "Cargando";
  window.Assets.load(p => { status.textContent = `Preparando el valle: ${Math.round(p * 100)} %`; document.getElementById("load-fill").style.width = p * 100 + "%"; })
    .then(() => { play.disabled = slots.disabled = newBtn.disabled = proBtn.disabled = false; play.textContent = label; boot(); document.body.classList.add("ready"); })
    .catch(err => { console.error(err); status.textContent = "No se pudo cargar el juego. Comprueba que la carpeta assets está junto a index.html."; play.textContent = "Reintentar"; play.disabled = false; play.onclick = () => location.reload(); });
})();
