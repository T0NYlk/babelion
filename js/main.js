// Ponto de entrada: liga jogo, desenho, interface, áudio, controles e save.
import { Jogo } from './jogo.js';
import { tentarDash } from './jogador.js';
import { Controles } from './controles.js';
import { carregar, salvar } from './save.js';
import { aplicarFimDeRun, registrarVisto, registrarAbate } from './progresso.js';
import { verificarConquistas } from './conquistas.js';
import { carregarDesbloqueios } from './desbloqueios.js';
import { Tutorial } from './tutorial.js';
import { Render } from './arte/render.js';
import { Som } from './audio.js';
import { UI } from './ui/ui.js';

const PASSO = 1 / 60;

class App {
  constructor() {
    try { carregarDesbloqueios(globalThis.localStorage); } catch { /* armazenamento bloqueado: fica o padrão */ }
    this.save = carregar(); this.jogo = null; this.pausado = false;
    const canvas = document.getElementById('tela');
    this.render = new Render(canvas); this.som = new Som(); this.som.definirMudo(this.save.config.mudo);
    this.controles = new Controles(canvas, { aoDash: (x, y) => { if (this.jogo && !this.pausado) tentarDash(this.jogo, x, y); }, aoPausar: () => this.ui.alternarPausa() });
    this.ui = new UI(this); this.aplicarConfig();
    addEventListener('pointerdown', () => this.som.iniciar(), { capture: true }); // política de áudio: só após toque
    addEventListener('keydown', () => this.som.iniciar(), { capture: true });
    addEventListener('resize', () => this.render.redimensionar());
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.som.suspender(); if (this.jogo?.rodando) this.ui.pausar(); } else this.som.retomar(); });
    this.acum = 0; this.ultimo = performance.now(); this.quadro = this.quadro.bind(this);
    this.ui.mostrar('titulo'); requestAnimationFrame(this.quadro);
  }
  salvar() { salvar(this.save); }

  // Configurações → som, desenho, controles. Chamar após mudar save.config.
  aplicarConfig() {
    const c = this.save.config; this.som.definirMudo(c.mudo); this.som.definirVolume?.(c.volume); this.controles.joy.escala = c.joystick; this.render.definirConfig?.(c);
    if (this.jogo) this.jogo.mods.tremor = c.tremor;
  }
  trocarSave(novo) { this.save = novo; this.salvar(); this.aplicarConfig(); } // importação

  novaRun(patronoId) {
    this.encerrarAbandonada(); this.pausado = false; registrarVisto(this.save, patronoId); this.save.encontros[patronoId] = (this.save.encontros[patronoId] || 0) + 1; this.salvar();
    this.jogo = new Jogo({ patronoId, save: this.save, som: (n) => this.som.tocar(n), avisar: (ev, d) => this.aoEvento(ev, d) });
    this.jogo.tutorial = new Tutorial(this.save);
    this.ui.esconder(); this.controles.ligar(true); this.som.definirPacto?.(patronoId); this.som.musica('andar'); this.sincronizarTela();
  }
  encerrarAbandonada() { if (this.jogo && !this.jogo.fim) { aplicarFimDeRun(this.save, { ...this.jogo.resumo(), motivo: 'abandono' }); this.salvar(); } }
  desistir() { if (!this.jogo || this.jogo.fim) { this.voltarAoTitulo(); return; } this.pausado = false; this.jogo.terminar('abandono'); } // sair pela pausa: mostra o resumo, como na morte
  voltarAoTitulo() { this.encerrarAbandonada(); this.jogo = null; this.controles.ligar(false); this.som.musica('titulo'); this.ui.mostrar('titulo'); }

  aoEvento(ev, d) {
    if (ev === 'salvar') this.salvar();
    else if (ev === 'abate') registrarAbate(this.save, d.tipo);
    else if (ev === 'visto') registrarVisto(this.save, d);
    else if (ev === 'dano') { if (this.save.config.vibracao) navigator.vibrate?.(45); }
    else if (ev === 'tela') this.sincronizarTela();
    else if (ev === 'fim') { const extra = aplicarFimDeRun(this.save, d); this.salvar(); this.controles.ligar(false); this.som.musica('fim'); setTimeout(() => this.ui.mostrar('fim', { ...d, ...extra }), d.motivo === 'morte' ? 900 : 200); }
    for (const c of verificarConquistas(this.save, ev, d)) { this.salvar(); this.ui.aoEvento('conquista', c); }
    if (ev === 'andar' || ev === 'tela') this.render.ajustarQualidade();
    this.ui.aoEvento?.(ev, d);
  }
  // Mostra a próxima tela modal pedida pelo jogo (level up, missão, recompensa, chefe) ou volta à ação.
  sincronizarTela() {
    const j = this.jogo; if (!j || j.fim) return;
    const t = j.telas[0];
    if (t) { this.controles.ligar(false); this.ui.mostrar(t.nome, t.dados); }
    else { this.ui.esconder(); this.controles.ligar(!this.pausado); this.ultimo = performance.now(); this.acum = 0; }
  }
  definirPausa(v) { this.pausado = v; if (this.jogo && !this.jogo.fim) this.controles.ligar(!v && this.jogo.rodando); this.ultimo = performance.now(); this.acum = 0; }

  quadro(agora) {
    requestAnimationFrame(this.quadro);
    const dt = Math.min(0.1, (agora - this.ultimo) / 1000); this.ultimo = agora;
    const j = this.jogo;
    if (j && !this.pausado) {
      this.acum += dt; let n = 0;
      while (this.acum >= PASSO && n < 4) { j.atualizar(PASSO, this.controles.ler()); this.acum -= PASSO; n++; }
      j.tutorial.atualizar(j); if (n === 4) this.acum = 0; // aparelho lento: desacelera em vez de travar
    }
    if (j && !this.pausado && j.rodando) this.render.medir(dt);
    if (!this.ui.cobre) this.render.desenhar(j, dt, this.controles.joy); // tela opaca por cima: nada a desenhar
    if (j) this.ui.hud(j);
  }
}
window.app = new App();
if (new URLSearchParams(location.search).get('debug') === '1') import('./depuracao.js').then((m) => m.iniciarDepuracao(window.app));
