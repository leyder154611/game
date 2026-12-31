# Sangre y Lana: avance del proyecto

Actualizado: 26 de diciembre de 2026

## Estado

El juego se puede jugar y abre con doble clic en `index.html`, sin internet. La parte visual está rehecha. Falta una partida completa jugada a mano y probar la extracción de materiales y la pantalla completa.

## Respuesta a los comentarios recibidos

| Comentario | Estado | Detalle |
|---|---|---|
| Falta diseño | Hecho | Escenario, luces, sombras, cielo y máquinas nuevos |
| Más opciones de mejora en las herramientas de hilar | Ya existía | 6 máquinas, con 6 niveles y 5 refuerzos cada una. En esta fase solo cambió su aspecto |
| El tema de las ovejas | Hecho | Modelos nuevos con esqueleto y lana que se arranca a jirones. Ya no se atraviesan |
| Las garras gustaron mucho | Conservadas | Mismos 8 niveles y daño, con forma y material nuevos |
| Que dure unas 24 horas | Ya existía | Unas 25 h en la simulación de una partida normal |
| Guardar el progreso | Ya existía | Autoguardado, respaldo, 3 ranuras y exportación. Comprobado al recargar |
| Modelos CC0 fotorrealistas | Hecho, con excepciones | Ver «Recursos y licencias» |
| Música *Counting Coffins* | Hecho | En bucle; baja en la pausa |
| Manos y garras realistas | Hecho | Mano anatómica y garras curvas y estriadas |

## Hecho en esta fase

- **Escenario:** objetos, rocas, árboles y texturas escaneados; luna de la NASA; hierba, niebla y faroles.
- **Animales:** ovejas y lobos con esqueleto, animación y pelaje por capas.
- **Manos:** piel de vampiro y garras que crecen con el nivel. No se hunden en mesas ni paredes.
- **Taller:** materiales nuevos en todas las máquinas y rueca real escaneada desde el nivel 3.
- **Imagen:** resplandor, revelado de color, tres calidades gráficas y resolución que se adapta al equipo.
- **Carga:** todos los recursos son locales, con barra de progreso. La carpeta ocupa 24 MB.

## Duración simulada

| Perfil | Horas (3 partidas) |
|---|---|
| Experto | 18,6 a 20,1 |
| Normal | 25,2 a 25,5 |
| Tranquilo | 33,6 a 35,0 |

Son partidas simuladas con `tools/simulate.js`, no jugadas por personas.

## Comprobado

- Las 8 pruebas de `tools/test.js`: reglas, guardado, recuperación de partidas dañadas y duración.
- Esquilar, recoger una oveja, entregarla a los lobos y descargar lana en el taller.
- Garras de niveles 1, 3, 5 y 8, y varios niveles de la rueca, el telar y la tina.
- Ataque de lobos salvajes y aparición de la plaga de polillas.
- Guardar, recargar y recuperar los mismos datos.
- Portada abierta directamente como archivo en Edge.
- Dibujo de 10 a 15 ms por imagen en una GTX 1050 Ti, en una ventana de 1070×889.

## Pendiente

1. Jugar una partida completa a mano y ajustar el ritmo con lo que se note.
2. Probar la extracción de madera y minerales, y combatir la plaga de polillas hasta el final.
3. Medir el rendimiento a pantalla completa.
4. Probar en Chrome y Firefox abriendo el archivo directamente.
5. Confirmar la licencia de *Counting Coffins* antes de publicar.
6. Decidir si se añaden más mejoras a las herramientas de hilar.

## Recursos y licencias

| Recurso | Origen | Licencia |
|---|---|---|
| Objetos, rocas, árboles y texturas | Poly Haven | CC0 |
| Luna | NASA LRO | Dominio público |
| Malla de la mano | WebXR Input Profiles | MIT |
| Motor 3D | Three.js | MIT |
| Ovejas, lobos y garras | Creados para el juego | Propios |
| Música | `Counting Coffins.mp3` | Por confirmar |

No se encontraron ovejas ni lobos vivos realistas en CC0; por eso se esculpieron.

La guía de archivos y las instrucciones de uso están en `LEEME.md`.
