# BABELION — contratos entre módulos

HTML+CSS+JS puro (módulos ES), Canvas 2D, sem bibliotecas nem build. Texto de interface em pt-BR; código com nomes em português.
Dados em `js/dados/*` separados da lógica. Toda a lógica (tudo fora de `js/main.js`, `js/arte/`, `js/ui/`, `js/audio.js`) **não toca em DOM** e roda em Node.

## Regras de desempenho
Nada de alocação por quadro no laço principal: use os Pools de `j` (js/jogo.js), buffers reutilizados e laços `for`.
Pool: `criar()` devolve objeto reciclado com campos sujos (ou `null` se lotado: sempre checar); remover = `o.vivo=false`; itera-se `for i<P.n` pulando `!vivo`. `compactar()` só roda em `Jogo.atualizar`.
Consulta de vizinhos: `j.inimigosEm(x,y,r,buffer)` (buffer próprio de quem chama; consultas aninhadas exigem buffers diferentes). `e.id` é único; guarde ids, não referências.
Aleatoriedade sempre via `j.rng` (`j.rng()`, `.entre(a,b)`, `.int(a,b)`, `.item(arr)`), para simulações com semente.

## Jogo (`j`, js/jogo.js) — leia o arquivo; ele é a fonte da verdade
Campos dos pools `inimigos, projeteis, projInimigos, zonas, efeitos, telegraphs, gemas, textos, particulas` estão no construtor.
Status em inimigos (segundos restantes): `teia` (dentro de teia), `preso`, `lento`+`lentoF` (fator de velocidade), `queima`+`queimaDps`; `empX/empY` = velocidade de empurrão; `nasce` >0 = ainda surgindo (intocável e inofensivo).
Métodos: `ferir, matar, empurrar, maisProximo, zona, efeito, telegraph, projetilInimigo, texto, particula, explodirParticulas, soltar, som, avisar, pedirTela, concluirTela, abrirEscada, encaixar, remover, trocarSlots`.
Posse: **quem decai status** é `js/inimigos.js` (teia, preso, lento, queima, empurrão, flash). Quem aplica é `js/magias.js`.

## Módulos da lógica
| Arquivo | Exporta |
|---|---|
| js/inimigos.js | `criarInimigo(j,tipo,x,y,{elite})`, `atualizarInimigos(j,dt)`, `atualizarProjInimigos(j,dt)`, `atualizarTelegraphs(j,dt)`, `inimigoMorreu(j,e)` |
| js/chefes.js | `criarChefe(j,id,andar)`, `atualizarChefe(j,e,dt)` |
| js/andares.js | `planoAndar(n)` (puro), `iniciarAndar(j,n)` (preenche `j.andar={n,escadaAberta,plano,onda,totalOndas,...}`), `atualizarAndar(j,dt)` (chama `j.abrirEscada()`) |
| js/runas.js | `compilar(def, slots)` → spec (puro), `descrever(def, slots)` → texto (puro) |
| js/magias.js | `criarMagia(id)`, `recompilar(j,m)`, `atualizarMagias(j,dt)` (disparo, projéteis do jogador, zonas do jogador), `magiaMatou(j,e,origem)` |

`origem` passada a `j.ferir` = `{magia, fase, aura?}`; `aura:true` só no dano do próprio Círculo Solar.

## Desenho: o que cada pool significa
`projeteis.forma`: `dardo | lamina | orbita | salto | fragmento` (usa x,y,vx,vy,r,ang,cor,t). `zonas.tipo`: `teia | sol | rastro | tornado` (x,y,r,t,dur,cor,ang; `sol` segue o caçador e `z.a` 0..1 = carga por ficar parado).
`efeitos.tipo`: `nova` (anel que cresce até r), `raio` (de x,y a x2,y2), `explosao`, `morte`, `escudo`, `nivel`, `impacto` (pequeno).
`telegraphs.tipo`: `linha` (x,y,ang,comp,larg) e `circulo` (x,y,r); preenchimento t/dur.

## Interface
`UI` (js/ui/ui.js): `mostrar(nome,dados)`, `esconder()`, `hud(j)` (todo quadro; só mexe no DOM quando o valor muda), `pausar()`, `alternarPausa()`, `aoEvento(ev,dado)`.
Telas: `titulo, pacto, nivel, montagem, missao, recompensa, chefe, pausa, fim`. As pedidas pelo jogo (`nivel, missao, recompensa, chefe`) terminam com `app.jogo.concluirTela()`. Depois de escolher no `nivel`, a UI abre a montagem e só então conclui.
Montagem: `js/ui/montagem.js` exporta `montarTelaMontagem(container, j, { aoFechar })`.
Eventos (`avisar`): tela, salvar, fim, andar, escada, dano, missao, chefeMorreu, abate, visto, montagem.
Sons (`j.som`): disparo, acerto, morteInimigo, nivel, dash, dano, escudo, xp, essencia, escadaAbre, escada, chefe, chefeMorre, investida, telegraph, explosao, missao, morte, vitoria; da UI: toque, encaixe, confirma.
