# Sangre y Lana

Abre `index.html` con doble clic en Chrome, Edge o Firefox. No necesita conexión: todo está en la carpeta.

Si el equipo se queda corto, baja la calidad en el libro del taller (B) → Partida → Calidad gráfica.

## Guardado
La partida se guarda sola cada 15 segundos y al pausar o cerrar. G guarda al momento. En Partida hay 3 ranuras, un respaldo automático y exportar/importar a un archivo. El guardado vive en el navegador: para cambiar de equipo o de navegador, exporta la partida.

## Archivos
- `js/config.js`: todos los números (costes, razas, herramientas, eventos, etapas). Es lo que hay que tocar para rebalancear.
- `js/economy.js`: reglas del juego, sin gráficos.
- `js/save.js`: autoguardado, respaldo, ranuras y exportación.
- `js/assets.js`: carga de modelos y texturas.
- `js/world.js`, `js/entities.js`, `js/animals.js`, `js/bake.js`: escenario, máquinas, ovejas, lobos y fusión de mallas.
- `js/vampireHands.js`: manos y garras.
- `js/postfx.js`: imagen final y resolución adaptable.
- `js/audio.js`: efectos y música (`Counting Coffins.mp3`; el volumen de la música es `MUSIC_LEVEL`).
- `js/ui.js`, `js/game.js`: interfaz y controlador.
- `assets/`: modelos y texturas empaquetados como `.js` para que funcionen sin servidor.

## Comprobar el ritmo después de cambiar números
- `node tools/simulate.js 3` juega la partida completa con tres perfiles y muestra las horas por etapa.
- `node tools/test.js` comprueba reglas, guardado y que la partida normal siga cerca de 24 h.

## Regenerar animales y manos
`tools/build-animals.js` y `tools/build-hand.js` solo hacen falta para cambiar sus formas. Necesitan una carpeta `node_modules` con three, meshoptimizer, @gltf-transform/core y @webxr-input-profiles/assets, indicada en `NPM_DIR`.

## Créditos y licencias
- Objetos, rocas, árboles y texturas escaneados: Poly Haven, CC0.
- Luna: mapa LRO de la NASA, dominio público.
- Mano: malla genérica de WebXR Input Profiles, MIT (`assets/LICENCIA-mano-webxr.md`), con pose, antebrazo y garras propios.
- Ovejas y lobos: esculpidos para este juego.
- Three.js: MIT (`js/vendor/LICENSE`).
- Música: `Counting Coffins.mp3`, aportada por el autor del juego. Comprueba su licencia antes de publicar.
