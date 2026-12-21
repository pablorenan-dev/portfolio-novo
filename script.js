// ======== LUZ DO FUNDO QUE SEGUE O MOUSE ========

// Muda a posição da luz para onde o mouse está dentro da moldura
// Ex.: mouse no meio da moldura -> --luz-x: 50%, --luz-y: 50%
function moverLuz(evento, moldura) {
  const tamanhoDaMoldura = moldura.getBoundingClientRect();

  // Posição do mouse contando a partir do canto de cima da moldura
  const posicaoX = evento.clientX - tamanhoDaMoldura.left;
  const posicaoY = evento.clientY - tamanhoDaMoldura.top;

  moldura.style.setProperty("--luz-x", posicaoX + "px");
  moldura.style.setProperty("--luz-y", posicaoY + "px");
}

// Liga o efeito só em telas com mouse e quando a pessoa não pediu menos animação
function adicionarEventoDaLuz() {
  const moldura = document.querySelector(".moldura");
  const temMouse = window.matchMedia("(hover: hover)").matches;
  const querMenosAnimacao = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (moldura === null) {
    return;
  }
  if (temMouse === false) {
    return;
  }
  if (querMenosAnimacao === true) {
    return;
  }

  moldura.addEventListener("mousemove", function (evento) {
    moverLuz(evento, moldura);
  });
}

document.addEventListener("DOMContentLoaded", function () {
  adicionarEventoDaLuz();
});
