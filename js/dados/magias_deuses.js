// Conteúdo: magias temáticas da rodada 2 (js/magias_deuses.js executa). Mesmo formato de js/dados/magias.js.
// inicial = deus dono; faz = [singular, plural]: o que a magia já faz sem runas, para a descrição gerada.
// Campos extras de `base` (elos, saltos, encantos...) são explicados na forma correspondente.
const m = (id, nome, inicial, arq, cor, g, sing, plur, verbo, desc, faz, base) => [id, { id, nome, forma: id, arq, cor, inicial, sing, plur, g, verbo, desc, faz, base: { vel: 1, qtd: 1, perfura: 0, ...base } }];

export const MAGIAS_DEUSES = Object.fromEntries([
  // Anansi
  m('fio', 'Fio do Destino', 'anansi', 'feixe', '#E9C46A', 'm', 'fio', 'fios', 'Estende', 'Liga até 5 inimigos. O que fere um fere os outros.',
    ['amarra até 5 inimigos e reparte o dano entre eles', 'amarram até 5 inimigos e repartem o dano entre eles'], { dano: 11, intervalo: 3.4, raio: 190, dur: 4.5, alcance: 340, elos: 5 }),
  m('historias', 'Armadilha de Histórias', 'anansi', 'invocacao', '#B98BFF', 'm', 'livro aberto', 'livros abertos', 'Deixa no chão', 'Um livro que conta segredos: atrai, prende e fecha com força.',
    ['atrai e prende inimigos', 'atraem e prendem inimigos'], { dano: 9, intervalo: 5.2, raio: 165, dur: 4, alcance: 300 }),
  // Amaterasu
  m('espelhoSagrado', 'Espelho Sagrado', 'amaterasu', 'orbita', '#FFE08A', 'm', 'espelho', 'espelhos', 'Ergue ao seu redor', 'Um espelho de bronze devolve projéteis e lança feixes de sol.',
    ['devolve projéteis inimigos', 'devolvem projéteis inimigos'], { dano: 20, intervalo: 6, vel: 470, raio: 23, dur: 6, alcance: 400 }),
  m('amanhecer', 'Amanhecer', 'amaterasu', 'explosao', '#FF8F5A', 'm', 'nascer do sol', 'nasceres do sol', 'Provoca', 'O sol nasce em você: cega e queima todos por perto.',
    ['cega e queima', 'cegam e queimam'], { dano: 34, intervalo: 4.6, raio: 185, dur: 0.55, alcance: 0 }),
  // Quetzalcóatl
  m('serpenteVento', 'Serpente de Vento', 'quetzalcoatl', 'projetil', '#3FE0B8', 'f', 'serpente de vento', 'serpentes de vento', 'Solta', 'Uma serpente emplumada cruza a arena e leva tudo no caminho.',
    ['cruza a arena e empurra quem toca', 'cruzam a arena e empurram quem tocam'], { dano: 60, intervalo: 3, vel: 360, raio: 34, dur: 3.2, alcance: 420 }),
  m('penas', 'Chuva de Penas', 'quetzalcoatl', 'zona', '#4FD6F0', 'f', 'chuva de penas', 'chuvas de penas', 'Derrama', 'Penas afiadas caem sem parar sobre um grupo.',
    ['crava penas em quem está embaixo', 'cravam penas em quem está embaixo'], { dano: 14, intervalo: 2.7, raio: 92, dur: 1.9, alcance: 340 }),
  // Loki
  m('mascaras', 'Máscaras', 'loki', 'invocacao', '#D8C24A', 'f', 'máscara', 'máscaras', 'Joga', 'Cercado, você troca de lugar com a máscara, que explode.',
    ['explode e, se você estiver cercado, troca de lugar com você', 'explodem e, se você estiver cercado, uma troca de lugar com você'], { dano: 52, intervalo: 2.6, raio: 92, dur: 0.9, alcance: 420 }),
  m('chamasVerdes', 'Chamas Verdes', 'loki', 'projetil', '#54F08A', 'f', 'chama verde', 'chamas verdes', 'Acende', 'Um fogo verde pula de inimigo em inimigo.',
    ['pula entre até 6 inimigos e queima', 'pulam entre até 6 inimigos e queimam'], { dano: 15, intervalo: 1.7, vel: 400, raio: 22, dur: 3, alcance: 360, saltos: 6 }),
  // Iansã
  m('espadaCobre', 'Espada de Cobre', 'iansa', 'projetil', '#FF9C5A', 'm', 'corte de vento', 'cortes de vento', 'Lança', 'Um corte largo de vento avança e solta faísca no primeiro alvo.',
    ['varre um arco largo e solta uma faísca', 'varrem um arco largo e soltam faíscas'], { dano: 26, intervalo: 1.15, raio: 24, dur: 0.44, alcance: 205 }),
  m('vendavalSagrado', 'Vendaval Sagrado', 'iansa', 'orbita', '#FF6B52', 'm', 'ciclone', 'ciclones', 'Chama', 'Um ciclone vermelho anda ao seu lado e cospe raios.',
    ['acompanha você, arrasta inimigos e solta raios', 'acompanham você, arrastam inimigos e soltam raios'], { dano: 9, intervalo: 6.5, vel: 210, raio: 76, dur: 6.5, alcance: 340 }),
  // Cronos
  m('reverso', 'Reverso', 'cronos', 'invocacao', '#9DB8FF', 'm', 'eco do passado', 'ecos do passado', 'Solta', 'Seu eco refaz seus passos e fere. Ferido, você volta 2 s e se cura.',
    ['refaz seus últimos passos; se você se ferir, o tempo volta 2 segundos', 'refazem seus últimos passos; se você se ferir, o tempo volta 2 segundos'], { dano: 24, intervalo: 2.6, raio: 74, dur: 1, alcance: 320, recarga: 14 }),
  m('areiaTempo', 'Areia do Tempo', 'cronos', 'zona', '#E3C27A', 'f', 'poça de areia', 'poças de areia', 'Derrama', 'Quem pisa envelhece: o dano cresce a cada segundo.',
    ['envelhece quem pisa, com dano cada vez maior', 'envelhecem quem pisa, com dano cada vez maior'], { dano: 7, intervalo: 3.9, raio: 104, dur: 6, alcance: 320 }),
  // Bastet
  m('garras', 'Garras do Nilo', 'bastet', 'explosao', '#FFCB52', 'f', 'garra dourada', 'garras douradas', 'Golpeia com', 'Três unhas de ouro rasgam quem chega perto.',
    ['rasga de perto', 'rasgam de perto'], { dano: 24, intervalo: 0.6, raio: 58, dur: 0.24, alcance: 175 }),
  m('olhoBastet', 'Olho de Bastet', 'bastet', 'invocacao', '#2FD8C4', 'm', 'olho', 'olhos', 'Abre', 'Marca o inimigo mais forte, que passa a sofrer 40% a mais.',
    ['marca o inimigo mais forte', 'marcam os inimigos mais fortes'], { dano: 19, intervalo: 5.5, raio: 36, dur: 5.5, alcance: 420 }),
  m('gatos', 'Dança dos Gatos', 'bastet', 'invocacao', '#7FF0DA', 'm', 'gato espectral', 'gatos espectrais', 'Chama', 'Gatos espectrais saltam de um inimigo para o outro.',
    ['salta de inimigo em inimigo', 'saltam de inimigo em inimigo'], { dano: 8, intervalo: 6.5, vel: 330, raio: 28, dur: 6.5, alcance: 330, qtd: 2 }),
  // Shiva
  m('danca', 'Dança da Destruição', 'shiva', 'explosao', '#FF7A3C', 'm', 'pulso de fogo', 'pulsos de fogo', 'Marca o ritmo com', 'Pulsos de fogo em ritmo de dança; o terceiro é o mais forte.',
    ['fere em roda; a cada três, um vem maior', 'ferem em roda; a cada três, um vem maior'], { dano: 22, intervalo: 1.1, raio: 130, dur: 0.42, alcance: 0 }),
  m('terceiroOlho', 'Terceiro Olho', 'shiva', 'feixe', '#FFA24D', 'm', 'feixe incandescente', 'feixes incandescentes', 'Abre', 'Um feixe incinera tudo em linha reta.',
    ['incinera uma linha inteira', 'incineram uma linha inteira'], { dano: 14, intervalo: 2.7, raio: 17, dur: 0.85, alcance: 440 }),
  m('cinzasLotus', 'Cinzas e Lótus', 'shiva', 'zona', '#F08AB8', 'f', 'nuvem de cinzas', 'nuvens de cinzas', 'Espalha', 'A cinza fere; depois vira um lótus que cura ao toque.',
    ['fere e depois floresce em um lótus que cura', 'ferem e depois florescem em lótus que curam'], { dano: 9, intervalo: 4.4, raio: 88, dur: 3.2, alcance: 300 }),
  // Éris
  m('maca', 'Maçã da Discórdia', 'eris', 'explosao', '#FFC93C', 'f', 'maçã dourada', 'maçãs douradas', 'Arremessa', 'Onde a maçã cai, os inimigos brigam entre si.',
    ['põe inimigos para brigar entre si', 'põem inimigos para brigar entre si'], { dano: 21, intervalo: 2, raio: 88, dur: 0.5, alcance: 360, briga: 4.5 }),
  m('discordiaMaior', 'Discórdia Maior', 'eris', 'zona', '#E0708A', 'm', 'círculo de intriga', 'círculos de intriga', 'Traça', 'Dentro do círculo, todos se atacam.',
    ['faz todos dentro dele se atacarem', 'fazem todos dentro deles se atacarem'], { dano: 8, intervalo: 6.2, raio: 142, dur: 4.6, alcance: 320 }),
  m('convite', 'Convite Indesejado', 'eris', 'invocacao', '#F2A03C', 'm', 'penetra de elite', 'penetras de elite', 'Convida', 'Uma criatura de elite luta ao seu lado, sem modos.',
    ['luta por você e espalha confusão', 'lutam por você e espalham confusão'], { dano: 20, intervalo: 10.5, raio: 68, dur: 9, alcance: 520 }),
  // Morfeu
  m('areiaSono', 'Areia do Sono', 'morfeu', 'zona', '#B9A5FF', 'm', 'punhado de areia', 'punhados de areia', 'Sopra', 'Adormece um grupo; no fim do sono, um pesadelo golpeia.',
    ['adormece um grupo e termina em um golpe', 'adormecem um grupo e terminam em um golpe'], { dano: 38, intervalo: 2.7, raio: 88, dur: 1.25, alcance: 340, sono: 2.4 }),
  m('pesadeloVivo', 'Pesadelo Vivo', 'morfeu', 'invocacao', '#8F6BFF', 'm', 'pesadelo', 'pesadelos', 'Desperta', 'Quem dorme vira sombra e luta por você.',
    ['faz um adormecido virar sombra aliada', 'fazem adormecidos virarem sombras aliadas'], { dano: 15, intervalo: 3.2, raio: 56, dur: 6, alcance: 400 }),
  m('sonhoLucido', 'Sonho Lúcido', 'morfeu', 'invocacao', '#D9C8FF', 'f', 'cópia sonhada', 'cópias sonhadas', 'Sonha', 'Uma cópia sua ataca junto com você.',
    ['anda com você e atira estrelas', 'andam com você e atiram estrelas'], { dano: 20, intervalo: 7, vel: 430, raio: 8, dur: 7, alcance: 400 }),
  // Hefesto
  m('torreta', 'Torreta Forjada', 'hefesto', 'invocacao', '#FFA04A', 'f', 'torreta de bronze', 'torretas de bronze', 'Monta', 'Uma torreta de bronze atira sozinha por alguns segundos.',
    ['atira rebites no inimigo mais próximo', 'atiram rebites nos inimigos mais próximos'], { dano: 16, intervalo: 4.8, vel: 520, raio: 7, dur: 10, alcance: 330, cadencia: 0.52 }),
  m('martelo', 'Martelo do Olimpo', 'hefesto', 'explosao', '#E8803A', 'm', 'martelo gigante', 'martelos gigantes', 'Derruba', 'Um martelo gigante cai sobre a área marcada.',
    ['esmaga e atordoa a área marcada', 'esmagam e atordoam a área marcada'], { dano: 54, intervalo: 2.9, raio: 96, dur: 0.75, alcance: 340 }),
  m('automatos', 'Autômatos', 'hefesto', 'invocacao', '#D99A4E', 'm', 'servo de bronze', 'servos de bronze', 'Liga', 'Dois servos de bronze avançam e batem de perto.',
    ['caça e esmurra quem se aproxima', 'caçam e esmurram quem se aproxima'], { dano: 15, intervalo: 9, vel: 165, raio: 46, dur: 9, alcance: 320, qtd: 2 }),
  // Iara
  m('canto', 'Canto da Iara', 'iara', 'explosao', '#46E0C0', 'f', 'onda de canto', 'ondas de canto', 'Entoa', 'Fere quem ouve e encanta até dois para lutar por você.',
    ['fere em volta e encanta os 2 primeiros a ouvir', 'ferem em volta e encantam os 2 primeiros a ouvir'], { dano: 22, intervalo: 1.6, raio: 158, dur: 0.6, alcance: 0, encantos: 2, encanta: 4.5 }),
  m('correnteza', 'Correnteza', 'iara', 'zona', '#3EA8F0', 'm', 'rio', 'rios', 'Abre', 'Um rio atravessa a arena e arrasta quem estiver nele.',
    ['atravessa a arena e arrasta inimigos', 'atravessam a arena e arrastam inimigos'], { dano: 11, intervalo: 4.3, raio: 56, dur: 2.8, alcance: 380 }),
  m('beijoRio', 'Beijo do Rio', 'iara', 'invocacao', '#FF8FB0', 'm', 'beijo', 'beijos', 'Manda', 'Encanta o inimigo mais forte para lutar por você.',
    ['encanta o inimigo mais forte', 'encantam os inimigos mais fortes'], { dano: 20, intervalo: 7.5, vel: 430, raio: 62, dur: 7, alcance: 460 }),
]);
