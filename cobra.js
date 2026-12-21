// ======== COBRA QUE ESPIA NO VÍDEO DO HISS HAVOC ========

// A imagem projetos/cobra.png foi desenhada com o próprio código do jogo.
// Ela tem 3 linhas (uma cor de cobra em cada) e 11 colunas:
// 0 a 8 é a cabeça virando da direita pra esquerda, 9 é piscando e 10 é atingida.
const QUADROS_DA_COBRA = 11;
const CORES_DA_COBRA = 3;
const QUADRO_DE_FRENTE = 4;
const QUADRO_PISCANDO = 9;
const QUADRO_ATINGIDA = 10;

const TEMPO_ATE_ESPIAR = 1800;
const TEMPO_ESCONDIDA = 6000;

// O que ela faz enquanto espia: qual quadro mostrar e por quanto tempo (em milésimos)
const OLHADAS_DA_COBRA = [
  { quadro: 4, tempo: 700 },
  { quadro: 3, tempo: 60 },
  { quadro: 2, tempo: 60 },
  { quadro: 1, tempo: 60 },
  { quadro: 0, tempo: 800 },
  { quadro: 1, tempo: 60 },
  { quadro: 3, tempo: 60 },
  { quadro: 5, tempo: 60 },
  { quadro: 7, tempo: 60 },
  { quadro: 8, tempo: 800 },
  { quadro: 7, tempo: 60 },
  { quadro: 5, tempo: 60 },
  { quadro: 4, tempo: 500 },
  { quadro: 9, tempo: 130 },
  { quadro: 4, tempo: 180 },
  { quadro: 9, tempo: 130 },
  { quadro: 4, tempo: 900 }
];

const cobra = {
  elemento: null,
  cor: 0,
  naTela: false,
  espiando: false,
  // Posição do mouse dentro do vídeo, ou null quando ele está fora
  mouseX: null,
  relogio: null
};

// Mostra um dos quadros da imagem, na linha da cor atual
function mostrarQuadroDaCobra(quadro) {
  const posicaoX = (quadro / (QUADROS_DA_COBRA - 1)) * 100;
  const posicaoY = (cobra.cor / (CORES_DA_COBRA - 1)) * 100;
  cobra.elemento.style.backgroundPosition = posicaoX + "% " + posicaoY + "%";
}

// Escolhe o quadro em que ela olha pro mouse
function pegarQuadroOlhandoProMouse() {
  const meioDaCobra = cobra.elemento.offsetLeft + cobra.elemento.offsetWidth / 2;
  const distancia = cobra.mouseX - meioDaCobra;

  // A cada 45px pro lado, vira mais um quadro. O 0 é a direita e o 8 é a esquerda
  const quadro = QUADRO_DE_FRENTE - Math.round(distancia / 45);
  return Math.max(0, Math.min(quadro, 8));
}

// Passa pelas olhadas uma por uma e depois se esconde
function fazerOlhada(numero) {
  if (numero >= OLHADAS_DA_COBRA.length) {
    esconderCobra();
    return;
  }

  const olhada = OLHADAS_DA_COBRA[numero];

  // Com o mouse no vídeo ela segue ele, mas continua piscando
  if (cobra.mouseX !== null && olhada.quadro !== QUADRO_PISCANDO) {
    mostrarQuadroDaCobra(pegarQuadroOlhandoProMouse());
  } else {
    mostrarQuadroDaCobra(olhada.quadro);
  }

  cobra.relogio = setTimeout(function () {
    fazerOlhada(numero + 1);
  }, olhada.tempo);
}

// Sobe a cobra num lugar sorteado do vídeo, longe do botão de pausar
function espiar() {
  const lugar = 30 + Math.random() * 40;
  cobra.elemento.style.left = lugar + "%";
  cobra.elemento.classList.add("espiando");
  cobra.espiando = true;
  fazerOlhada(0);
}

// Desce a cobra e marca a próxima espiada, com outra cor
function esconderCobra() {
  clearTimeout(cobra.relogio);
  cobra.elemento.classList.remove("espiando");
  cobra.espiando = false;

  if (cobra.naTela === false) {
    return;
  }

  cobra.relogio = setTimeout(function () {
    cobra.cor = (cobra.cor + 1) % CORES_DA_COBRA;
    espiar();
  }, TEMPO_ESCONDIDA);
}

// Clicou nela: fica com os olhos em X, igual no jogo, e cai
function acertarCobra() {
  if (cobra.espiando === false) {
    return;
  }
  cobra.espiando = false;
  clearTimeout(cobra.relogio);
  mostrarQuadroDaCobra(QUADRO_ATINGIDA);
  cobra.elemento.classList.add("atingida");

  cobra.relogio = setTimeout(function () {
    cobra.elemento.classList.remove("atingida");
    esconderCobra();
  }, 450);
}

// Faz a cabeça acompanhar o mouse enquanto ele está em cima do vídeo
function adicionarEventosDoMouseNaCobra(midia) {
  midia.addEventListener("mousemove", function (evento) {
    cobra.mouseX = evento.clientX - midia.getBoundingClientRect().left;
    if (cobra.espiando === true) {
      mostrarQuadroDaCobra(pegarQuadroOlhandoProMouse());
    }
  });

  midia.addEventListener("mouseleave", function () {
    cobra.mouseX = null;
  });
}

// Só espia quando o vídeo do jogo está bem visível na tela
function observarVideoDaCobra(midia) {
  const observador = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (entrada) {
      cobra.naTela = entrada.isIntersecting;
      clearTimeout(cobra.relogio);

      if (entrada.isIntersecting === true) {
        cobra.relogio = setTimeout(espiar, TEMPO_ATE_ESPIAR);
      } else {
        esconderCobra();
      }
    });
  }, { threshold: 0.6 });

  observador.observe(midia);
}

document.addEventListener("DOMContentLoaded", function () {
  const querMenosAnimacao = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  cobra.elemento = document.querySelector(".cobra");

  if (cobra.elemento === null) {
    return;
  }
  if (querMenosAnimacao === true) {
    return;
  }
  if ("IntersectionObserver" in window === false) {
    return;
  }

  const midia = cobra.elemento.parentElement;
  cobra.elemento.addEventListener("click", acertarCobra);
  adicionarEventosDoMouseNaCobra(midia);
  observarVideoDaCobra(midia);
});
