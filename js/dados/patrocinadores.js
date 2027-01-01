// Conteúdo: deuses patrocinadores. Passivas e missões em código: js/patrocinadores.js.
export const PATROCINADORES = {
  anansi: {
    id: 'anansi', nome: 'Anansi', titulo: 'A Aranha que Trapaceia', origem: 'Mitologia akan',
    cor: '#5B2EE5', corClara: '#B79CFF', retrato: 'assets/retratos/anansi.webp', foco: '50% 32%',
    magia: 'teia', runa: 'prisao', desbloqueio: null, estilo: 'Controle de campo',
    passiva: 'Inimigos presos em teia sofrem 35% mais dano de todas as fontes.',
    missaoTexto: 'Prenda 30 inimigos ao mesmo tempo em teias.', missaoAlvo: 30,
    falas: {
      pacto: 'Toda torre é uma teia, querido. Só muda quem está no centro dela.',
      missao: 'Quero trinta tolos grudados de uma vez. Um de cada vez é pesca; trinta é história.',
      recompensa: 'Viu? Eles vieram sozinhos. Escolha seu prêmio antes que eu invente outro preço.',
      chefe: 'O grandão caiu na história. Agora me diga: você sabe a hora de ir embora?',
      morte: 'Que final bonito. Vou contar do meu jeito, claro.',
      saida: 'Saiu andando, rico e inteiro. Ninguém vai acreditar. Por isso é uma boa história.',
    },
  },
  amaterasu: {
    id: 'amaterasu', nome: 'Amaterasu', titulo: 'A Luz que Não se Curva', origem: 'Xintoísmo',
    cor: '#E8B84B', corClara: '#FFE3A0', retrato: 'assets/retratos/amaterasu.webp', foco: '50% 30%',
    magia: 'circulo', runa: 'queimadura', desbloqueio: null, estilo: 'Posicionamento',
    passiva: 'Ficar parado por 2,5 s forma um escudo de luz que absorve um golpe.',
    missaoTexto: 'Queime 100 inimigos sem sair do lugar.', missaoAlvo: 100,
    falas: {
      pacto: 'O sol não persegue a noite. Ele permanece, e a noite recua.',
      missao: 'Cem sombras devem arder diante de você. Não dê um passo. A aurora não dá.',
      recompensa: 'Você ficou, e eles queimaram. Aceite o que a manhã lhe deve.',
      chefe: 'O portão está aberto. Partir com a luz também é vitória.',
      morte: 'Todo sol se põe. Descanse; outro caçador verá o amanhecer.',
      saida: 'Você soube partir enquanto ainda havia luz. Isso também é coragem.',
    },
  },
  quetzalcoatl: {
    id: 'quetzalcoatl', nome: 'Quetzalcóatl', titulo: 'A Serpente Emplumada', origem: 'Mitologia mexica',
    cor: '#2EC4B6', corClara: '#9DF5EA', retrato: 'assets/retratos/quetzalcoatl.webp', foco: '58% 30%',
    magia: 'laminas', runa: 'vendaval', desbloqueio: null, estilo: 'Mobilidade',
    passiva: 'O dash deixa um rastro de tornados. Mover-se sem parar acelera você até +30%.',
    missaoTexto: 'Atravesse um andar inteiro sem parar por mais de 1 segundo.', missaoAlvo: 1,
    falas: {
      pacto: 'O vento não pergunta o caminho. Corra, e as pedras se lembrarão de você.',
      missao: 'Atravesse um andar como eu atravesso o céu: sem pousar.',
      recompensa: 'Nem a poeira alcançou seus pés. Tome. Você mereceu asas.',
      chefe: 'Há mais céu acima. Mas até o vento sabe voltar ao mar.',
      morte: 'O vento para, um instante. Depois sopra de novo.',
      saida: 'O vento voltou ao mar com as mãos cheias. Vá em paz.',
    },
  },
};
export const ORDEM_PATROCINADORES = ['anansi', 'amaterasu', 'quetzalcoatl'];
