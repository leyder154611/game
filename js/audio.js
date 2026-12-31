// ============================================================
// SANGRE Y LANA — Audio Procedural (Web Audio API)
// ============================================================

window.SoundFX = (function () {
  let ctx = null, master = null;
  let volume = 0.8;
  try { const v = parseFloat(localStorage.getItem("sangre_y_lana_volumen")); if (v >= 0 && v <= 1) volume = v; } catch (e) {}

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
        master = ctx.createGain();
        master.gain.value = volume;
        master.connect(ctx.destination);
      }
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume();
    }
    return ctx;
  }

  function playSlash(heavy = false) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;

    // White noise swoosh
    const bufferSize = c.sampleRate * 0.13;
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = c.createBufferSource();
    noise.buffer = buffer;

    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(heavy ? 650 : 1200, now);
    filter.frequency.exponentialRampToValueAtTime(heavy ? 180 : 320, now + 0.12);
    filter.Q.value = 1.6;

    const gain = c.createGain();
    gain.gain.setValueAtTime(heavy ? 0.28 : 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    noise.start(now);
  }

  function playBloodHit(crit = false) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;

    // Wet thud + squelch
    const osc = c.createOscillator();
    osc.type = crit ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(crit ? 220 : 150, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);

    const gain = c.createGain();
    gain.gain.setValueAtTime(crit ? 0.34 : 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  function playSheepBleat(type = "white") {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const baseFreq = type === "black" ? 190 : type === "red" ? 255 : 320;

    const osc = c.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.linearRampToValueAtTime(baseFreq * 0.85, now + 0.22);

    // Vibrato
    const lfo = c.createOscillator();
    lfo.frequency.value = 26;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 18;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 950;

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(master);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.25);
    lfo.stop(now + 0.25);
  }

  function playWolfHowl() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;

    const osc = c.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.28);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.72);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.76);
  }

  function playCoins() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    [980, 1320, 1760].forEach((freq, idx) => {
      const osc = c.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);

      const gain = c.createGain();
      gain.gain.setValueAtTime(0.12, now + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.18);

      osc.connect(gain);
      gain.connect(master);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.19);
    });
  }

  function playLevelUp() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    [220, 277.18, 329.63, 440, 554.37].forEach((freq, idx) => {
      const osc = c.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);

      const filter = c.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 1400;

      const gain = c.createGain();
      gain.gain.setValueAtTime(0.11, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.65);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.66);
    });
  }

  // Música de fondo con transición suave: Counting Coffins en menús, DUBMETANGO durante la partida
  const MUSIC_LEVEL = 0.45;
  const tracks = {
    menu: new Audio("Counting%20Coffins.mp3"),
    game: new Audio("DUBMETANGO.mp3")
  };
  Object.values(tracks).forEach(t => { t.loop = true; t.preload = "auto"; t.volume = 0; });
  const narration = new Audio("NARRACION.mp3");
  narration.preload = "auto"; narration.loop = false;
  let narrating = false;
  const music = tracks.game;
  const fades = { menu: 0, game: 0 };
  let activeMode = null; // "menu" | "game"
  let fadeRaf = 0, lastFadeTs = 0;

  function applyVolumes() {
    const cap = Math.min(1, volume * MUSIC_LEVEL * (narrating ? 0.25 : 1));
    tracks.menu.volume = Math.max(0, Math.min(1, cap * fades.menu));
    tracks.game.volume = Math.max(0, Math.min(1, cap * fades.game));
    narration.volume = Math.max(0, Math.min(1, volume));
  }
  function tickFade(ts) {
    const dt = lastFadeTs ? Math.min(0.1, (ts - lastFadeTs) / 1000) : 0.016;
    lastFadeTs = ts;
    const speed = 2.4; // ~0.42 s de fundido cruzado
    let moving = false;
    for (const k of ["menu", "game"]) {
      const target = activeMode === k ? 1 : 0;
      if (Math.abs(fades[k] - target) > 0.005) {
        fades[k] += Math.sign(target - fades[k]) * Math.min(Math.abs(target - fades[k]), dt * speed);
        moving = true;
      } else {
        fades[k] = target;
        if (target === 0 && !tracks[k].paused) tracks[k].pause();
      }
    }
    applyVolumes();
    if (moving) fadeRaf = requestAnimationFrame(tickFade);
    else { fadeRaf = 0; lastFadeTs = 0; }
  }
  function setMusicMode(mode) {
    activeMode = mode;
    if (!document.hidden) {
      const t = tracks[mode];
      const p = t.play();
      if (p) p.catch(() => {});
    }
    if (!fadeRaf) fadeRaf = requestAnimationFrame(tickFade);
  }
  function playGameMusic() { setMusicMode("game"); }
  function playMenuMusic() { setMusicMode("menu"); }
  function playNarration(onTime, onEnd) {
    narrating = true;
    narration.currentTime = 0;
    narration.ontimeupdate = onTime ? () => onTime(narration.currentTime, narration.duration || 0) : null;
    narration.onended = () => { narrating = false; applyVolumes(); if (onEnd) onEnd(); };
    applyVolumes();
    const p = narration.play();
    if (p) p.catch(() => {});
  }
  function stopNarration() {
    narrating = false;
    narration.ontimeupdate = null;
    narration.onended = null;
    narration.pause();
    narration.currentTime = 0;
    applyVolumes();
  }
  // Desbloqueo automático de audio al primer clic o tecla (para que suene la música en portada)
  function unlockAudio() {
    if (activeMode && tracks[activeMode].paused && !document.hidden) {
      tracks[activeMode].play().catch(() => {});
    }
    if (narrating && narration.paused && !document.hidden) {
      narration.play().catch(() => {});
    }
  }
  window.addEventListener("pointerdown", unlockAudio, { passive: true });
  window.addEventListener("keydown", unlockAudio, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      tracks.menu.pause();
      tracks.game.pause();
      if (narrating) narration.pause();
    } else {
      if (activeMode) tracks[activeMode].play().catch(() => {});
      if (narrating) narration.play().catch(() => {});
    }
  });

  function setVolume(v) {
    volume = v; applyVolumes();
    if (master) master.gain.value = v;
    try { localStorage.setItem("sangre_y_lana_volumen", String(v)); } catch (e) {}
  }

  // Nota corta con envolvente; base de los sonidos de taller
  function tone(type, from, to, vol, dur, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay, osc = c.createOscillator(), gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(now); osc.stop(now + dur + 0.02);
  }
  const playWood = () => { tone("triangle", 190, 90, 0.22, 0.09); tone("square", 520, 240, 0.03, 0.04); };
  const playMetal = () => { tone("triangle", 1250, 1180, 0.1, 0.28); tone("sine", 2100, 2050, 0.05, 0.2); };
  const playBuild = () => { [0, 0.13, 0.26].forEach(d => { tone("triangle", 180, 80, 0.26, 0.1, d); tone("sine", 1400, 1350, 0.05, 0.2, d); }); [392, 494, 587].forEach((f, i) => tone("triangle", f, f, 0.1, 0.5, 0.42 + i * 0.08)); };
  const playAlarm = () => { tone("sawtooth", 196, 185, 0.08, 0.5); tone("sawtooth", 208, 175, 0.08, 0.7, 0.3); };
  // Campana de bronce gastada de Miez (avisa tormentas y Vampiros del Alba)
  const playBronzeBell = () => {
    tone("sine", 293.6, 291.5, 0.16, 1.45, 0);
    tone("triangle", 587.3, 583, 0.08, 0.95, 0);
    tone("sine", 880, 872, 0.045, 0.65, 0.02);
    tone("sine", 293.6, 291, 0.11, 1.2, 0.55);
  };

  return {
    playMusic: playGameMusic, duckMusic: playMenuMusic, playGameMusic, playMenuMusic, playNarration, stopNarration, music, tracks, narration,
    playWood, playMetal, playBuild, playAlarm, playBronzeBell, setVolume, getVolume: () => volume,
    playSlash,
    playBloodHit,
    playSheepBleat,
    playWolfHowl,
    playCoins,
    playLevelUp
  };
})();
