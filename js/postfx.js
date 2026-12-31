// ============================================================
// SANGRE Y LANA — Imagen final: HDR, resplandor, revelado y resolución adaptable
// ============================================================
window.PostFX = (function () {
  const KEY = "sangre_y_lana_calidad", LEVEL = { alta: { max: 1.5, msaa: 2, bloom: true, shadow: 2048 }, media: { max: 1, msaa: 2, bloom: true, shadow: 1024 }, baja: { max: 0.75, msaa: 0, bloom: false, shadow: 1024 } };
  function create(renderer, scene, camera) {
    let q = "alta"; try { const s = localStorage.getItem(KEY); if (LEVEL[s]) q = s; } catch (e) {}
    let composer, bloom, scale = 1, acc = 0, n = 0, time = 0, before = 0, hold = 0; // before: ms antes de bajar; hold: mediciones en pausa
    const grade = {
      uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uExp: { value: 1.25 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uT, uExp;
        vec3 aces(vec3 v){ mat3 a = mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), b = mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); v = a * v; v = (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081); return clamp(b * v, 0., 1.); }
        void main(){
          vec3 c = texture2D(tDiffuse, vUv).rgb * uExp; vec2 d = vUv - .5;
          c *= 1. - dot(d, d) * .75; c = aces(c / .6);
          float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.06); c += (1. - smoothstep(0., .35, l)) * vec3(.010, .002, .014);
          c = mix(c * 12.92, 1.055 * pow(max(c, vec3(.0031308)), vec3(1. / 2.4)) - .055, step(vec3(.0031308), c));
          c += (fract(sin(dot(gl_FragCoord.xy + fract(uT) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5) * .022;
          gl_FragColor = vec4(c, 1.); }`
    };
    function resize() {
      renderer.setPixelRatio(Math.min(devicePixelRatio, LEVEL[q].max) * scale); renderer.setSize(innerWidth, innerHeight);
      composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight);
      if (bloom) bloom.resolution.set(innerWidth / 2, innerHeight / 2);
    }
    function build() {
      const L = LEVEL[q];
      if (composer) { composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); if (bloom) bloom.dispose(); }
      const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: L.msaa });
      composer = new THREE.EffectComposer(renderer, rt); composer.addPass(new THREE.RenderPass(scene, camera));
      bloom = null; if (L.bloom) composer.addPass(bloom = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.38, 0.55, 1.0));
      composer.addPass(grade.pass = new THREE.ShaderPass(grade));
      scene.traverse(o => { if (o.isDirectionalLight && o.shadow.mapSize.x !== L.shadow) { o.shadow.mapSize.set(L.shadow, L.shadow); if (o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } } });
      resize();
    }
    build();
    return {
      resize, quality: () => q, stats: () => ({ scale, q }),
      setQuality(k) { if (!LEVEL[k]) return; q = k; scale = 1; try { localStorage.setItem(KEY, k); } catch (e) {} build(); },
      render(dt) {
        time += dt; grade.pass.uniforms.uT.value = time;
        composer.render(dt);
        // resolución adaptable: se mide cada 90 fotogramas
        if (document.hidden || dt >= 0.1 || time < 6) return;
        acc += dt; if (++n >= 90) { const ms = acc / n * 1000; acc = n = 0; let s = scale;
          if (before && ms > before * 0.95) { s = Math.min(1, scale + 0.12); before = 0; hold = 20; } // bajar no ayudó: el límite no es la gráfica
          else if (hold > 0) { hold--; before = 0; }
          else if (ms > 24) { s = Math.max(0.55, scale - 0.12); before = s < scale ? ms : 0; }
          else { before = 0; if (ms < 17.5 && scale < 1) s = Math.min(1, scale + 0.04); }
           if (s !== scale) { scale = s; resize(); } }
      }
    };
  }
  return { create };
})();
