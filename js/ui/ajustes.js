// Ajustes: som, controle, imagem e progresso salvo. Abre no menu e também da pausa.
import { CAL } from '../controles.js';
import { n, cabeca } from './pecas.js';

export function ajustes(save, { naRun = false, voltar = false } = {}) {
  const c = save.config, pct = (v) => Math.round(v * 100) + '%';
  const barra = (k, nome, min, max, passo) => `<label class="g-barra"><span>${nome}<output data-val="${k}">${pct(c[k])}</output></span><input type="range" data-config="${k}" min="${min}" max="${max}" step="${passo}" value="${c[k]}" style="--p:${(c[k] - min) / (max - min) * 100}%"></label>`;
  const chave = (k, nome, desc = '') => `<button class="g-chave" role="switch" aria-checked="${!!c[k]}" data-acao="chave" data-id="${k}"><span>${nome}${desc ? `<small>${desc}</small>` : ''}</span><i aria-hidden="true"></i></button>`;
  return `${cabeca('Ajustes', '', voltar)}<div class="m-rola">
    <h3>Som</h3>${barra('volume', 'Volume', 0, 1, 0.05)}${chave('mudo', 'Sem som')}${chave('vibracao', 'Vibração', 'Ao tomar dano, se o aparelho permitir.')}
    <h3>Controle</h3>${barra('joystick', 'Tamanho do joystick', 0.8, 1.4, 0.05)}<div class="g-previa" aria-hidden="true"><div class="g-joy" style="--r:${CAL.RAIO_JOYSTICK * c.joystick}px"><i></i></div></div>
    <h3>Imagem</h3>${barra('tremor', 'Tremor de tela', 0, 1, 0.1)}${chave('efeitosReduzidos', 'Reduzir flashes e partículas')}${chave('daltonico', 'Avisos para daltônicos', 'Azul e amarelo, com listras e sinal de alerta.')}<div class="g-previa"><canvas class="g-aviso" width="520" height="150" role="img" aria-label="Exemplo de aviso de ataque"></canvas></div>
    <h3>Progresso salvo</h3><div class="g-save"><div class="acoes"><button class="botao sec" data-acao="exportar">Exportar</button>${naRun ? '' : '<button class="botao sec" data-acao="importar">Importar</button>'}</div>${naRun ? '<p class="nota">Para importar, volte ao título.</p>' : ''}<div data-save></div></div></div>`;
}
export const ERROS_SAVE = {
  vazio: 'Cole o texto do progresso antes de conferir.',
  incompleto: 'O texto foi cortado. Use o botão Copiar e cole de novo, do começo ao fim.',
  alterado: 'O texto chegou incompleto ou mudado. Use o botão Copiar e cole de novo.',
  desconhecido: 'Isto não parece um progresso do BABELION. O texto começa com BABELION1.',
};
export const caixaExportar = () => '<label class="nota" for="txt-save">Guarde este texto para recuperar seu progresso.</label><textarea id="txt-save" readonly rows="4"></textarea><button class="botao" data-acao="copiar">Copiar</button><p class="g-aviso-save" role="status"></p>';
export const caixaImportar = () => '<label class="nota" for="txt-save">Cole aqui o texto exportado.</label><textarea id="txt-save" rows="4" autocapitalize="off" autocomplete="off" spellcheck="false"></textarea><button class="botao" data-acao="confirmarImportar">Conferir</button><p class="g-aviso-save" role="status"></p>';
export const resumoImportar = (s) => `Progresso encontrado: ${s.recordeAndar ? 'andar ' + s.recordeAndar : 'sem recorde'}, ${n(s.essencia)} de essência. O progresso atual será substituído.`;
