# BABELION

Survivor-like roguelike vertical para celular, feito para jogar com **uma mão só**.

**Jogar:** https://t0nylk.github.io/babelion/ (no celular, use "Adicionar à tela inicial" para abrir em tela cheia)

Uma torre é assistida por 12 deuses de várias mitologias. A cada run, um caçador firma um pacto, atravessa áreas em ordem sorteada, monta magias com runas e decide até onde arrisca.

## Como jogar

| Ação | Celular | Computador |
|---|---|---|
| Mover | Arraste o polegar na metade de baixo da tela | WASD ou setas |
| Dash | Jogue o polegar rápido para fora do joystick | Espaço |
| Montar runas | Ícone de runas, no topo | Clique |
| Pausar | Ícone de pausa | Esc |

- As magias disparam sozinhas. O dash tem 2 cargas e um instante de invencibilidade.
- **A ordem das runas importa.** Elas são lidas do slot 1 ao 3. Runas de *evento* (Ricochete, Explodir, Eco, Fragmentar) abrem uma nova fase, e o que vem depois vale só dela em diante. *Dividir → Ricochete* dispara dois projéteis que ricocheteiam; *Ricochete → Dividir* dispara um, que se divide ao ricochetear.
- Há um chefe a cada 5 andares, próprio de cada uma das 12 áreas: três fases, golpes avisados e entrada com nome e título. Ao vencê-lo, saia com toda a essência ou continue com +50% de ganho. Se cair, metade da essência em risco volta com você; a de missões e chefes é garantida na hora.
- No andar 2 o deus oferece uma missão fácil ou difícil. Mesmo incompleta, ela vira favor, que nunca se perde e libera runa, magias, passiva melhor e retrato dourado (10, 30, 60, 100 e 150 pontos).
- A partir do andar 3 pode surgir um evento (altar, mercador, fonte, desafio, tempestade, chuva de essência ou portal), no máximo um por andar. O raro **Mensageiro da Torre** aparece no máximo uma vez por run: derrote-o antes que escape para ganhar uma runa rara.
- Runas de um deus só vêm do favor com ele. A loja vende runas gerais, melhorias com teto e cosméticos.
- Nos menus, deslize para os lados para trocar de página.
- A pausa e o fim da run mostram quanto dano cada magia causou.

## Estrutura do código

HTML, CSS e JavaScript puro com Canvas 2D. Sem bibliotecas e sem etapa de build.

```
index.html, css/            página e estilos
js/main.js                  liga tudo: laço, save, som, telas
js/controles.js             joystick e flick (calibragem no topo do arquivo, em CAL)
js/jogo.js                  estado e laço da run (não toca em DOM: roda também em Node)
js/jogador.js, inimigos.js, chefes.js, andares.js, eventos.js
js/runas.js                 pipeline de runas (pura) e descrição gerada
js/magias.js                execução das magias
js/magias_novas.js, magias_deuses.js   magias gerais novas e temáticas dos deuses
js/magias_loja.js            magias que entram no sorteio depois de compradas
js/sinergias.js             pares de runas com efeito extra
js/perigos.js               perigos de cenário de cada área
js/chefes/                  roteiros (fases e `peso`), golpes e entrada dos chefes
js/criaturas3.js            criaturas mesopotâmicas, celtas, polinésias e eslavas
js/mensageiro.js            o Mensageiro da Torre
js/desbloqueios.js          o que está aberto para jogar (separado do save)
js/patrocinadores.js        passivas e missões dos deuses
js/placar.js                dano por magia, passiva e relíquia
js/falas.js                 escolhe a fala do deus pelo contexto
js/reliquias.js, progresso.js, conquistas.js, tutorial.js, save.js
js/dados/                   CONTEÚDO: textos, preços e números para ajustar sem mexer na lógica
js/arte/, js/ui/             desenho por código e telas
js/audio.js, js/musica_*.js  efeitos e trilha sintetizados (partitura, instrumentos, tocador e operário)
testes/                     testes, simulador e teste no navegador
docs/contratos.md           contratos entre os módulos
```

Para ajustar o jogo, comece por `js/dados/` (magias, runas, áreas, inimigos, deuses, falas, loja) e por `planoAndar` em `js/andares.js` (dificuldade).

## Rodar e testar

```bash
python3 -m http.server 8000           # abra http://localhost:8000
npm test                              # lógica (Node 20 ou mais novo, sem instalar nada)
node testes/simulador.mjs 6 20        # bot joga 6 runs por deus, até o andar 20
node testes/navegador.cjs -           # ponta a ponta no Chromium (precisa de Playwright)
node testes/telas.cjs                 # gestos e telas; testes/codex.cjs e testes/loja.cjs fazem o mesmo no códex e na loja
```

Modo de depuração: acrescente `?debug=1` ao endereço. Mostra FPS e entidades, e permite pular para uma área, ganhar qualquer magia ou runa, abrir a arena com bonecos de treino (dano por segundo) e mais.

O save fica no navegador (`localStorage`, chave `torre-assiste-save-v1`). Em Configurações dá para exportar e importar por texto.

## Créditos

- Ideia, direção e imagens dos deuses (`assets/retratos/`) e de referência (`docs/referencias/`): fornecidas pelo autor do projeto, T0NYlk.
- Código, arte do jogo desenhada por código e som sintetizado: feitos com Claude Code.
- Os deuses e criaturas pertencem às suas tradições. Iansã e os orixás, Shiva e Amaterasu são cultuados hoje por religiões vivas; aqui aparecem em uma ficção feita com respeito, e nenhuma divindade é inimiga.
