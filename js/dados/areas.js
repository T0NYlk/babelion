// Conteúdo: as 8 áreas da torre. Lógica em js/andares.js e js/perigos.js; desenho em js/arte/arena.js.
// inimigos = exclusivos da área; perigo = id em js/perigos.js; cores: chao/chao2/linha/brilho/perigo.
export const AREAS = {
  akan: { id: 'akan', nome: 'Floresta dos Mil Contos', cultura: 'Akan', inimigos: ['sasabonsam', 'mmoatia', 'adze'], chefe: 'sasabonsamAnciao', perigo: 'seiva', cores: { chao: '#1E1A12', chao2: '#2C2414', linha: '#6B4E1E', brilho: '#F0B93A' } },
  xintoista: { id: 'xintoista', nome: 'Santuário do Sol Nascente', cultura: 'Xintoísta', inimigos: ['oni', 'tengu', 'kitsune'], chefe: 'oniRei', perigo: 'luz', cores: { chao: '#241621', chao2: '#331B28', linha: '#8E2F3C', brilho: '#FFC9D6' } },
  mexica: { id: 'mexica', nome: 'Pirâmide do Quinto Sol', cultura: 'Mexica', inimigos: ['guerreiroAguia', 'nagual', 'tzitzimitl'], chefe: 'cipactli', perigo: 'obsidiana', cores: { chao: '#0F2226', chao2: '#153036', linha: '#2A8F89', brilho: '#5FF0DC' } },
  nordica: { id: 'nordica', nome: 'Salão do Inverno Longo', cultura: 'Nórdica', inimigos: ['draugr', 'loboGelo', 'troll'], chefe: 'filhoteFenrir', perigo: 'gelo', cores: { chao: '#121B30', chao2: '#1A2742', linha: '#4C6FA8', brilho: '#A8F0D8' } },
  brasileira: { id: 'brasileira', nome: 'Mata da Tempestade', cultura: 'Brasileira e iorubá', inimigos: ['saci', 'curupira', 'boitataMenor'], chefe: 'boitata', perigo: 'vento', cores: { chao: '#14211A', chao2: '#1C3023', linha: '#B0602F', brilho: '#FFB067' } },
  grega: { id: 'grega', nome: 'Labirinto de Bronze', cultura: 'Grega', inimigos: ['minotauroJovem', 'harpia', 'hoplita'], chefe: 'minotauro', perigo: 'colunas', cores: { chao: '#1F1D2B', chao2: '#2B283A', linha: '#A58A52', brilho: '#F5EFE0' } },
  egipcia: { id: 'egipcia', nome: 'Necrópole do Nilo', cultura: 'Egípcia', inimigos: ['escaravelhoGuerra', 'mumia', 'serpopardo'], chefe: 'ammit', perigo: 'areia', cores: { chao: '#2A2015', chao2: '#38291A', linha: '#B58A3A', brilho: '#3FD0C0' } },
  hindu: { id: 'hindu', nome: 'Festival das Mil Lótus', cultura: 'Hindu', inimigos: ['naga', 'rakshasa', 'garudaMenor'], chefe: 'nagaRei', perigo: 'mandala', cores: { chao: '#261430', chao2: '#351A40', linha: '#D0578F', brilho: '#FFC74A' } },
};
export const ORDEM_AREAS = Object.keys(AREAS);
export const UNIVERSAIS = ['perseguidor', 'veloz'];
