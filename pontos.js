// ======== RETRATOS FEITOS DE PONTOS ========

// Os desenhos (RETRATO_PABLO e RETRATO_CHIQUINHO) vêm do arquivo retratos.js.
// Cada ponto sabe a casa dele no desenho e onde ele está agora.
// Animar é só ir levando cada ponto até a casa dele.

const COR_DO_PONTO = "#ecebe6";
const COR_DOS_OLHOS = "#d4d88a";

// Diz se a tela é de celular ou tablet em pé (mesmo tamanho usado no style.css)
function telaPequena() {
  return window.matchMedia("(max-width: 860px)").matches;
}

// Deixa o canvas nítido e devolve o pincel e as medidas dele em pixels da tela
function prepararCanvas(canvas) {
  const tamanho = canvas.getBoundingClientRect();
  let nitidez = window.devicePixelRatio;

  // Acima de 2 ninguém nota a diferença, só pesa mais
  if (nitidez > 2) {
    nitidez = 2;
  }

  canvas.width = Math.round(tamanho.width * nitidez);
  canvas.height = Math.round(tamanho.height * nitidez);

  const pincel = canvas.getContext("2d");
  pincel.setTransform(nitidez, 0, 0, nitidez, 0, 0);

  return { pincel: pincel, largura: tamanho.width, altura: tamanho.height };
}

// Lê o desenho e cria a lista de pontos.
// "colunas" é quantos pontos cabem na largura: menos colunas, menos pontos.
// "area" é onde o desenho fica dentro do canvas: { x, y, largura, altura }
function criarPontos(retrato, colunas, area) {
  const pontos = [];
  const espaco = area.largura / colunas;
  const linhas = Math.round(area.altura / espaco);

  for (let linha = 0; linha < linhas; linha++) {
    for (let coluna = 0; coluna < colunas; coluna++) {
      // Acha a casa do desenho original que fica no mesmo lugar
      const colunaOriginal = Math.floor(((coluna + 0.5) / colunas) * retrato.colunas);
      const linhaOriginal = Math.floor(((linha + 0.5) / linhas) * retrato.linhas);
      const numero = Number(retrato.numeros[linhaOriginal * retrato.colunas + colunaOriginal]);

      const casaX = area.x + (coluna + 0.5) * espaco;
      const casaY = area.y + (linha + 0.5) * espaco;

      pontos.push({
        casaX: casaX,
        casaY: casaY,
        x: casaX,
        y: casaY,
        velocidadeX: 0,
        velocidadeY: 0,
        raio: Math.sqrt(numero / 9) * espaco * 0.54,
        olho: null
      });
    }
  }

  return pontos;
}

// Tira da lista os pontos que não aparecem, pra não gastar conta com eles
function tirarPontosInvisiveis(pontos) {
  return pontos.filter(function (ponto) {
    return ponto.raio > 0 || ponto.olho !== null;
  });
}

// Coloca um ponto no caminho que o pincel vai pintar
function adicionarPontoNoDesenho(pincel, x, y, raio) {
  pincel.moveTo(x + raio, y);
  pincel.arc(x, y, raio, 0, Math.PI * 2);
}

// Começa rápido e chega devagar. Recebe e devolve um número de 0 a 1
function suavizar(parte) {
  const falta = 1 - parte;
  return 1 - falta * falta * falta;
}

// ======== FOTO DO TOPO ========

const TEMPO_DO_VOO = 1300;
const MAIOR_ESPERA = 600;

// Espalha os pontos pelo canvas e sorteia quanto cada um espera antes de voar
function espalharPontosDoTopo(pontos, medidas) {
  pontos.forEach(function (ponto) {
    ponto.inicioX = Math.random() * medidas.largura;
    ponto.inicioY = Math.random() * medidas.altura;
    ponto.espera = Math.random() * MAIOR_ESPERA;
  });
}

// Desenha um quadro da animação do topo.
// "tempo" é quantos milésimos de segundo passaram desde o começo
function desenharTopo(pincel, medidas, pontos, tempo) {
  pincel.clearRect(0, 0, medidas.largura, medidas.altura);
  pincel.fillStyle = COR_DO_PONTO;

  // Os pontos aparecem aos poucos no comecinho
  pincel.globalAlpha = Math.min(tempo / 300, 1);
  pincel.beginPath();

  pontos.forEach(function (ponto) {
    let parte = (tempo - ponto.espera) / TEMPO_DO_VOO;
    parte = Math.max(0, Math.min(parte, 1));
    const caminho = suavizar(parte);

    // Uma curvinha no meio do voo, pra não ir todo mundo em linha reta
    const curva = Math.sin(caminho * Math.PI) * 18;
    const x = ponto.inicioX + (ponto.casaX - ponto.inicioX) * caminho + curva;
    const y = ponto.inicioY + (ponto.casaY - ponto.inicioY) * caminho - curva;

    // Sai do tamanho dos pontinhos do fundo e chega no tamanho certo
    const raio = 0.6 + (ponto.raio - 0.6) * caminho;
    adicionarPontoNoDesenho(pincel, x, y, raio);
  });

  pincel.fill();
}

// Monta a foto do topo com pontos e depois troca pela foto real
function montarFotoDoTopo() {
  const retrato = document.querySelector(".retrato");
  const canvas = document.querySelector(".retrato-pontos");

  // A classe é colocada no começo do index.html, só pra quem aceita animação
  if (document.documentElement.classList.contains("monta-foto") === false) {
    return;
  }

  // Se a página já abriu mais embaixo, ninguém veria a animação: mostra a foto direto
  if (window.scrollY > 200) {
    retrato.classList.add("pronto");
    return;
  }

  const medidas = prepararCanvas(canvas);
  const lugarDaFoto = retrato.getBoundingClientRect();
  const lugarDoCanvas = canvas.getBoundingClientRect();
  const area = {
    x: lugarDaFoto.left - lugarDoCanvas.left,
    y: lugarDaFoto.top - lugarDoCanvas.top,
    largura: lugarDaFoto.width,
    altura: lugarDaFoto.height
  };

  let colunas = 64;
  if (telaPequena() === true) {
    colunas = 46;
  }

  const pontos = tirarPontosInvisiveis(criarPontos(RETRATO_PABLO, colunas, area));
  espalharPontosDoTopo(pontos, medidas);

  let comeco = null;

  function proximoQuadro(agora) {
    if (comeco === null) {
      comeco = agora;
    }
    const tempo = agora - comeco;
    desenharTopo(medidas.pincel, medidas, pontos, tempo);

    // Todo mundo chegou: o CSS troca os pontos pela foto
    if (tempo > TEMPO_DO_VOO + MAIOR_ESPERA + 300) {
      retrato.classList.add("pronto");
      return;
    }
    requestAnimationFrame(proximoQuadro);
  }

  requestAnimationFrame(proximoQuadro);
}

// ======== CHIQUINHO ========

const ALCANCE_DO_MOUSE = 48;
const FORCA_DA_MOLA = 0.018;
const PASSO_DA_ANIMACAO = 1000 / 60;

// Tudo que muda enquanto o Chiquinho está na tela
const chiquinho = {
  canvas: null,
  medidas: null,
  pontos: [],
  // Distância entre um ponto e outro
  espaco: 0,
  olhos: [],
  // Força que puxa os pontos pra casa. Começa fraca, pra ele se montar com calma
  mola: FORCA_DA_MOLA,
  naTela: false,
  mostrandoFoto: false,
  animando: false,
  ultimoTempo: 0,
  tempoGuardado: 0,
  // Onde está o mouse (ou o dedo), contando a partir do canto da janela
  mouseX: null,
  mouseY: null,
  // Pra onde ele olha quando ninguém mexe o mouse: de -1 a 1
  olharX: 0,
  olharY: 0,
  proximaPiscada: 0,
  comecoDaPiscada: null
};

// Marca quais pontos são dos olhos. Eles ficam coloridos e mudam conforme a pupila anda
function marcarPontosDosOlhos(pontos, olhos) {
  pontos.forEach(function (ponto) {
    olhos.forEach(function (olho) {
      const distanciaX = (ponto.casaX - olho.x) / olho.raioX;
      const distanciaY = (ponto.casaY - olho.y) / olho.raioY;

      // Dentro do olho a conta dá menos de 1
      if (distanciaX * distanciaX + distanciaY * distanciaY < 1) {
        ponto.olho = olho;
      }
    });
  });
}

// Cria os pontos do Chiquinho no tamanho atual da tela
function prepararChiquinho() {
  const retrato = document.querySelector(".gato-retrato");
  const lugarDoRetrato = retrato.getBoundingClientRect();
  const lugarDoCanvas = chiquinho.canvas.getBoundingClientRect();
  const area = {
    x: lugarDoRetrato.left - lugarDoCanvas.left,
    y: lugarDoRetrato.top - lugarDoCanvas.top,
    largura: lugarDoRetrato.width,
    altura: lugarDoRetrato.height
  };

  let colunas = 72;
  if (telaPequena() === true) {
    colunas = 56;
  }

  chiquinho.medidas = prepararCanvas(chiquinho.canvas);
  chiquinho.espaco = area.largura / colunas;

  // No retratos.js os olhos estão em "partes" da largura e da altura (0 a 1)
  chiquinho.olhos = [];
  RETRATO_CHIQUINHO.olhos.forEach(function (olho) {
    chiquinho.olhos.push({
      x: area.x + olho.x * area.largura,
      y: area.y + olho.y * area.altura,
      raioX: olho.raioX * area.largura,
      raioY: olho.raioY * area.altura,
      pupilaX: 0,
      pupilaY: 0
    });
  });

  const pontos = criarPontos(RETRATO_CHIQUINHO, colunas, area);
  marcarPontosDosOlhos(pontos, chiquinho.olhos);
  chiquinho.pontos = tirarPontosInvisiveis(pontos);
}

// Joga os pontos pra longe da casa deles. Depois a mola traz todos de volta
function espalharChiquinho() {
  chiquinho.mola = 0.0004;

  chiquinho.pontos.forEach(function (ponto) {
    ponto.x = Math.random() * chiquinho.medidas.largura;
    ponto.y = Math.random() * chiquinho.medidas.altura;
    ponto.velocidadeX = 0;
    ponto.velocidadeY = 0;
  });
}

// Move cada ponto um pouquinho: a mola puxa pra casa e o mouse empurra pra longe
function moverPontosDoChiquinho(mouseX, mouseY) {
  // A mola vai ficando mais forte até chegar na força normal
  chiquinho.mola = Math.min(chiquinho.mola * 1.045, FORCA_DA_MOLA);

  chiquinho.pontos.forEach(function (ponto) {
    ponto.velocidadeX += (ponto.casaX - ponto.x) * chiquinho.mola;
    ponto.velocidadeY += (ponto.casaY - ponto.y) * chiquinho.mola;

    if (mouseX !== null) {
      const distanciaX = ponto.x - mouseX;
      const distanciaY = ponto.y - mouseY;
      const distancia = Math.sqrt(distanciaX * distanciaX + distanciaY * distanciaY);

      if (distancia < ALCANCE_DO_MOUSE && distancia > 0) {
        // Quanto mais perto do mouse, mais forte o empurrão
        const forca = (1 - distancia / ALCANCE_DO_MOUSE) * 1.6;
        ponto.velocidadeX += (distanciaX / distancia) * forca;
        ponto.velocidadeY += (distanciaY / distancia) * forca;
      }
    }

    // Vai perdendo velocidade, senão balança pra sempre
    ponto.velocidadeX = ponto.velocidadeX * 0.84;
    ponto.velocidadeY = ponto.velocidadeY * 0.84;
    ponto.x += ponto.velocidadeX;
    ponto.y += ponto.velocidadeY;
  });
}

// Leva a pupila de cada olho pra direção do mouse
function moverPupilas(mouseX, mouseY) {
  chiquinho.olhos.forEach(function (olho) {
    let direcaoX = chiquinho.olharX;
    let direcaoY = chiquinho.olharY;

    if (mouseX !== null) {
      const distanciaX = mouseX - olho.x;
      const distanciaY = mouseY - olho.y;
      const distancia = Math.sqrt(distanciaX * distanciaX + distanciaY * distanciaY);

      // Longe (220px ou mais) a pupila vai até o canto. Perto, ela anda menos
      const quanto = Math.min(distancia / 220, 1);
      if (distancia > 0) {
        direcaoX = (distanciaX / distancia) * quanto;
        direcaoY = (distanciaY / distancia) * quanto;
      }
    }

    // Anda só uma parte do caminho por vez, pra ficar macio
    const destinoX = direcaoX * olho.raioX * 0.45;
    const destinoY = direcaoY * olho.raioY * 0.4;
    olho.pupilaX += (destinoX - olho.pupilaX) * 0.14;
    olho.pupilaY += (destinoY - olho.pupilaY) * 0.14;
  });
}

// Devolve quanto o olho está aberto: 1 é aberto e 0 é fechado
function calcularAberturaDosOlhos(agora) {
  const duracao = 260;

  if (chiquinho.comecoDaPiscada === null && agora > chiquinho.proximaPiscada) {
    chiquinho.comecoDaPiscada = agora;

    // Sem mouse pra seguir, ele olha pra outro lado depois de piscar
    chiquinho.olharX = Math.random() * 2 - 1;
    chiquinho.olharY = Math.random() - 0.5;
  }

  if (chiquinho.comecoDaPiscada === null) {
    return 1;
  }

  const parte = (agora - chiquinho.comecoDaPiscada) / duracao;
  if (parte >= 1) {
    chiquinho.comecoDaPiscada = null;
    // Pisca de novo daqui 3 a 7 segundos
    chiquinho.proximaPiscada = agora + 3000 + Math.random() * 4000;
    return 1;
  }

  // Fecha na primeira metade e abre na segunda
  return Math.abs(parte * 2 - 1);
}

// Diz o tamanho de um ponto do olho: some dentro da pupila e quando o olho fecha
function calcularRaioDoPontoDoOlho(ponto, abertura) {
  const olho = ponto.olho;
  const raioCheio = chiquinho.espaco * 0.52;

  // Pálpebra: os pontos de cima e de baixo somem primeiro
  if (Math.abs(ponto.casaY - olho.y) > olho.raioY * abertura) {
    return 0;
  }

  const distanciaX = (ponto.casaX - olho.x - olho.pupilaX) / (olho.raioX * 0.5);
  const distanciaY = (ponto.casaY - olho.y - olho.pupilaY) / (olho.raioY * 0.6);
  const distancia = Math.sqrt(distanciaX * distanciaX + distanciaY * distanciaY);

  // De 0.8 a 1.2 o ponto vai crescendo, pra borda da pupila não ficar pulando
  const parte = Math.max(0, Math.min((distancia - 0.8) / 0.4, 1));
  return raioCheio * parte;
}

// Desenha o Chiquinho: primeiro o pelo, depois os olhos com a cor de destaque
function desenharChiquinho(abertura) {
  const pincel = chiquinho.medidas.pincel;
  pincel.clearRect(0, 0, chiquinho.medidas.largura, chiquinho.medidas.altura);

  pincel.fillStyle = COR_DO_PONTO;
  pincel.beginPath();
  chiquinho.pontos.forEach(function (ponto) {
    if (ponto.olho === null) {
      adicionarPontoNoDesenho(pincel, ponto.x, ponto.y, ponto.raio);
    }
  });
  pincel.fill();

  pincel.fillStyle = COR_DOS_OLHOS;
  pincel.beginPath();
  chiquinho.pontos.forEach(function (ponto) {
    if (ponto.olho !== null) {
      const raio = calcularRaioDoPontoDoOlho(ponto, abertura);
      if (raio > 0) {
        adicionarPontoNoDesenho(pincel, ponto.x, ponto.y, raio);
      }
    }
  });
  pincel.fill();
}

// Um quadro da animação do Chiquinho
function animarChiquinho(agora) {
  // Fora da tela ou mostrando a foto: para de gastar bateria
  if (chiquinho.naTela === false || chiquinho.mostrandoFoto === true) {
    chiquinho.animando = false;
    return;
  }

  // Posição do mouse contando a partir do canto do canvas
  let mouseX = null;
  let mouseY = null;
  if (chiquinho.mouseX !== null) {
    const lugarDoCanvas = chiquinho.canvas.getBoundingClientRect();
    mouseX = chiquinho.mouseX - lugarDoCanvas.left;
    mouseY = chiquinho.mouseY - lugarDoCanvas.top;
  }

  // Tem tela que mostra 60 quadros por segundo e tela que mostra 144.
  // Os pontos andam sempre 60 vezes por segundo, então a velocidade é igual em todas
  chiquinho.tempoGuardado += Math.min(agora - chiquinho.ultimoTempo, 100);
  chiquinho.ultimoTempo = agora;
  while (chiquinho.tempoGuardado >= PASSO_DA_ANIMACAO) {
    moverPontosDoChiquinho(mouseX, mouseY);
    moverPupilas(mouseX, mouseY);
    chiquinho.tempoGuardado -= PASSO_DA_ANIMACAO;
  }

  desenharChiquinho(calcularAberturaDosOlhos(agora));
  requestAnimationFrame(animarChiquinho);
}

// Liga a animação, se ela já não estiver ligada
function ligarChiquinho() {
  if (chiquinho.animando === true) {
    return;
  }
  chiquinho.animando = true;
  chiquinho.ultimoTempo = performance.now();
  chiquinho.proximaPiscada = chiquinho.ultimoTempo + 2500;
  requestAnimationFrame(animarChiquinho);
}

// Guarda onde está o mouse ou o dedo
function adicionarEventosDoMouse() {
  function guardarPosicao(evento) {
    chiquinho.mouseX = evento.clientX;
    chiquinho.mouseY = evento.clientY;
  }

  function esquecerPosicao() {
    chiquinho.mouseX = null;
    chiquinho.mouseY = null;
  }

  // Quando o dedo sai da tela não tem mais o que seguir. O mouse continua lá
  function soltarDedo(evento) {
    if (evento.pointerType !== "mouse") {
      esquecerPosicao();
    }
  }

  document.addEventListener("pointermove", guardarPosicao);
  document.addEventListener("pointerdown", guardarPosicao);
  document.addEventListener("pointerup", soltarDedo);
  document.addEventListener("pointercancel", soltarDedo);
  document.documentElement.addEventListener("mouseleave", esquecerPosicao);
}

// Botão que troca entre o desenho de pontos e a foto real
function adicionarEventoDoBotaoDaFoto(gato) {
  const botao = document.querySelector(".gato-botao");
  botao.hidden = false;

  botao.addEventListener("click", function () {
    if (chiquinho.mostrandoFoto === true) {
      chiquinho.mostrandoFoto = false;
      gato.classList.add("em-pontos");
      botao.textContent = "Ver a foto";
      espalharChiquinho();
      ligarChiquinho();
    } else {
      chiquinho.mostrandoFoto = true;
      gato.classList.remove("em-pontos");
      botao.textContent = "Ver em pontos";
    }
  });
}

// Começa a animação quando o Chiquinho aparece na tela e para quando ele sai
function observarChiquinho(retrato) {
  let jaMontou = false;

  const observador = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (entrada) {
      chiquinho.naTela = entrada.isIntersecting;

      if (entrada.isIntersecting === true && chiquinho.mostrandoFoto === false) {
        if (jaMontou === false) {
          jaMontou = true;
          espalharChiquinho();
        }
        ligarChiquinho();
      }
    });
  }, { threshold: 0.25 });

  observador.observe(retrato);
}

// Prepara o Chiquinho de pontos. Sem isso, a foto normal continua no lugar
function montarChiquinho() {
  const gato = document.querySelector(".gato");
  const retrato = document.querySelector(".gato-retrato");
  const querMenosAnimacao = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (querMenosAnimacao === true) {
    return;
  }
  if ("IntersectionObserver" in window === false) {
    return;
  }

  chiquinho.canvas = document.querySelector(".gato-pontos");
  gato.classList.add("em-pontos");
  prepararChiquinho();
  adicionarEventosDoMouse();
  adicionarEventoDoBotaoDaFoto(gato);
  observarChiquinho(retrato);

  // Se a largura da janela mudar, refaz os pontos no tamanho novo
  let larguraDaJanela = window.innerWidth;
  window.addEventListener("resize", function () {
    if (window.innerWidth !== larguraDaJanela) {
      larguraDaJanela = window.innerWidth;
      prepararChiquinho();
    }
  });
}

document.addEventListener("DOMContentLoaded", function () {
  montarFotoDoTopo();
  montarChiquinho();
});
