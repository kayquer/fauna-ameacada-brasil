# Fauna Ameaçada Brasil

[English](README.md) · [Português](README.pt-BR.md) · [Español](README.es.md)

[![CC0](https://img.shields.io/badge/CC0-1.0-2f6b3a)](LICENSE)
[![Lab](https://img.shields.io/badge/lab-3D-8fae44)](https://kayquer.github.io/fauna-ameacada-brasil/)
[![GLB](https://img.shields.io/badge/GLB-450%20%C3%97%202-e0901c)](https://github.com/kayquer/fauna-ameacada-brasil/releases/latest/download/fauna-ameacada-brasil-glb.zip)
![Three.js](https://img.shields.io/badge/Three.js-r187-1f3a24)

**[Abrir o laboratório](https://kayquer.github.io/fauna-ameacada-brasil/)** · **[Baixar GLBs](https://github.com/kayquer/fauna-ameacada-brasil/releases/latest/download/fauna-ameacada-brasil-glb.zip)** · [Catálogo](https://kayquer.github.io/fauna-ameacada-brasil/catalogo.html)

Explore 450 animais brasileiros em nove ambientes. O laboratório abre com a egla (*Aegla spinipalma*), um crustáceo de água doce. Gire a câmera, ajuste luz e chuva, ligue o som ou compare o animal com uma pessoa de 1,75 m. Alterne entre Low poly e Detalhado ou use o modo Realista em 106 espécies. Os downloads preservam os GLBs originais.

No painel **Ambiente**, escolha a densidade da vegetação, ajuste o vento ou a correnteza e compartilhe a paisagem por link. Use a mesma semente para repetir a composição.

[![Aegla spinipalma](docs/egla.png)](https://kayquer.github.io/fauna-ameacada-brasil/)

A seleção do Livro Vermelho de 2018 inclui 440 táxons ameaçados e dez modelos complementares (sete LC e três DD). O pacote traz um GLB estático em `models/` e um animado em `animated/` por espécie. A maior dimensão vale 1. Para escala real, use `tamanho_real_m` em `models/catalogo.json`. A malha detalhada e os materiais são gerados no navegador. Cenários e movimentos são ilustrativos.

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

Autoria de Kayque Rotondo. Modelos do kit original feitos no Blender com assistência do Claude (Anthropic). Dados do ICMBio/MMA (2018). Créditos das fotos do iNaturalist em `dados/especies.json`. Nenhuma foto de referência está incluída. [Three.js · MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE).

As 27 plantas e 13 faixas de ambiente do Flora Brasil têm [licença MIT própria](runtime/flora/LICENSE.txt). A licença CC0 dos animais permanece inalterada.
