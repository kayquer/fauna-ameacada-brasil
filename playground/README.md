# Laboratório Fauna Ameaçada Brasil

Com Node 24, rode `npm ci` e `npm start` na raiz. Abra [o laboratório](http://127.0.0.1:4174/) ou o [modo de compatibilidade](http://127.0.0.1:4174/?cpu#aves/garajau_real). Este último desenha as malhas pelo Canvas 2D, com cores planas, sem os materiais de relevo do WebGL.

- **Detalhado** é o padrão. Usa 16 vezes mais triângulos e, em WebGL, materiais procedurais para sugerir pelagem, penas ou escamas. As formas são estilizadas. No garajau-real, o modo detalhado aumenta o comprimento dos tarsos preservando a posição dos dedos.
- **Low poly** exibe a malha do GLB animado oferecido para download. Os modelos estáticos ficam em `models/`.
- **Comparar** usa uma câmera ortográfica que aceita arrastar, ampliar, girar e centralizar. A figura mede 1,75 m. A maior dimensão do modelo é multiplicada por `tamanho_real_m`. As proporções são aproximadas quando a pose encurta a silhueta ou inclui um suporte.
- **Todos os movimentos** filtra os 450 animais pelo segundo clipe. Há 157 modelos com articulações rígidas, incluindo 20 caminhadas, 93 aves que observam, duas que se alongam, dois animais que nadam e 40 insetos que movem as asas. Os outros 293 usam deformações por perfil. Os movimentos são ilustrações cíclicas, incluindo a pulsação simbólica dos corais.
- **Categoria** permite filtrar as 440 espécies ameaçadas (CR, EN e VU) e consultar separadamente os sete modelos LC e os três DD da seleção complementar. As categorias seguem a avaliação de 2018.
- **Habitat da espécie** escolhe uma das nove paisagens. A ficha mostra biomas de 327 espécies por correspondência de nome científico com os dados do [SALVE de novembro de 2023](https://www.gov.br/icmbio/pt-br/acesso-a-informacao/dados-abertos/arquivos/especies-da-fauna-em-unidades-de-conservacao-federais/pda_especies_ameacadas_salve_publico_29nov2023.csv/view) e uma exportação local do SALVE de aves de novembro de 2026. Para as outras 123, a ficha aponta para uma referência de habitat ou localidade. O cenário é uma interpretação visual dessa referência. Consulte as [limitações e correções de categoria](AUDITORIA.md). Litoral e água doce são ambientes ilustrativos. Cenários manuais são livres.

## Compor e compartilhar um cenário

Abra **Ambiente** e escolha uma semente de 1 a 999999 ou clique em **Variar paisagem**. Com a mesma semente e o mesmo habitat, aumentar a densidade mantém os primeiros grupos de plantas. **Sem plantas** preserva o chão e as pedras. O modo Estúdio e a comparação de tamanho dispensam a vegetação.

O controle **Vento** vira **Correnteza** em Água doce e Marinho. A intensidade zero imobiliza as plantas. **Pausar** congela o movimento do animal e da vegetação. Quando o navegador solicita menos movimento, a intensidade inicial é zero.

**Copiar link** guarda a espécie, o habitat, a malha, a semente, a densidade, o vento, a luz e a chuva. A câmera, a comparação e o som ficam locais. Se o navegador bloquear a área de transferência, copie a URL exibida no painel.

A geração local em `runtime/vegetation.js` usa perfis de forma e cor por ambiente. As plantas mais próximas do centro recebem mais detalhes. As silhuetas são ilustrativas, sem identificação botânica. O [TreeGen Studio de SamG-Coder](https://github.com/SamG-Coder/ProcThreeTree) inspirou o uso de sementes, níveis de detalhe e vento. O laboratório gera a própria geometria e não depende dos modelos ou do código do TreeGen.

## Manutenção

Para o pacote completo, rode `py -3 scripts/pacote.py`. Para distribuir as variantes separadamente, rode `py -3 scripts/pacote.py --split`. Cada ZIP inclui a licença, os créditos, os dados de espécies e o catálogo. O ZIP animado também inclui o índice de clipes.

O laboratório usa os GLBs do [kit de origem](https://github.com/kayquer/kit-fauna-ameacada-lowpoly) e mantém suas próprias variantes em `animated/`. Após importar GLBs originais, rode `py -3 scripts/flexao.py` para aplicar a flexão do tronco dos gatos e canídeos. Rode `npm test` para validar o catálogo, `npm run build` para gerar o site em `dist/`. Para o teste visual padrão, rode `npx.cmd playwright install chromium` e `npm.cmd run test:browser`. Se já houver um Chromium instalado, defina `$env:CHROME_PATH` com o caminho do executável. Para Firefox, use `npx.cmd playwright install firefox` e `$env:FAUNA_BROWSER='firefox'`. Para forçar o modo de compatibilidade no teste, defina `$env:FAUNA_CPU='1'`.

As associações de cenário em `runtime/habitat.js` usam descrições do catálogo local e referências do ICMBio para [onças](https://www.gov.br/icmbio/pt-br/assuntos/biodiversidade/pan/pan-grandes-felinos/1-ciclo/produtos/2021-pan-grandes-felinos-guia-convivencia-oncas-iguacu.pdf#page=14), [mico-leão-dourado](https://www.gov.br/icmbio/pt-br/centrais-de-conteudo/publicacoes/publicacoes-diversas/Mamiferos.pdf#page=68), [arara-azul-de-lear](https://www.gov.br/icmbio/pt-br/assuntos/biodiversidade/pan/pan-arara-azul-de-lear/2-ciclo/pan-arara-azul-de-lear-livro.pdf), [ararinha-azul](https://www.gov.br/icmbio/pt-br/assuntos/noticias/a-ararinha-azul-a-historia-de-uma-ausencia-e-da-luta-para-voltar-a-voar/), [mero](https://www.gov.br/icmbio/pt-br/centrais-de-conteudo/publicacoes/publicacoes-diversas/Mohr_et_al_2009.pdf#page=177), [boto-vermelho](https://www.gov.br/icmbio/pt-br/assuntos/biodiversidade/pan/pan-pequenos-cetaceos/1-ciclo/pan-pequenos-cetaceos-sumario.pdf#page=3) e [baleias](https://www.gov.br/icmbio/pt-br/assuntos/biodiversidade/pan/pan-grandes-cetaceos-e-pinipedes/1-ciclo/pan-grandes-cetaceos-sumario.pdf).
