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

# Expansão (níveis 1 a 3)

## Nível 1 — meta (lógica em js/progresso.js, js/save.js, js/conquistas.js; dados em js/dados/loja.js e js/dados/conquistas.js)
- `save.config = {mudo, volume (0..1), vibracao, efeitosReduzidos, joystick (0.8..1.4), tremor (0..1), daltonico}`; `app.aplicarConfig()` propaga (som, render, controles) e `app.salvar()` grava.
- `save.estat = {runs, mortes, saidas, abates, tempo, missoes:{deus:n}, chefes}`, `save.vistos=[ids]`, `save.conquistas=[ids]`, `save.melhorias={id:nivel}`, `save.tutorial=[passos concluídos]`, `save.deuses=[ids liberados]`.
- Loja: `MELHORIAS` (dados/loja.js: id,nome,desc,max,efeito(n) texto), `precoMelhoria(save,id)` (null no máximo), `comprarMelhoria(save,id)`.
- `exportarSave(save)` → texto; `importarSave(texto)` → save normalizado ou `null`.
- Conquistas: `CONQUISTAS` (dados/conquistas.js: id,nome,desc). Ao ganhar, `ui.aoEvento('conquista', dados)` → toast.
- Tutorial: `PASSOS` em js/tutorial.js; `tutorial.texto` é a dica atual ou ''. A UI só exibe (`#dica`).
- Telas novas: `config`, `loja`, `codex`, `estatisticas`. `codex` tem categorias deuses, magias, runas, inimigos (inclui chefes) e relíquias; não visto = "???".

## Nível 2 — deuses `loki, iansa, cronos`
- `PATROCINADORES[id].desbloqueio` = texto da condição ou null; `deusLiberado(save,id)` em progresso.js.
- Magias: `espelhos` (forma `clone`; zonas tipo `clone`, x,y,r,t,dur; inimigos são atraídos; contato detona), `tempestade` (forma `tempestade`; efeito `raioCeu` em x,y), `ampulheta` (forma `zona`, zona tipo `ampulheta`, reduz `e.lento/lentoF` e `projInimigos.lentoF`).
- `criarClone(j,x,y,{dano,dur})` exportado por js/magias.js (usado pela passiva de Loki e pela runa). Origem do dano: `{clone:true}` nas explosões de clone; `magia.id==='tempestade'` nos raios.
- Runas: `ilusao` (loki), `tormenta` (iansa, nome exibido "Tempestade"), `atraso` (cronos).
- Inimigo persegue o clone vivo mais próximo se estiver a até 300 e mais perto que o caçador.

## Nível 3
- Magias: `meteoro` (telegraph próprio do jogador = zona tipo `marca`; depois efeito `meteoro`), `espinhos` (projeteis.forma `espinho`), `dreno` (feixe: zona tipo `feixe` de x,y até a,b), `chuva` (projeteis.forma `estilhaco`; altura em p.b para desenhar o arco, sombra no chão).
- Runas: `eco`, `fragmentar` (eventos), `drenar`, `crescer`.
- Inimigos: `atirador`, `explosivo`, `curandeiro` (estado `cura`, efeito `cura`). Chefes: `guardiao`, `tecela`, `sino`, em rotação por aparição.
- Hostis: zona `teiaInimiga` (prende o caçador: `jogador.preso`; dash liberta), zona `onda` (anel que cresce: z.r raio atual, z.a espessura; empurra), telegraph `circulo` para pilares e efeito `pilar` (x,y,r).
- Biomas: `j.andar.bioma` = `salao | jardim | forja | observatorio`, `j.andar.intensidade` = 0,1,2... a cada volta completa (andar 20+).
- Eventos (js/eventos.js): `j.evento = null | {tipo:'altar'|'bau'|'desafio', x, y, r, estado:'espera'|'ativo'|'feito', t}`. Opcional: o caçador ativa ficando sobre ele ~0,8 s (`progresso` 0..1). Altar pede a tela `altar` com `dados.ops` (3 cartões no formato de escolhas.js; `aplicarAltar(j,op)`; a última opção é sempre "Recusar").
- Relíquias (js/reliquias.js, dados/reliquias.js): `j.reliquias=[ids]`; `RELIQUIAS[id]={id,nome,desc,cor}`; aparecem no HUD, no fim da run (`resumo.reliquias`) e no códex. `avisar('reliquia',id)`.
