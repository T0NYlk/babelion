# BABELION

Survivor-like roguelike vertical para celular, feito para jogar com **uma mão só**.

**Jogar:** https://t0nylk.github.io/babelion/ (no celular, use "Adicionar à tela inicial" para abrir em tela cheia)

Uma torre é assistida por deuses de várias mitologias. A cada run, um caçador novo firma um pacto, sobe andares, monta magias com runas e decide até onde arrisca.

## Como jogar

| Ação | Celular | Computador |
|---|---|---|
| Mover | Arraste o polegar na metade de baixo da tela | WASD ou setas |
| Dash | Jogue o polegar rápido para fora do joystick | Espaço |
| Montar runas | Ícone de runas, no topo | Clique |
| Pausar | Ícone de pausa | Esc |

- As magias disparam sozinhas. O dash tem 2 cargas e um instante de invencibilidade.
- **A ordem das runas importa.** Elas são lidas do slot 1 ao 3. Runas de *evento* (Ricochete, Explodir, Eco, Fragmentar) abrem uma nova fase, e o que vem depois vale só dela em diante. *Dividir → Ricochete* dispara dois projéteis que ricocheteiam; *Ricochete → Dividir* dispara um, que se divide ao ricochetear.
- Há um chefe a cada 5 andares. Ao vencê-lo, saia com a essência ou continue com +50% de ganho. Se cair, perde a essência da run.
- O favor dos deuses, ganho ao cumprir missões, nunca se perde.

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
js/patrocinadores.js        passivas e missões dos deuses
js/reliquias.js, progresso.js, conquistas.js, tutorial.js, save.js
js/dados/                   CONTEÚDO: textos, preços e números para ajustar sem mexer na lógica
js/arte/, js/ui/, audio.js  desenho por código, telas e som sintetizado
testes/                     testes, simulador e teste no navegador
docs/contratos.md           contratos entre os módulos
```

Para ajustar o jogo, comece por `js/dados/` (magias, runas, inimigos, deuses, loja) e por `planoAndar` em `js/andares.js` (dificuldade).

## Rodar e testar

```bash
python3 -m http.server 8000           # abra http://localhost:8000
npm test                              # lógica (Node 20 ou mais novo, sem instalar nada)
node testes/simulador.mjs 6 20        # bot joga 6 runs por deus, até o andar 20
node testes/navegador.cjs -           # ponta a ponta no Chromium (precisa de Playwright)
```

Modo de depuração: acrescente `?debug=1` ao endereço. Mostra FPS e entidades, e traz botões para pular andar, ganhar runas, relíquias e mais.

O save fica no navegador (`localStorage`, chave `torre-assiste-save-v1`). Em Configurações dá para exportar e importar por texto.

## Créditos

- Ideia, direção e imagens dos deuses (`assets/retratos/`) e de referência (`docs/referencias/`): fornecidas pelo autor do projeto, T0NYlk.
- Código, arte do jogo desenhada por código e som sintetizado: feitos com Claude Code.
- Anansi, Amaterasu, Quetzalcóatl, Loki, Iansã e Cronos pertencem às suas tradições. Iansã e os orixás são cultuados hoje por religiões vivas; aqui aparecem em uma ficção feita com respeito.
