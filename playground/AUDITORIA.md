# Auditoria do laboratório

A auditoria inicial foi feita no [kit de origem](https://github.com/kayquer/kit-fauna-ameacada-lowpoly). Este laboratório acrescenta flexão do tronco em 11 modelos e uma faixa de visão livre em todos os cenários.

## Geometria e movimento

A revisão de dezembro de 2026 usou 900 vistas de 450 variantes animadas. Cada par mostra o segundo clipe em dois ângulos. As miniaturas permitem conferir silhueta, postura e separações visíveis. Não cobrem todos os quadros nem permitem certificar detalhes pequenos, como a profundidade de cada olho. A revisão usou a malha base em Canvas. O teste de navegador cobre uma amostra da interface.

- A deformação vertical anterior das asas alterava a envergadura em movimento e podia atravessar o plano de apoio. Em 35 borboletas e mariposas, cada asa gira junto com as manchas e caudas. Quatro libélulas têm movimentos defasados entre os pares de asas. A uruçu abre as asas dobradas sobre o abdome.
- Sete felinos, quatro canídeos, quatro cervídeos, a anta, a ariranha e o queixada passaram a caminhar com quatro pivôs. A altura dos pés acompanha a rotação das pernas. O repouso inclui expansão lateral. O teste de apoio acompanha dois ciclos dos 20 animais que caminham, incluindo os dois pilotos.
- Os testes comparam a pose sem clipe com o GLB estático, verificam o fechamento das trilhas e verificam as coordenadas de cada vértice em 32 instantes de cada clipe. Nos clipes de repouso e ação dos animais que caminham ou observam, também conferem a altura da base. As animações são estilizadas.

Para repetir a revisão, rode `node scripts/pranchas.js` depois de instalar as dependências. A pasta local `.auditoria/` recebe pranchas BMP com cinco pares por linha e até 75 espécies por arquivo. Consulte `ordem.txt` na mesma pasta. A primeira vista fica em 25% do ciclo e a segunda em 75%, ou em 50% para capturar o fechamento das asas dos insetos.

Para inspecionar uma espécie, rode `node scripts/pranchas.js mamiferos/anta` com a chave do catálogo. O comando gera quatro pranchas, combinando malha base e detalhada com repouso (0) e ação (1). Cada prancha mostra 32 instantes em ordem de leitura, com uma volta da câmera ao redor do animal. A renderização por software mostra a geometria sem os materiais procedurais do WebGL.

## Habitats

Há 327 registros SALVE e 123 cenários com referências complementares. Em 114 destes, a ficha aponta para a página do PDF do Livro Vermelho de 2018, volumes II a VII. Nos outros nove, aponta para uma publicação ou base de distribuição. As páginas referem-se à posição no PDF e podem diferir da numeração impressa.

Um cenário pode representar uma localidade, uma subespécie ou apenas um dos ambientes ocupados. Por exemplo, a ficha de Pampasatyrus glaucope usa a subespécie boenninghauseni. O laboratório não converte esses exemplos em listas oficiais de biomas. A [tabela de referências](../runtime/biomes.js) mantém as duas fontes separadas.

## Correções de categoria aplicadas

O cruzamento dos nomes do kit com o [volume I do Livro Vermelho de 2018](https://www.gov.br/icmbio/pt-br/centrais-de-conteudo/publicacoes/publicacoes-diversas/livro_vermelho_2018_vol1.pdf) encontrou estas divergências. Os números identificam as linhas da lista de táxons avaliados. Os dados, os scripts de modelagem, o catálogo e os filtros usam a coluna Volume I. A coluna anterior documenta os valores substituídos. LC indica menor preocupação e DD indica dados insuficientes.

| Táxon | Anterior | Volume I | Registro |
|---|---|---|---|
| Campylorhamphus trochilirostris | EN | LC | 1860 |
| Epipotoneura nehalennia | CR | DD | 10415 |
| Forcepsioneura lucia | VU | DD | 10421 |
| Idioneura ancilla | CR | LC | 10427 |
| Inpabasis machadoi | VU | LC | 10429 |
| Inpabasis rosea | VU | LC | 10430 |
| Cavia fulgida | CR | LC | 489 |
| Kunsia tomentosus | EN | DD | 551 |
| Bothrops diporus | CR | LC | 3420 |
| Bothrops jararacussu | EN | LC | 3426 |

O registro 1861 atribui EN à subespécie Campylorhamphus trochilirostris trochilirostris. O modelo de arapaçu identifica a espécie do registro 1860. Preservamos os dez nomes científicos e suas geometrias como material complementar. O filtro Ameaçadas inclui somente CR, EN e VU. DD indica que faltam dados para avaliar o risco. A revisão usa a avaliação de 2018 e não resolve possíveis sinonímias.
