// Ajustes: o painel de controles da torre. Cada assunto é um andar; som, controle, imagem e progresso salvo. Abre no menu e também da pausa.
import { CAL } from '../controles.js';
import { IC } from './icones.js';
import { PATROCINADORES } from '../dados/patrocinadores.js';
import { n, cabeca } from './pecas.js';

// Garante o estilo mesmo se a página não o tiver ligado no <head>.
function garantirEstilo() {
  if (!globalThis.document || document.querySelector('link[href*="ajustes.css"]')) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../css/ajustes.css', import.meta.url).href; document.head.append(l);
}
const JOGO = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.500"/><circle cx="12" cy="12" r="4" fill="currentColor"/></svg>';
// O alto da torre: ponta de ouro, farol e o primeiro beiral.
const PONTA = '<svg class="aj-ponta" viewBox="0 0 120 66" aria-hidden="true"><path d="M60 0l4 8-4 8-4-8z" fill="#FFF6DC"/><path d="M60 14L84 46H36z" fill="#E8B84B"/><path d="M60 14L84 46H60z" fill="#A87A24"/><path d="M34 46h52v4H34z" fill="#FFE3A0"/><path d="M38 50h44l3 16H35z" fill="#2F2480"/><path d="M60 50h22l3 16H60z" fill="#1E1658"/><path d="M45 64v-6a3.500 3.500 0 0 1 7 0v6zM56.500 64v-6a3.500 3.500 0 0 1 7 0v6zM68 64v-6a3.500 3.500 0 0 1 7 0v6z" fill="#FFD978"/></svg>';

export function ajustes(save, { naRun = false, voltar = false } = {}) {
  garantirEstilo();
  const c = save.config, pct = (v) => Math.round(v * 100) + '%';
  const barra = (k, nome, min, max, passo) => `<label class="g-barra aj-${k}"><span>${nome}<output data-val="${k}">${pct(c[k])}</output></span><input type="range" data-config="${k}" min="${min}" max="${max}" step="${passo}" value="${c[k]}" style="--p:${(c[k] - min) / (max - min) * 100}%"></label>`;
  const chave = (k, nome, desc = '') => `<button class="g-chave" role="switch" aria-checked="${!!c[k]}" data-acao="chave" data-id="${k}"><span>${nome}${desc ? `<small>${desc}</small>` : ''}</span><i aria-hidden="true"></i></button>`;
  const andar = (k, ic, nome, dentro) => `<section class="aj-andar" style="--k:${k}"><h3>${ic}${nome}</h3>${dentro}</section>`;
  return `${cabeca('Ajustes', '', voltar)}<div class="m-rola aj-rola"><div class="aj-torre">${PONTA}
    <button class="aj-ajuda" data-acao="ajuda">${IC.codex}<span>Como jogar e glossário<small>Magias, runas, favor e mais.</small></span><i aria-hidden="true"></i></button>
    ${andar(3, IC.som, 'Som', `${barra('volume', 'Volume', 0, 1, 0.05)}${chave('mudo', 'Sem som')}${chave('vibracao', 'Vibração', 'Ao tomar dano, se o aparelho permitir.')}`)}
    ${andar(2, JOGO, 'Controle', `${barra('joystick', 'Tamanho do joystick', 0.8, 1.4, 0.05)}<div class="g-previa" aria-hidden="true"><div class="g-joy" style="--r:${CAL.RAIO_JOYSTICK * c.joystick}px"><i></i></div></div>`)}
    ${andar(1, IC.olho, 'Imagem', `${barra('tremor', 'Tremor de tela', 0, 1, 0.1)}${chave('efeitosReduzidos', 'Reduzir flashes e partículas')}${chave('daltonico', 'Avisos para daltônicos', 'Azul e amarelo, com listras e sinal de alerta.')}<div class="g-previa"><canvas class="g-aviso" width="520" height="150" role="img" aria-label="Exemplo de aviso de ataque"></canvas></div>`)}
    ${andar(0, IC.garantida, 'Progresso salvo', `<div class="g-save"><div class="acoes"><button class="botao sec" data-acao="exportar">Exportar</button>${naRun ? '' : '<button class="botao sec" data-acao="importar">Importar</button>'}</div>${naRun ? '<p class="nota">Para importar, volte ao título.</p>' : ''}<div data-save></div></div>`)}
  </div></div>`;
}
export const ERROS_SAVE = {
  vazio: 'Cole o texto do progresso antes de conferir.',
  incompleto: 'O texto foi cortado. Use o botão Copiar e cole de novo, do começo ao fim.',
  alterado: 'O texto chegou incompleto ou mudado. Use o botão Copiar e cole de novo.',
  desconhecido: 'Isto não parece um progresso do BABELION. O texto começa com BABELION1.',
};
export const caixaExportar = () => '<label class="nota" for="txt-save">Guarde este texto para recuperar seu progresso.</label><textarea id="txt-save" readonly rows="4"></textarea><button class="botao" data-acao="copiar">Copiar</button><p class="g-aviso-save" role="status"></p>';
export const caixaImportar = () => '<label class="nota" for="txt-save">Cole aqui o texto exportado.</label><textarea id="txt-save" rows="4" autocapitalize="off" autocomplete="off" spellcheck="false"></textarea><button class="botao" data-acao="confirmarImportar">Conferir</button><p class="g-aviso-save" role="status"></p>';
const favorResumo = (s) => { const L = Object.entries(s.favor).filter(([id, v]) => v > 0 && PATROCINADORES[id]).sort((a, b) => b[1] - a[1]); return L.length ? `favor com ${L.slice(0, 2).map(([id, v]) => `${PATROCINADORES[id].nome} (${n(v)})`).join(' e ')}${L.length > 2 ? ` e mais ${L.length - 2}` : ''}` : 'sem favor'; };
export const resumoImportar = (s, conferido = true) => `Progresso encontrado: ${s.recordeAndar ? 'andar ' + s.recordeAndar : 'sem recorde'}, ${n(s.essencia)} de essência, ${favorResumo(s)}. ${conferido ? '' : 'O código veio sem a soma de conferência: veja se os números são os seus. '}O progresso atual será substituído.`;
