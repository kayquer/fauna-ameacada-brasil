# Fauna Ameaçada Brasil

[English](README.md) · [Português](README.pt-BR.md) · [Español](README.es.md)

[![CC0](https://img.shields.io/badge/CC0-1.0-2f6b3a)](LICENSE)
[![Lab](https://img.shields.io/badge/lab-3D-8fae44)](https://kayquer.github.io/fauna-ameacada-brasil/)
[![GLB](https://img.shields.io/badge/GLB-450%20%C3%97%202-e0901c)](https://github.com/kayquer/fauna-ameacada-brasil/releases/latest/download/fauna-ameacada-brasil-glb.zip)
![Three.js](https://img.shields.io/badge/Three.js-r187-1f3a24)

**[Abrir el laboratorio](https://kayquer.github.io/fauna-ameacada-brasil/)** · **[Descargar GLB](https://github.com/kayquer/fauna-ameacada-brasil/releases/latest/download/fauna-ameacada-brasil-glb.zip)** · [Catálogo](https://kayquer.github.io/fauna-ameacada-brasil/catalogo.html)

Explora 450 animales brasileños en nueve ambientes. El laboratorio se abre con *Aegla spinipalma*, un crustáceo de agua dulce. Gira la cámara, ajusta la luz y la lluvia, activa el sonido o compara un animal con una persona de 1,75 m. Alterna entre Low poly y Detallado o usa el modo Realista en 106 especies. Las descargas conservan los GLB originales.

Abre **Ambiente** para elegir la densidad de la vegetación, ajustar el viento o la corriente y compartir el paisaje por enlace. Reutiliza la semilla para repetir la composición.

[![Aegla spinipalma](docs/egla.png)](https://kayquer.github.io/fauna-ameacada-brasil/)

La selección del Libro Rojo de 2018 incluye 440 taxones amenazados y diez modelos complementarios (siete LC y tres DD). Cada especie tiene un GLB estático en `models/` y otro animado en `animated/`. La dimensión mayor vale 1. Para la escala real usa `tamanho_real_m` en `models/catalogo.json`. El navegador genera los detalles. Los escenarios y movimientos son ilustrativos.

[![Chauá](docs/chaua.png)](https://kayquer.github.io/fauna-ameacada-brasil/#aves/chaua)
[![Gato-maracajá](docs/gato_maracaja.png)](https://kayquer.github.io/fauna-ameacada-brasil/#mamiferos/gato_maracaja)

## Node.js 24

```sh
npm ci
npm test
npm start
```

[localhost:4174](http://127.0.0.1:4174/) · [Laboratório](playground/README.md) · [ICMBio 2018](playground/AUDITORIA.md) · [Kit Fauna Ameaçada Low Poly](https://github.com/kayquer/kit-fauna-ameacada-lowpoly) · [Flora Brasil](https://github.com/kayquer/flora-brasil)

## CC0 1.0

Autoría de Kayque Rotondo. Modelos del kit original hechos en Blender con asistencia de Claude (Anthropic). Datos de ICMBio/MMA (2018). Créditos de fotos de iNaturalist en `dados/especies.json`. Las fotos de referencia no se incluyen. [Three.js · MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE).

Las 27 plantas y 13 pistas ambientales de Flora Brasil tienen una [licencia MIT independiente](runtime/flora/LICENSE.txt). Los animales mantienen la licencia CC0.
