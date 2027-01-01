// Interface mínima da etapa 1: só um botão para entrar na arena.
export class UI {
  constructor(app) { this.app = app; this.raiz = document.getElementById('telas'); }
  mostrar(nome) {
    this.raiz.innerHTML = '<div><h1>BABELION</h1><button>Jogar</button></div>';
    this.raiz.querySelector('button').onclick = () => { if (nome === 'titulo') this.app.novaRun('anansi'); else this.app.jogo.concluirTela(); };
  }
  esconder() { this.raiz.innerHTML = ''; }
  hud() {} pausar() {} alternarPausa() {}
}
