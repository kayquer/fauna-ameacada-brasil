# Fauna Ameaçada Brasil

[English](README.md) · [Português](README.pt-BR.md) · [Español](README.es.md)

[![CC0](https://img.shields.io/badge/CC0-1.0-2f6b3a)](LICENSE)
[![Lab](https://img.shields.io/badge/lab-3D-8fae44)](https://kayquer.github.io/fauna-ameacada-brasil/)
[![GLB](https://img.shields.io/badge/GLB-450%20%C3%97%202-e0901c)](https://github.com/kayquer/fauna-ameacada-brasil/releases/latest/download/fauna-ameacada-brasil-glb.zip)
![Three.js](https://img.shields.io/badge/Three.js-r187-1f3a24)

**[Open the lab](https://kayquer.github.io/fauna-ameacada-brasil/)** · **[Download GLBs](https://github.com/kayquer/fauna-ameacada-brasil/releases/latest/download/fauna-ameacada-brasil-glb.zip)** · [Catálogo](https://kayquer.github.io/fauna-ameacada-brasil/catalogo.html)

Explore 450 Brazilian animals in nine habitats. The lab opens with *Aegla spinipalma*, a freshwater crustacean. Orbit the camera, adjust daylight and rain, listen to the soundscape or compare an animal with a 1.75 m human figure. Switch between low poly and detailed views or use Realista for 106 species. Downloads retain the original GLBs.

Open **Ambiente** to set vegetation density, adjust wind or current and share the landscape by link. Reuse the seed to reproduce the layout.

[![Aegla spinipalma](docs/egla.png)](https://kayquer.github.io/fauna-ameacada-brasil/)

The 2018 Brazilian Red Book selection includes 440 threatened taxa and 10 supplementary models (7 LC and 3 DD). The pack pairs a static GLB in `models/` with an animated GLB in `animated/` for each entry. The longest dimension is normalized to 1. Use `tamanho_real_m` in `models/catalogo.json` for real scale. Detailed shading and geometry are generated in the browser. Landscapes and motion are illustrative.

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

Created by Kayque Rotondo. Models from the original kit made with Blender and assistance from Claude (Anthropic). Data from ICMBio/MMA (2018). iNaturalist photo credits are preserved in `dados/especies.json`. No reference photos are bundled. [Three.js · MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE).

The 27 plants and 13 ambient tracks from Flora Brasil have a [separate MIT license](runtime/flora/LICENSE.txt). The animal models remain CC0.
