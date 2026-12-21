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

// ======== PROJETOS EM DESTAQUE ========

// Toca o vídeo. Se o navegador não deixar (ex.: modo economia de bateria), fica a imagem parada
async function tocarVideo(video) {
  try {
    await video.play();
  } catch (error) {
    console.log(error);
  }
}

// Deixa o texto do botão igual ao estado do vídeo
function adicionarEventosDoBotaoDoVideo(video, botao) {
  video.addEventListener("play", function () {
    botao.textContent = pegarTexto("pausar");
  });

  video.addEventListener("pause", function () {
    botao.textContent = pegarTexto("tocar");
  });

  botao.addEventListener("click", function () {
    if (video.paused === true) {
      video.dataset.pausadoPelaPessoa = "nao";
      tocarVideo(video);
    } else {
      // Guarda que foi a pessoa que pausou, pra não voltar a tocar sozinho
      video.dataset.pausadoPelaPessoa = "sim";
      video.pause();
    }
  });
}

// Liga os botões e escolhe qual projeto está em foco.
// Só o projeto que está no meio da tela fica colorido e com o vídeo tocando, os outros ficam apagados
function adicionarEventosDosDestaques() {
  const listaDeDestaques = document.querySelector(".destaques");
  const destaques = document.querySelectorAll(".destaque");
  const querMenosAnimacao = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  destaques.forEach(function (destaque) {
    const video = destaque.querySelector(".destaque-video");

    // O simulador é um destaque sem vídeo
    if (video !== null) {
      adicionarEventosDoBotaoDoVideo(video, destaque.querySelector(".destaque-pausa"));
    }
  });

  // Quem pediu menos animação vê tudo parado e colorido, e o vídeo só toca se clicar no botão
  if (querMenosAnimacao === true) {
    return;
  }
  if ("IntersectionObserver" in window === false) {
    return;
  }

  listaDeDestaques.classList.add("com-foco");

  const observador = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (entrada) {
      const destaque = entrada.target;
      const video = destaque.querySelector(".destaque-video");

      destaque.classList.toggle("em-foco", entrada.isIntersecting);

      if (video === null) {
        return;
      }
      if (entrada.isIntersecting === false) {
        video.pause();
        return;
      }
      if (video.dataset.pausadoPelaPessoa === "sim") {
        return;
      }
      tocarVideo(video);
    });
    // As margens negativas deixam só uma linha no meio da tela contando,
    // assim nunca tem dois projetos em foco ao mesmo tempo
  }, { rootMargin: "-50% 0px -50% 0px" });

  destaques.forEach(function (destaque) {
    observador.observe(destaque);
  });
}

document.addEventListener("DOMContentLoaded", function () {
  adicionarEventoDaLuz();
  adicionarEventoDasSetasNoCelular();
  adicionarEventosDosDestaques();
});
