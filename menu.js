// ======== MENU ========

// No PC o menu fica na lateral e mostra a página inteira de uma vez.
// Conforme a pessoa rola, um ponto anda até a parte que está na tela
// e os pontos do canto se juntam num desenho dela.
// As funções de pontos (criarPontos, prepararCanvas...) vêm do pontos.js.

const TEMPO_DO_DESENHO = 600;
const MAIOR_ESPERA_DO_DESENHO = 200;

// O desenho de cada parte. O nome é o id dela no HTML.
// No começo aparece o Chiquinho e no Sobre aparece a minha foto,
// porque essas partes já mostram a outra em tamanho grande
const DESENHOS_DO_MENU = {
  "inicio": RETRATO_CHIQUINHO,
  "projetos": DESENHO_JANELAS,
  "ugd": DESENHO_UGD,
  "hiss-havoc": DESENHO_HISS_HAVOC,
  "arvore-3d": DESENHO_ARVORE,
  "afnd": DESENHO_AUTOMATO,
  "outros-projetos": DESENHO_JANELAS,
  "sobre": RETRATO_PABLO,
  "contato": DESENHO_CARTA
};

// Tudo que muda no menu
const menu = {
  parteAtual: null,
  canvas: null,
  medidas: null,
  pontos: [],
  animando: false,
  comecoDaAnimacao: null
};

// ======== PARTE QUE ESTÁ NA TELA ========

// Descobre qual parte da página está no meio da tela
function descobrirParteAtual() {
  const links = document.querySelectorAll(".menu-links a");
  const fimDaPagina = document.documentElement.scrollHeight - window.innerHeight;
  const meioDaTela = window.innerHeight / 2;
  let parteAtual = "inicio";

  // Chegou no fim da página: é a última parte, mesmo que ela não alcance o meio
  if (window.scrollY > 0 && window.scrollY >= fimDaPagina - 2) {
    return "contato";
  }

  // Os links estão na ordem da página, então fica a última parte que já passou do meio
  links.forEach(function (link) {
    const parte = document.querySelector(link.getAttribute("href"));

    if (parte.getBoundingClientRect().top <= meioDaTela) {
      parteAtual = parte.id;
    }
  });

  return parteAtual;
}

// Pinta o link da parte atual e leva o ponto até ele
function marcarLinkNoMenu(parteAtual) {
  const linkDaParte = document.querySelector('.menu-links a[href="#' + parteAtual + '"]');
  const listaDeLinks = document.querySelector(".menu-links");
  const linkDosProjetos = document.querySelector('.menu-links a[href="#projetos"]');

  document.querySelectorAll(".menu-links a").forEach(function (link) {
    link.classList.remove("menu-atual");
    link.removeAttribute("aria-current");
  });

  linkDaParte.classList.add("menu-atual");
  linkDaParte.setAttribute("aria-current", "true");

  // Na barra do celular os projetos não aparecem um por um, então quem acende é "Projetos"
  if (linkDaParte.closest(".menu-projetos") !== null) {
    linkDosProjetos.classList.add("menu-atual");
  }

  const alturaDoLink = linkDaParte.offsetTop + linkDaParte.offsetHeight / 2;
  listaDeLinks.style.setProperty("--marca-y", alturaDoLink + "px");
}

// Só mexe no menu quando a pessoa passa de uma parte pra outra
function atualizarMenu() {
  const parteAtual = descobrirParteAtual();

  if (parteAtual === menu.parteAtual) {
    return;
  }
  menu.parteAtual = parteAtual;
  marcarLinkNoMenu(parteAtual);
  trocarDesenhoDoMenu();
}

// ======== DESENHO DE PONTOS NO CANTO ========

// O desenho só existe no menu lateral. Na barra do celular o CSS esconde ele
function desenhoDoMenuAparece() {
  return menu.canvas.offsetWidth > 0;
}

// Calcula onde cada ponto do desenho fica, com o desenho no meio do canvas
function criarDestinosDoMenu(retrato) {
  // O maior tamanho que cabe sem esticar o desenho e sem encostar na borda
  const larguraLivre = menu.medidas.largura - FOLGA_DA_BORDA * 2;
  let altura = menu.medidas.altura - FOLGA_DA_BORDA * 2;
  let largura = altura * (retrato.colunas / retrato.linhas);
  if (largura > larguraLivre) {
    largura = larguraLivre;
    altura = largura * (retrato.linhas / retrato.colunas);
  }

  const area = {
    x: (menu.medidas.largura - largura) / 2,
    y: (menu.medidas.altura - altura) / 2,
    largura: largura,
    altura: altura
  };
  return tirarPontosInvisiveis(criarPontos(retrato, 52, area));
}

// Manda os pontos pro desenho da parte atual
function trocarDesenhoDoMenu() {
  if (desenhoDoMenuAparece() === false) {
    return;
  }

  const querMenosAnimacao = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const destinos = criarDestinosDoMenu(DESENHOS_DO_MENU[menu.parteAtual]);

  menu.pontos.forEach(function (ponto, posicao) {
    // Quando sobra ponto, dois ou mais vão pro mesmo lugar
    const destino = destinos[Math.floor((posicao / menu.pontos.length) * destinos.length)];

    ponto.inicioX = ponto.x;
    ponto.inicioY = ponto.y;
    ponto.inicioRaio = ponto.raio;
    ponto.casaX = destino.casaX;
    ponto.casaY = destino.casaY;
    ponto.casaRaio = destino.raio;
    ponto.espera = Math.random() * MAIOR_ESPERA_DO_DESENHO;
  });

  // Quem pediu menos animação vê o desenho já pronto
  if (querMenosAnimacao === true) {
    desenharMenu(TEMPO_DO_DESENHO + MAIOR_ESPERA_DO_DESENHO);
    return;
  }

  menu.comecoDaAnimacao = null;
  if (menu.animando === false) {
    menu.animando = true;
    requestAnimationFrame(animarMenu);
  }
}

// Desenha todos os pontos. "tempo" é quanto passou desde que eles saíram do lugar
function desenharMenu(tempo) {
  const pincel = menu.medidas.pincel;

  pincel.clearRect(0, 0, menu.medidas.largura, menu.medidas.altura);
  pincel.fillStyle = COR_DO_PONTO;
  pincel.beginPath();

  menu.pontos.forEach(function (ponto) {
    let parte = (tempo - ponto.espera) / TEMPO_DO_DESENHO;
    parte = Math.max(0, Math.min(parte, 1));
    const caminho = suavizar(parte);

    ponto.x = ponto.inicioX + (ponto.casaX - ponto.inicioX) * caminho;
    ponto.y = ponto.inicioY + (ponto.casaY - ponto.inicioY) * caminho;
    ponto.raio = ponto.inicioRaio + (ponto.casaRaio - ponto.inicioRaio) * caminho;
    adicionarPontoNoDesenho(menu.medidas, ponto.x, ponto.y, ponto.raio);
  });
  pincel.fill();
}

// Um quadro da animação. Ela para sozinha quando todos os pontos chegam
function animarMenu(agora) {
  if (menu.comecoDaAnimacao === null) {
    menu.comecoDaAnimacao = agora;
  }
  const tempo = agora - menu.comecoDaAnimacao;
  desenharMenu(tempo);

  if (tempo > TEMPO_DO_DESENHO + MAIOR_ESPERA_DO_DESENHO) {
    menu.animando = false;
    return;
  }
  requestAnimationFrame(animarMenu);
}

// Mede o canvas e cria os pontos, espalhados
function prepararDesenhoDoMenu() {
  if (desenhoDoMenuAparece() === false) {
    return;
  }

  menu.medidas = prepararCanvas(menu.canvas);

  // Precisa de pontos pro desenho que usa mais, senão ele fica com buracos
  let quantidade = 0;
  Object.values(DESENHOS_DO_MENU).forEach(function (desenho) {
    quantidade = Math.max(quantidade, criarDestinosDoMenu(desenho).length);
  });

  menu.pontos = [];
  for (let numero = 0; numero < quantidade; numero++) {
    menu.pontos.push({
      x: Math.random() * menu.medidas.largura,
      y: Math.random() * menu.medidas.altura,
      raio: 0.4
    });
  }
}

// ======== INÍCIO ========

// Mede tudo de novo e marca a parte atual. Roda ao abrir e quando a janela muda de tamanho
function prepararMenu() {
  prepararDesenhoDoMenu();
  menu.parteAtual = null;
  atualizarMenu();
}

document.addEventListener("DOMContentLoaded", function () {
  menu.canvas = document.querySelector(".menu-desenho");
  prepararMenu();

  window.addEventListener("scroll", atualizarMenu, { passive: true });
  window.addEventListener("resize", prepararMenu);
});
