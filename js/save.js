// ============================================================
// SANGRE Y LANA — Guardado de partida
// Automático (con copia de respaldo) + 3 ranuras manuales + archivo.
// ============================================================
window.SaveSystem = (function () {
  const PREFIX = "sangre_y_lana_v2_";
  const AUTO = "auto", BACKUP = "auto_backup", SLOTS = ["slot1", "slot2", "slot3"];
  const V1_KEY = "sangre_y_lana_save_v1";
  let blocked = false; // evita que un autoguardado pise la partida mientras se recarga la página

  const store = (() => {
    try { const k = PREFIX + "probe"; localStorage.setItem(k, "1"); localStorage.removeItem(k); return localStorage; }
    catch (e) { return null; }
  })();

  function checksum(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(16);
  }
  function pack(state) {
    const data = JSON.stringify(state);
    return JSON.stringify({ game: "sangre-y-lana", version: window.Economy.STATE_VERSION, savedAt: Date.now(), sum: checksum(data), data });
  }
  function unpack(text) {
    const box = JSON.parse(text);
    if (box.game !== "sangre-y-lana" || typeof box.data !== "string") throw new Error("El archivo no es una partida de Sangre y Lana.");
    if (checksum(box.data) !== box.sum) throw new Error("La partida está dañada.");
    if (box.version > window.Economy.STATE_VERSION) throw new Error("La partida es de una versión más nueva del juego.");
    return { savedAt: box.savedAt, state: window.Economy.hydrate(JSON.parse(box.data)) };
  }
  function read(slot) {
    if (!store) return null;
    const raw = store.getItem(PREFIX + slot);
    if (!raw) return null;
    try { return unpack(raw); } catch (e) { console.warn("Guardado ilegible:", slot, e); return { error: e.message }; }
  }

  let lastBackup = 0;
  function write(slot, state) {
    if (!store || blocked) return false;
    try {
      const key = PREFIX + slot;
      if (slot === AUTO && Date.now() - lastBackup > 300000) { // respaldo cada 5 min
        const prev = store.getItem(key);
        if (prev && !(read(AUTO) || {}).error) store.setItem(PREFIX + BACKUP, prev);
        lastBackup = Date.now();
      }
      store.setItem(key, pack(state));
      return true;
    } catch (e) { console.warn("No se pudo guardar:", e); return false; }
  }

  function loadLatest() {
    const auto = read(AUTO);
    if (auto && !auto.error) return { state: auto.state, from: "auto", savedAt: auto.savedAt };
    const back = read(BACKUP);
    if (back && !back.error) return { state: back.state, from: "backup", savedAt: back.savedAt };
    if (auto && auto.error) return { state: null, from: "damaged" };
    try {
      const old = store && store.getItem(V1_KEY);
      if (old) return { state: window.Economy.migrateV1(JSON.parse(old)), from: "v1" };
    } catch (e) { console.warn("No se pudo convertir la partida antigua:", e); }
    return { state: null, from: "new" };
  }

  // Deja una partida como la activa y recarga: así todo se reconstruye desde el estado guardado
  function activate(state) {
    if (!write(AUTO, state)) return false;
    blocked = true; location.reload();
    return true;
  }
  function reset(newState) {
    if (!store) { location.reload(); return; }
    const prev = store.getItem(PREFIX + AUTO);
    if (prev) store.setItem(PREFIX + BACKUP, prev);
    lastBackup = Date.now();
    write(AUTO, newState);
    blocked = true; location.reload();
  }
  function exportFile(state) {
    const url = URL.createObjectURL(new Blob([pack(state)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url; a.download = `sangre-y-lana-etapa${state.stage}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  return { available: !!store, SLOTS, AUTO, BACKUP, read, write, loadLatest, activate, reset, exportFile, unpack };
})();
