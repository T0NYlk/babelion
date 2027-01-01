// Ponto de entrada: liga jogo, desenho, interface, áudio, controles e save.
import { Jogo } from './jogo.js';
import { tentarDash } from './jogador.js';
import { Controles } from './controles.js';
import { carregar, salvar } from './save.js';
import { aplicarFimDeRun } from './progresso.js';
import { Render } from './arte/render.js';
import { Som } from './audio.js';
import { UI } from './ui/ui.js';

const PASSO = 1 / 60;

class App {
  constructor() {
    this.save = carregar(); this.jogo = null; this.pausado = false;
    const canvas = document.getElementById('tela');
    this.render = new Render(canvas); this.som = new Som(); this.som.definirMudo(this.save.config.mudo);
    this.controles = new Controles(canvas, { aoDash: (x, y) => { if (this.jogo && !this.pausado) tentarDash(this.jogo, x, y); }, aoPausar: () => this.ui.alternarPausa() });
    this.ui = new UI(this);
    addEventListener('pointerdown', () => this.som.iniciar(), { capture: true }); // política de áudio: só após toque
    addEventListener('keydown', () => this.som.iniciar(), { capture: true });
    addEventListener('resize', () => this.render.redimensionar());
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.som.suspender(); if (this.jogo?.rodando) this.ui.pausar(); } else this.som.retomar(); });
    this.acum = 0; this.ultimo = performance.now(); this.quadro = this.quadro.bind(this);
    this.ui.mostrar('titulo'); requestAnimationFrame(this.quadro);
  }
  salvar() { salvar(this.save); }

  novaRun(patronoId) {
    this.pausado = false;
    this.jogo = new Jogo({ patronoId, save: this.save, som: (n) => this.som.tocar(n), avisar: (ev, d) => this.aoEvento(ev, d) });
    this.ui.esconder(); this.controles.ligar(true); this.som.musica('andar'); this.sincronizarTela();
  }
  voltarAoTitulo() { this.jogo = null; this.controles.ligar(false); this.som.musica('titulo'); this.ui.mostrar('titulo'); }

  aoEvento(ev, d) {
    if (ev === 'salvar') this.salvar();
    else if (ev === 'tela') this.sincronizarTela();
    else if (ev === 'fim') { const extra = aplicarFimDeRun(this.save, d); this.salvar(); this.controles.ligar(false); this.som.musica('fim'); setTimeout(() => this.ui.mostrar('fim', { ...d, ...extra }), d.motivo === 'morte' ? 900 : 200); }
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
      if (n === 4) this.acum = 0; // aparelho lento: desacelera em vez de travar
    }
    if (j && !this.pausado && j.rodando) this.render.medir(dt);
    this.render.desenhar(j, dt, this.controles.joy);
    if (j) this.ui.hud(j);
  }
}
window.app = new App();
