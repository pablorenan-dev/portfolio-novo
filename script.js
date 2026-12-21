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

// ======== SETAS DO CONTATO NO CELULAR ========

// No PC as setas aparecem com o mouse (isso é só CSS).
// No celular não tem mouse, então elas se desenham quando a pessoa rola a tela até os links.
function adicionarEventoDasSetasNoCelular() {
  const listaDeContatos = document.querySelector(".contato-lista");
  const temMouse = window.matchMedia("(hover: hover)").matches;

  if (listaDeContatos === null) {
    return;
  }
  if (temMouse === true) {
    return;
  }

  // Navegador muito antigo sem IntersectionObserver: mostra as setas direto
  if ("IntersectionObserver" in window === false) {
    listaDeContatos.classList.add("setas-visiveis");
    return;
  }

  // Fica "olhando" a lista e avisa quando pelo menos metade dela aparece na tela
  const observador = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (entrada) {
      if (entrada.isIntersecting === true) {
        listaDeContatos.classList.add("setas-visiveis");
        // Já desenhou uma vez, não precisa mais observar
        observador.disconnect();
      }
    });
  }, { threshold: 0.5 });

  observador.observe(listaDeContatos);
}

document.addEventListener("DOMContentLoaded", function () {
  adicionarEventoDaLuz();
  adicionarEventoDasSetasNoCelular();
});
