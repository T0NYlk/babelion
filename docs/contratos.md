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

# RODADA 2 (vale sobre tudo o que estiver acima)
Números, nomes e textos fechados do pedido do usuário são lei.

## Posse de arquivos (ninguém edita arquivo alheio; precisou? peça ao orquestrador na entrega)
| Dono | Arquivos |
|---|---|
| orquestrador | js/jogo.js, jogador.js, patrocinadores.js, progresso.js, save.js, escolhas.js, placar.js, falas.js, main.js, config.js, depuracao.js, conquistas.js, tutorial.js, reliquias.js, dados/{patrocinadores,falas,loja,conquistas,reliquias}.js, testes/simulador.mjs, docs, README |
| RUNAS | js/runas.js, js/magias.js, js/magias_novas.js, js/sinergias.js, js/dados/{magias,runas,sinergias}.js, js/ui/montagem.js, css/montagem.css, js/arte/magias_novas.js, testes/{runas,magias,matriz}.test.mjs |
| DEUSES (magias temáticas) | js/magias_deuses.js, js/dados/magias_deuses.js, js/arte/magias_deuses.js, testes/magias_deuses.test.mjs |
| GAMEPLAY | js/inimigos.js, js/chefes.js, js/andares.js, js/perigos.js, js/eventos.js, js/dados/{inimigos,areas}.js, testes/{andares,inimigos,eventos,chefes}.test.mjs |
| MUNDO (arte) | js/arte/{arena,inimigos,cacador,render,efeitos,formas,nivel3,titulo}.js, js/arte/criaturas*.js |
| UI | js/ui/* (menos montagem.js), js/arte/retrato.js, css/{estilo,telas}.css, index.html, js/audio.js, js/compartilhar.js |

## Dano, status e placar (js/jogo.js, pronto)
- `j.ferir(e, dano, origem)`; `origem` SEMPRE preenchida: `{magia, fase}`, `{magia:null, passiva:true}`, `{magia:null, reliquia:id}`; `null` só para ambiente. Extras: `clone:true` (explosão de clone), `raio:true` (raio que conta para Iansã), `entreInimigos:true` (quem bate é criatura encantada ou em discórdia; conta para Éris), `aura`.
- `j.aplicar(e, tipo, dur, {f, dps, mult, origem})` é o ÚNICO jeito de pôr status: `teia preso gelo lento sono cego marca queima encanto discordia`. Campos homônimos em `e` = segundos restantes. Chefes resistem sozinhos (viram lentidão curta). `e.encantoO`/`e.discordiaO`/`e.queimaO` = origem de quem causou.
- Comportamento por status (GAMEPLAY implementa): `gelo` parado e não ataca; `sono` idem, mas acorda ao receber dano de golpe direto (não de queima), depois de pelo menos 0,6 s; `cego` erra: anda sem rumo e não mira; `encanto` é ALIADO: não fere o caçador, persegue e fere outros inimigos com `{...e.encantoO, entreInimigos:true}` (objeto reaproveitado), não conta como vivo para abrir a escada e morre quando a sala acaba; `discordia` ataca inimigos próximos e é atacado, mas ainda pode ferir o caçador. Dano entre inimigos usa `e.dano * 2.2 * j.escalaNivel()`, com intervalo de 0,5 s.
- `j.zona(..., {origem})`: zonas sem magia dona carregam `z.origem`. Campos livres: `z.a, z.b, z.c, z.alvo`.
- `j.placar`/`tabelaDano(j)` (js/placar.js) → `[{tipo:'magia'|'passiva'|'reliquia'|'ambiente', id, nome, cor, nivel, runas:[ids], dano, pct, abates, maior, mvp}]`, já ordenada.

## Magias: 20 gerais/iniciais antigas + 6 novas + 30 temáticas novas
- ids gerais novas: `singularidade, serpenteArcana, totem, minas, bumerangue, familiar`. Temáticas: `PATROCINADORES[id].magias` = [inicial, favor 2, favor 4].
- `js/dados/magias_deuses.js` exporta `MAGIAS_DEUSES` (mesmo formato de MAGIAS); `js/dados/magias.js` o espalha em `MAGIAS`. Campo novo em toda magia: `arq` = `projetil | zona | orbita | feixe | invocacao | explosao`. `inicial` = id do deus dono para TODAS as temáticas (não só a inicial), null nas gerais.
- Formas e zonas novas: `registrarForma(nome,{lancar,manter})` e `registrarZona(tipo, atualizar)` de js/magias.js (RUNAS pode evoluir essas funções; a assinatura fica).
- Fase (`f`, saída de `compilar`): `qtd, danoMult, areaMult, velMult, perfura` e contadores `persegue rastro prisao queimadura vendaval ilusao tormenta atraso drenar crescer orbitar retornar congelar vampirismo sobrecarga espelho gravidade execucao reflexo cinzas caos pesadelo forja mare`; gatilhos `aoAcertar aoMatar aoDisparar`.
- Toda forma nova deve: ferir só por `golpear/golpearArea` (é lá que RUNAS aplica as runas de impacto), respeitar `f.qtd`, `areaDe`, `danoDe`, `f.velMult`, chamar `reagir` quando acertar por projétil e ler `f.persegue/perfura/crescer/rastro` no que fizer sentido. Runas que mudam geometria (orbitar, retornar, espelho, gravidade...) são resolvidas por RUNAS em pontos comuns (`golpear`, `lancar`, `mantido`): não precisam de código por magia, mas a matriz (testes/matriz.test.mjs) inclui todas e acusa no-op.
- ids de runas novas: `orbitar retornar congelar vampirismo sobrecarga espelho gravidade execucao` e temáticas `reflexo`(bastet) `cinzas`(shiva) `caos`(eris) `pesadelo`(morfeu) `forja`(hefesto) `mare`(iara).
- `js/sinergias.js`: `sinergiasDe(slots)` → `[{id,nome,desc,runas:[a,b]}]` (puro), com efeito mecânico real além das duas runas somadas.

## Áreas e inimigos (js/dados/areas.js pronto; ids de inimigos e chefes estão lá)
- `j.ordemAreas` = sorteio da run; `j.andar.area = {...AREAS[id], numero, romano}`; `j.andar.areaNova` true no 1º andar de cada área. Andares 1–5 = área I, 6–10 = II... chefe da área no 5º, 10º...
- Perigos: js/perigos.js exporta `iniciarPerigos(j)`, `atualizarPerigos(j,dt)` (chamados por andares.js) e usa `telegraphs` e zonas hostis `poca`(akan), `geloLiso`(nordica), `areiaMovedica`(egipcia), `ventania`(brasileira: z.ang direção), efeito `pilar`(xintoista), `mandala`(hindu, anel), linhas telegrafadas para `obsidiana`(mexica) e `colunas`(grega). Perigos nunca ferem sem aviso.
- Para o caçador: `j.perigoVel` (multiplicador), `j.perigoAtrito` (0..1, gelo), `j.perigoEmpX/Y` (px/s). O jogador já os lê; perigos.js define a cada quadro.
- Para o desenho: `e.alt` (altura de voo, px), `e.oculto` 0..1 (enterrado/invisível), `e.escudoAng` (rad do escudo frontal ou null), `e.fase2` (nagual transformado, fúria), `e.estado`. Chefe em fúria: `e.fase2=true` abaixo de 30%.

## Missão, favor, essência (pronto)
- Tela `missao`: `opcoesMissao(j)`, `SE_FALHAR`, `aceitarMissao(j,'facil'|'dificil')` e `concluirTela()`. HUD: `j.missao {prog, alvo, texto, dificil, cumprida}`, `textoMissao(j)`. Eventos `progresso`, `missao`, `garantida`.
- Tela `recompensa` recebe `{dificil, runa}`: difícil já foi creditada, só celebrar; fácil oferece `gerarRecompensas(j)`.
- `j.essencia` em risco, `j.garantida`, `j.essenciaSeTerminar('morte')` = quanto fica se morrer agora.
- Favor: `nivelFavor, proximoFavor, desbloqueiosFavor, NIVEIS_FAVOR` (progresso.js). `resumo.favor={progresso,cumpriu,chefes,mult,total}`; a tela `fim` recebe também `recorde, favorNovos:[{nivel,texto}]`.
- Falas: `falaDePacto(save,id)`, `falaDe(save,id,contexto)`, `falaDeFim(save,id,resumo)`.
- Escolhas: cartão `{tipo,nome,desc,muda,cor,raridade,deus,tag}`.

## Registros de desenho
js/arte/magias_novas.js e js/arte/magias_deuses.js exportam `CARIMBOS, PX, ZONAS, EFEITOS` no formato de js/arte/nivel3.js; js/arte/efeitos.js (MUNDO) os junta. Assinaturas: `ZONAS[tipo](fx,g,z,t,fim)`, `EFEITOS[tipo](fx,g,e,k,s,sai)`.

## Estados para o desenho (entregue por GAMEPLAY)
- Inimigos: `e.alt, e.oculto, e.escudoAng, e.fase2, e.ang`, `e.filho` (cria/ressurgido), `e.animo>0` (apressado pelo Curupira). `e.estado`: `anda mira investida carga pausa salto some sob vira`; chefes também `invoca sopro`. Saci em `investida` = redemoinho. `bloqueia(e,dx,dy)` (js/inimigos.js): projétil viajando em (dx,dy) bate no escudo.
- `e.ataque` dos chefes: `investida rastejo pisao estilhacos invocacao leque ondas chuva salto ganchos porrete fogos bote mergulho espiral cerco succao`.
- Projéteis inimigos: `q.cor`, `q.guia>0` (fogo-fátuo), `q.bomba>0` com `q.alt` (arco; sombra no chão).
- Efeito `golpeLinha` (x,y → x2,y2; r = meia largura). Zona `brasaInimiga`: `z.a` 0..1 aviso, acesa em 1.
- Perigos `poca geloLiso areiaMovedica ventania mandala`: `z.a<1` é aviso, ainda não age; `ventania` usa `z.ang`; `mandala`: `z.r` raio de fora, `z.b` largura do anel, `z.fase=1` aceso. `j.andar.lentoT>0` = caçador enfaixado.

## Magias: registros e escudo (entregue por RUNAS)
- `registrarProjetil(forma, fn)`, `registrarZona(tipo, fn, {guiada})`; campos `faz` e `continua` nas magias orientam a descrição gerada.
- Escudo frontal: projétil de frente some sem dano nem eventos; a runa Perfurar ignora (a perfuração nativa não); feixe, órbita, explosão e zona causam 30% de frente.
- `testes/bancada.mjs` é o auxiliar da matriz; runas de chance garantem ativação após 2,6 s sem agir.

## Câmera e regra do visível (2.1)
- `js/camera.js` é lógica pura. `j.vista = {x,y,w,h}` é o retângulo visível; `render.js` só informa o tamanho (`definirJanela`) e desenha a partir dele.
- Nada do caçador alcança quem está fora da tela: `j.maisProximo` só devolve quem está bem dentro dela, `tocavel(e)` recusa `e.fora`, e `j.ferir`/`j.aplicar` recusam golpes com `origem` fora dela. Forma nova de magia que use essas funções já obedece.
- Projétil some ao sair da tela (bumerangue e Retornar voltam da beira). Zona com `magia` ou `origem` é presa à tela por `prenderNaTela`; rastro que sai, some.
- Inimigo com `e.fora` só se aproxima (`aproximar`). Única exceção: quem já pulou termina o pulo, porque a queda está marcada na tela.
- Em teste com cena montada à mão, chame `definirJanela(j, 1000, 1800)` para a arena inteira valer. A regra é vigiada por `testes/camera.test.mjs`.

# RODADA 3 (vale sobre tudo o que estiver acima)
## Posse de arquivos (ninguém edita arquivo alheio; precisou? peça ao orquestrador na entrega)
| Dono | Arquivos |
|---|---|
| orquestrador | js/{jogo,save,progresso,eventos,objetivos,desbloqueios,escolhas,main,config,camera,depuracao,andares}.js, js/dados/{areas,chefes,eventos,cosmeticos,loja,inimigos}.js, testes/{save,meta,eventos,rodada3,andares,camera}.test.mjs, testes/{simulador.mjs,navegador.cjs}, docs, README |
| RUNAS | js/{runas,magias,magias_novas,magias_deuses,sinergias}.js, js/dados/{runas,sinergias}.js, js/ui/montagem.js, css/montagem.css, ícones de runa em js/ui/icones_runas3.js, testes/{runas,magias,matriz,sinergias}.test.mjs, testes/bancada.mjs |
| CHEFES | js/chefes.js, js/chefes/*.js, testes/chefes.test.mjs |
| CRIATURAS | js/inimigos.js, js/criaturas3.js, js/perigos.js, testes/{inimigos,perigos}.test.mjs, testes/auditor.mjs |
| ARTE-CHEFES | js/arte/criaturas_chefes.js, js/arte/chefes*.js, js/arte/cena.js |
| ARTE-MUNDO | js/arte/{arena,arena_temas,arena_temas3,inimigos,criaturas,criaturas_a,criaturas_b,criaturas_c,criaturas_base,nivel3,efeitos,cosmeticos,cacador,render,formas}.js |
| UI-TELAS | js/ui/{pager,ui,telas,hud,loja,inicio}.js, css/{estilo,telas,inicio,pager}.css, index.html, js/arte/titulo.js, js/audio.js, testes/pager.test.mjs, testes/telas.cjs |
| CÓDEX | js/ui/{codex,meta}.js, css/codex.css, js/dados/codex.js, testes/codex.test.mjs |

## Save versão 3 e loja (prontos)
- Runa temática só vem do Favor 1; `comprarRuna(save,id)` só aceita runa geral com campo `preco` em dados/runas.js. `runasDaLoja()`, `runaLiberada(save,id)`.
- `save.contagem[id]` = abates; `save.vistos` inclui criatura/chefe encontrado (ao surgir), área visitada, magia, runa e relíquia. Encontrado = em `vistos`; derrotado = `contagem[id] > 0`.
- `save.migracao = {essencia, itens:[nomes]}`: se `essencia > 0`, a tela inicial mostra UMA vez o resumo da devolução e zera (`{essencia:0, itens:[]}` + `app.salvar()`).
- `MELHORIAS` = vida, dash, essencia, reroll. `COSMETICOS` (dados/cosmeticos.js), `comprarCosmetico`, `equiparCosmetico`, `save.equipado = {rastro, aura}`.
- `j.rerolls` = trocas que restam; `rerolar(j)` (escolhas.js) → novas 3 opções ou null. A tela `nivel` mostra o botão só se `j.rerolls > 0`.
- `aberto(grupo,id)` (js/desbloqueios.js) = flags de acesso fora do save. Nada de anúncio, preço real ou texto sobre pagamento.
- `proximoObjetivo(save)` → `{tipo, texto, detalhe, prog, alvo, deus}`.

## Eventos (prontos; js/eventos.js)
- `j.evento = null | {tipo, nome, frase, cor, x, y, r, estado, t, progresso, resta, modo, premio}`; tipo `altar mercador fonte desafio tempestade chuva portal`; estado `aviso` (conta `resta`, começa sozinho; só tempestade e chuva), `espera`, `ativo`, `feito`. `tempestade.modo`: `eclipse ventania bruma`; `desafio.modo`: `sobreviver elite`.
- Tela `evento`: `dados = {tipo, nome, frase, cor, ops}`; cartão de escolhas.js + `preco`, `custo`, `vendido`, `falta`. Toque → `aplicarEvento(j, op, ops)` → `'fecha'` (concluirTela) ou `'fica'` (redesenhar com os mesmos ops).
- Gema com `g.expira > 0` some quando `g.t > g.expira`: pisca nos últimos 2 s.

## Chefes
- `CHEFES[id].titulo`. Fases: `e.fase` 1 (acima de 50%), 2 (abaixo de 50%), 3 (fúria, abaixo de 30%); `e.fase2 = true` continua significando fúria. `e.partes` = partes/armadura quebradas (0, 1 ao entrar na fase 2, 2 na fúria). `e.dor` 0..1 = reação a dano, decai sozinha.
- Entrada: `j.cena = {tipo:'entrada', id, nome, titulo, t, dur}`; enquanto `t < dur` o chefe é intocável e inofensivo e a luta não começa; quem cria é CHEFES, quem soma `t` é jogo.js. Vitória: `j.cena = {tipo:'vitoria', id, t, dur, x, y, cor}` por `CELEBRACAO` s antes da tela `chefe` (jogo.js, pronto).
- Estados e ataques para o desenho: `e.estado`, `e.ataque`, `e.estT` (tempo restante), `e.estDur` (duração total do estado, para 0..1), `e.ang`, `e.vx/vy`, `e.alt`, `e.oculto`.
- Obstáculo do chefe: zona `obstaculo` (x,y,r,t,dur,cor; `z.a<1` é aviso, `z.b` = variante 0..11 pela área) bloqueia o passo do caçador; zona sem magia nem origem.

## Perigos novos
`canais` zona `canal` (x,y; `z.ang` direção da corrente, `z.r` meia largura, `z.b` meio comprimento, `z.a<1` enchendo), `nevoa` (`j.andar.nevoa` 0..1; o desenho escurece longe do caçador e mostra contorno), `mareLava` zonas `mare` (`z.b` 0 esq, 1 dir, 2 base; `z.r` = quanto avança; `z.a<1` aviso) e `lava` (círculo, `z.a<1` aviso), `nevasca` (usa `geloLiso` e `j.andar.nevasca = {a:0..1 aviso, forca:0..1, ang}`).

# RODADA 4 (vale sobre tudo o que estiver acima)
## Posse de arquivos (ninguém edita arquivo alheio; precisou? peça ao orquestrador na entrega)
| Área | Arquivos |
|---|---|
| ORQUESTRADOR | js/*.js (lógica, menos js/tutorial.js), js/dados/*, index.html, docs, testes/rodada4.test.mjs |
| LOJA | js/ui/loja.js, css/loja.css (novo), testes/loja.cjs |
| COSMÉTICOS | js/arte/cosmeticos.js, js/arte/cacador.js, js/arte/trajes.js (novo) |
| TELAS | js/ui/{ui,telas,hud,casca,pager,pecas,tabela,montagem,inicio,favor,evento}.js, js/tutorial.js, css/{estilo,telas,inicio,montagem}.css, js/arte/retrato.js |
| LIVRO | js/ui/{codex,feitos,ajustes}.js, css/{codex,feitos,ajustes}.css (os dois últimos novos), js/arte/titulo.js (temas da torre) |
| CHEFES | js/arte/chefes*.js |
| MUNDO | js/arte/{arena,arena_temas,arena_temas3,mundo3,inimigos,criaturas_*,render,cena}.js |
CSS novo: o dono injeta o `<link>` como js/ui/montagem.js faz (`garantirEstilo`); nada em index.html.
## Loja (pronta na lógica; js/progresso.js, js/dados/loja.js, js/dados/cosmeticos.js)
- `niveisMelhoria(save,id)` → `[{nivel,preco,tem,especial,nome,efeito}]`; `custoRestante(save,id)`; `travaMelhoria(save,id)` → `null | {texto,prog,alvo}` (Mãos de Ouro pede 5 chefes do 4º nível em diante); `resumoLoja(save)` → `{total,gasto,falta,pct}`; `aVenda(save)` → compras possíveis, da mais barata à mais cara, `{grupo,id,nome,preco,trava}`.
- Magias à venda: `magiasDaLoja()`, `comprarMagia(save,id)`, ação de interface `comprarMagia`. Só magias novas têm `preco`; as antigas seguem no sorteio de todos.
- Os últimos níveis de cada dom são `especial` e mudam o jogo: escudo por andar e sua explosão; rastro do dash; essência que vem sozinha; quarta opção e opção rara garantida (a tela de nível pode ter QUATRO cartões).
- Cosméticos: `TIPOS_COSMETICO` = skin, rastro, aura, moldura, tema, titulo; `save.equipado[tipo]` = id ou ''. Skins têm `deus`; rastros e auras novos têm `area`. Nada disso muda a força.
- `app.desistir()` encerra a run pela pausa com motivo `abandono` e mostra a tela `fim` (ação `sairTitulo` passa a chamar isso).
- Deuses: `js/desbloqueios.js` `MODO_TESTE` e `CONDICAO_DEUS`; `condicaoDeus`, `comprarDeus` prontos e sem uso enquanto MODO_TESTE for true. Não mostrar na interface.
## Desenho compartilhado
- COSMÉTICOS exporta de js/arte/cosmeticos.js: `previaCosmetico(canvas,id,t,deus)` (todos os tipos menos titulo) e `previaCacador(canvas,{skin,rastro,aura,deus},t)` (prévia grande, caçador inteiro andando e dando dash). `desenharAura` e `desenharRastro` mantêm a assinatura. O caçador recebe o traje por `save.equipado.skin` (render.js já passa `j.save`; se precisar de argumento novo em `desenharCacador`, MUNDO liga: combine pela assinatura `opcoes.skin`).
- LIVRO desenha a moldura equipada nos cartões do códex e o tema equipado na torre do Início (`save.equipado.tema`).
- Placar: linhas novas `tipo:'dom'` (ids `vida`, `dash`); a tabela de dano usa um ícone próprio.

# RODADA 5 (vale sobre tudo o que estiver acima)
## Posse de arquivos
| Área | Arquivos |
|---|---|
| ORQUESTRADOR | js/*.js (menos js/audio.js, js/musica*.js, js/tutorial.js), js/chefes/*, js/dados/*, index.html, docs, testes/rodada5.test.mjs |
| CHEFES A | js/arte/chefes_rig.js, js/arte/chefes_a.js, js/arte/criaturas_chefes.js, js/arte/cena.js |
| CHEFES B | js/arte/chefes_b.js |
| CHEFES C | js/arte/chefes_c.js |
| MÚSICA | js/audio.js, js/musica*.js (novos), testes/musica.* |
| TELAS | js/ui/{ui,telas,hud,casca,pager,pecas,tabela,montagem,inicio,favor,evento,dialogo,ajuda}.js, js/tutorial.js, css/{estilo,telas,inicio,montagem}.css, js/arte/retrato.js, testes/telas.cjs |
| LOJA | js/ui/loja.js, css/loja.css, testes/loja.cjs, js/arte/{cosmeticos,cacador,trajes}.js, js/ui/{icones,icones_runas3}.js, js/arte/{inimigos,criaturas_a,criaturas_b,criaturas_c,criaturas_base}.js |
| LIVRO | js/ui/{codex,feitos,ajustes}.js, css/{codex,feitos,ajustes}.css, testes/codex.cjs |
## Chefes
- `ESCALA` em js/arte/chefes_rig.js encolhe só o desenho (2,5 a 3 caçadores de altura). `e.r` (toque e acerto), tempos e golpes não mudam: a aura no chão mostra essa área.
- `def.mat(g, nome, x0, y0, x1, y1, f)`: material do chefe, pintado uma vez sobre cada parte pronta e recortado nela (source-atop). Peças ao vivo (tubos) recebem o material na própria pose.
## Linguagem visual limpa (todas as telas)
- Uma borda por cartão: ou contorno fino, ou fundo, nunca moldura dentro de moldura. Padrão pontilhado/tecido só no fundo da tela, nunca dentro de cartão.
- Dourado só para a ação principal e para raridade/conquista. Título e ícone comuns em branco ou lilás.
- Texto secundário com 14 px ou mais e contraste de 4,5:1 ou mais. Vão entre cartões de 12 px ou mais. Selo pequeno em vez de frase repetida.
- Arte nunca cortada no topo de cartão ou resumo (rosto e cabeça inteiros). Alvo de toque de 44 px.
- `PATROCINADORES[id].linha` = quem é o deus, frase fixa sem ponto final.
## Música
- `app.som`: `musica(estado)` ('titulo'|'andar'|'chefe'|'fim'), `definirArea(id)`, `definirPacto(deusId)`, `definirTensao({ andar, fase, furia })`, chamados pela interface e pelo main.
