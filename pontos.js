// ======== RETRATOS FEITOS DE PONTOS ========

// Os desenhos (RETRATO_PABLO e RETRATO_CHIQUINHO) vêm do arquivo retratos.js.
// Cada ponto sabe a casa dele no desenho e onde ele está agora.
// Animar é só ir levando cada ponto até a casa dele.

const COR_DO_PONTO = "#ecebe6";
const COR_DOS_OLHOS = "#d4d88a";
// Espaço, em pixels, que fica sempre vazio em volta de cada canvas
const FOLGA_DA_BORDA = 3;

// Diz se a tela é de celular ou tablet em pé (mesmo tamanho usado no style.css)
function telaPequena() {
  return window.matchMedia("(max-width: 860px)").matches;
}

// Diz se a pessoa usa mouse, e não só o dedo
function temMouse() {
  return window.matchMedia("(hover: hover)").matches;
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
// Quem encosta na borda do canvas não é desenhado: o navegador às vezes deixa
// um pedacinho desse ponto preso do lado de fora, mesmo depois de apagar tudo
function adicionarPontoNoDesenho(medidas, x, y, raio) {
  const distanciaDaBorda = Math.min(x, y, medidas.largura - x, medidas.altura - y);

  if (distanciaDaBorda - raio < FOLGA_DA_BORDA) {
    return;
  }

  medidas.pincel.moveTo(x + raio, y);
  medidas.pincel.arc(x, y, raio, 0, Math.PI * 2);
}

// Chama a função quando a largura da janela muda.
// Só a largura: no celular a altura muda toda hora, com a barra do navegador
function aoMudarLarguraDaJanela(funcao) {
  let largura = window.innerWidth;

  window.addEventListener("resize", function () {
    if (window.innerWidth !== largura) {
      largura = window.innerWidth;
      funcao();
    }
  });
}

// Começa rápido e chega devagar. Recebe e devolve um número de 0 a 1
function suavizar(parte) {
  const falta = 1 - parte;
  return 1 - falta * falta * falta;
}

// ======== FOTO DO TOPO ========

const TEMPO_DE_CADA_PROJETO = 1900;

// Tudo que muda na foto do topo
const topo = {
  retrato: null,
  medidas: null,
  area: null,
  pontos: [],
  // Onde cada ponto fica em cada desenho
  destinosDaFoto: [],
  destinosDosProjetos: [],
  // Dados do voo que está acontecendo
  voando: false,
  comecoDoVoo: null,
  tempoDoVoo: 0,
  maiorEspera: 0,
  // Prévia dos projetos, que aparece com o mouse no botão
  abertura: true,
  querVerProjetos: false,
  projetoDaVez: 0,
  relogio: null
};

// Transforma um desenho numa lista de destinos, só com os pontos que aparecem
function criarDestinos(retrato, colunas) {
  return tirarPontosInvisiveis(criarPontos(retrato, colunas, topo.area));
}

// Manda todos os pontos voarem de onde estão até o desenho novo.
// "tempo" é quanto dura o voo e "maiorEspera" é quanto o mais atrasado espera pra sair
function voarPara(destinos, tempo, maiorEspera) {
  topo.pontos.forEach(function (ponto, posicao) {
    // Os desenhos têm quantidades diferentes de pontos.
    // Quando sobra ponto, dois ou mais vão pro mesmo lugar.
    // Multiplica antes de dividir: ao contrário, o arredondamento deixava buracos na foto
    const destino = destinos[Math.floor((posicao * destinos.length) / topo.pontos.length)];

    ponto.inicioX = ponto.x;
    ponto.inicioY = ponto.y;
    ponto.inicioRaio = ponto.raio;
    ponto.casaX = destino.casaX;
    ponto.casaY = destino.casaY;
    ponto.casaRaio = destino.raio;
    ponto.espera = Math.random() * maiorEspera;
  });

  topo.tempoDoVoo = tempo;
  topo.maiorEspera = maiorEspera;
  topo.comecoDoVoo = null;

  if (topo.voando === false) {
    topo.voando = true;
    requestAnimationFrame(animarTopo);
  }
}

// Desenha um quadro do voo.
// "tempo" é quantos milésimos de segundo passaram desde o começo dele
function desenharTopo(tempo) {
  const pincel = topo.medidas.pincel;
  pincel.clearRect(0, 0, topo.medidas.largura, topo.medidas.altura);
  pincel.fillStyle = COR_DO_PONTO;

  pincel.beginPath();
  topo.pontos.forEach(function (ponto) {
    let parte = (tempo - ponto.espera) / topo.tempoDoVoo;
    parte = Math.max(0, Math.min(parte, 1));
    const caminho = suavizar(parte);

    // Uma curvinha no meio do voo, pra não ir todo mundo em linha reta
    const curva = Math.sin(caminho * Math.PI) * 18;
    ponto.x = ponto.inicioX + (ponto.casaX - ponto.inicioX) * caminho + curva;
    ponto.y = ponto.inicioY + (ponto.casaY - ponto.inicioY) * caminho - curva;
    ponto.raio = ponto.inicioRaio + (ponto.casaRaio - ponto.inicioRaio) * caminho;
    adicionarPontoNoDesenho(topo.medidas, ponto.x, ponto.y, ponto.raio);
  });
  pincel.fill();
}

// Um quadro da animação do topo. Ela para sozinha quando todos os pontos chegam
function animarTopo(agora) {
  if (topo.comecoDoVoo === null) {
    topo.comecoDoVoo = agora;
  }
  const tempo = agora - topo.comecoDoVoo;
  desenharTopo(tempo);

  if (tempo > topo.tempoDoVoo + topo.maiorEspera) {
    topo.voando = false;
    terminarVoo();
    return;
  }
  requestAnimationFrame(animarTopo);
}

// Depois de cada voo: ou passa pro próximo projeto, ou mostra a foto real
function terminarVoo() {
  // O mouse já estava no botão quando a abertura terminou: começa a prévia agora
  if (topo.abertura === true) {
    topo.abertura = false;
    if (document.querySelector(".botao-projetos:hover") !== null && temMouse() === true) {
      comecarPreviaDosProjetos();
      return;
    }
  }

  if (topo.querVerProjetos === true) {
    topo.relogio = setTimeout(mostrarProximoProjeto, TEMPO_DE_CADA_PROJETO);
    return;
  }

  // Um respiro pra dar tempo de ver a foto em pontos antes de virar foto
  topo.relogio = setTimeout(function () {
    topo.retrato.classList.remove("em-pontos");
    topo.retrato.classList.add("pronto");
  }, 250);
}

// Faz os pontos virarem o projeto da vez e escreve o nome dele embaixo
function mostrarProximoProjeto() {
  const projeto = topo.destinosDosProjetos[topo.projetoDaVez];
  const nome = document.querySelector(".retrato-nome");

  nome.textContent = projeto.nome;
  topo.retrato.classList.add("em-pontos", "com-nome");
  voarPara(projeto.destinos, 650, 200);
  topo.projetoDaVez = (topo.projetoDaVez + 1) % topo.destinosDosProjetos.length;
}

// Mouse no botão: começa a mostrar os projetos
function comecarPreviaDosProjetos() {
  // Espera a abertura do site terminar
  if (topo.abertura === true || topo.querVerProjetos === true) {
    return;
  }
  topo.querVerProjetos = true;
  clearTimeout(topo.relogio);
  mostrarProximoProjeto();
}

// Mouse saiu do botão: os pontos voltam a ser a foto
function terminarPreviaDosProjetos() {
  if (topo.querVerProjetos === false) {
    return;
  }
  topo.querVerProjetos = false;
  clearTimeout(topo.relogio);
  topo.retrato.classList.remove("com-nome");
  voarPara(topo.destinosDaFoto, 650, 200);
}

// Liga a prévia no botão "Ver projetos", com o mouse ou com a tecla Tab
function adicionarEventosDoBotaoDosProjetos() {
  const botao = document.querySelector(".botao-projetos");

  botao.addEventListener("pointerenter", function (evento) {
    // No celular o toque já leva direto pros projetos
    if (evento.pointerType === "mouse") {
      comecarPreviaDosProjetos();
    }
  });
  botao.addEventListener("focus", function () {
    if (botao.matches(":focus-visible") === true) {
      comecarPreviaDosProjetos();
    }
  });
  botao.addEventListener("pointerleave", terminarPreviaDosProjetos);
  botao.addEventListener("blur", terminarPreviaDosProjetos);
  botao.addEventListener("click", terminarPreviaDosProjetos);
}

// Descobre onde a foto está dentro do canvas e calcula os destinos de cada desenho
function prepararTopo() {
  const canvas = document.querySelector(".retrato-pontos");
  const lugarDaFoto = topo.retrato.getBoundingClientRect();
  const lugarDoCanvas = canvas.getBoundingClientRect();

  topo.medidas = prepararCanvas(canvas);
  topo.area = {
    x: lugarDaFoto.left - lugarDoCanvas.left,
    y: lugarDaFoto.top - lugarDoCanvas.top,
    largura: lugarDaFoto.width,
    altura: lugarDaFoto.height
  };

  let colunas = 64;
  let colunasDoProjeto = 52;
  if (telaPequena() === true) {
    colunas = 46;
    colunasDoProjeto = 36;
  }

  topo.destinosDaFoto = criarDestinos(RETRATO_PABLO, colunas);
  topo.destinosDosProjetos = [
    { nome: "UGD", destinos: criarDestinos(DESENHO_UGD, colunasDoProjeto) },
    { nome: "Hiss Havoc", destinos: criarDestinos(DESENHO_HISS_HAVOC, colunasDoProjeto) },
    { nome: pegarTexto("arvore"), destinos: criarDestinos(DESENHO_ARVORE, colunasDoProjeto) }
  ];

  // Um ponto pra cada ponto da foto, começando já no lugar certo
  topo.pontos = [];
  topo.destinosDaFoto.forEach(function (destino) {
    topo.pontos.push({ x: destino.casaX, y: destino.casaY, raio: destino.raio });
  });
}

// ======== ABERTURA DO SITE ========

// Os pontos entram por fora da janela e voam até a foto.
// O canvas da foto é pequeno e cortaria eles num quadrado,
// então a abertura usa outro, que cobre a janela toda e some no final

const TEMPO_DA_ABERTURA = 1600;
const MAIOR_ESPERA_DA_ABERTURA = 500;
// A quantos pixels de um texto o ponto começa a diminuir, até sumir em cima dele
const FOLGA_DO_TEXTO = 24;

const aberturaDoSite = {
  canvas: null,
  medidas: null,
  textos: [],
  comeco: null
};

// Diz onde está o meio da foto, contando a partir do canto da janela
function acharMeioDaFoto() {
  const foto = topo.retrato.getBoundingClientRect();
  return { x: foto.left + foto.width / 2, y: foto.top + foto.height / 2 };
}

// Mede quanto um ponto precisa andar, do meio da foto pra fora, até sair da janela
function medirDistanciaAteSair(meio, angulo) {
  const direcaoX = Math.cos(angulo);
  const direcaoY = Math.sin(angulo);
  let ateOLado = meio.x / Math.abs(direcaoX);
  let ateEmCimaOuEmbaixo = meio.y / Math.abs(direcaoY);

  if (direcaoX > 0) {
    ateOLado = (window.innerWidth - meio.x) / direcaoX;
  }
  if (direcaoY > 0) {
    ateEmCimaOuEmbaixo = (window.innerHeight - meio.y) / direcaoY;
  }
  return Math.min(ateOLado, ateEmCimaOuEmbaixo);
}

// Diz onde o ponto está numa parte do caminho (0 é lá fora e 1 é na foto).
// A resposta conta a partir do meio da foto
function acharLugarNoCaminho(ponto, caminho) {
  // O desvio pro lado deixa o caminho curvo, como se os pontos fossem puxados pela foto
  const desvio = Math.sin(caminho * Math.PI) * ponto.distancia * 0.16;
  const inicioX = Math.cos(ponto.angulo) * ponto.distancia;
  const inicioY = Math.sin(ponto.angulo) * ponto.distancia;

  return {
    x: inicioX + (ponto.fimX - inicioX) * caminho - Math.sin(ponto.angulo) * desvio,
    y: inicioY + (ponto.fimY - inicioY) * caminho + Math.cos(ponto.angulo) * desvio
  };
}

// Diz se um ponto passaria por cima do texto do topo no caminho até a foto
function passaPeloTexto(ponto, meio, texto) {
  for (let caminho = 0; caminho < 1; caminho += 0.04) {
    const lugar = acharLugarNoCaminho(ponto, caminho);
    const x = meio.x + lugar.x;
    const y = meio.y + lugar.y;

    if (x > texto.left && x < texto.right && y > texto.top && y < texto.bottom) {
      return true;
    }
  }
  return false;
}

// Escolhe de que lado de fora da janela cada ponto vem
function espalharPontosForaDaJanela() {
  const meio = acharMeioDaFoto();
  // Uns saem de bem mais longe que outros. Se saíssem todos da beirada,
  // daria pra ver o formato da janela encolhendo em volta da foto
  const maiorSobra = Math.max(window.innerWidth, window.innerHeight) * 0.7;
  const texto = document.querySelector(".hero-texto").getBoundingClientRect();
  const meioNoCanvasX = topo.area.x + topo.area.largura / 2;
  const meioNoCanvasY = topo.area.y + topo.area.altura / 2;

  topo.pontos.forEach(function (ponto, posicao) {
    const destino = topo.destinosDaFoto[posicao];

    ponto.fimX = destino.casaX - meioNoCanvasX;
    ponto.fimY = destino.casaY - meioNoCanvasY;
    ponto.fimRaio = destino.raio;
    ponto.espera = Math.random() * MAIOR_ESPERA_DA_ABERTURA;

    // Sorteia um lado que não passe pelo texto. Depois de 20 tentativas fica com o último
    let tentativas = 0;
    do {
      ponto.angulo = Math.random() * Math.PI * 2;
      ponto.distancia = medirDistanciaAteSair(meio, ponto.angulo) + 20 + Math.random() * maiorSobra;
      tentativas++;
    } while (tentativas < 20 && passaPeloTexto(ponto, meio, texto) === true);
  });
}

// Mede só o espaço das letras. A caixa do elemento às vezes ocupa a linha inteira,
// e os pontos sumiriam numa faixa reta sem motivo
function medirLugarDasLetras(elemento) {
  const selecao = document.createRange();
  selecao.selectNodeContents(elemento);
  return selecao.getBoundingClientRect();
}

// Devolve de 0 a 1 o tamanho do ponto: 0 em cima de um texto e 1 longe de todos
function calcularTamanhoPertoDosTextos(x, y, lugaresDosTextos) {
  let tamanho = 1;

  lugaresDosTextos.forEach(function (lugar) {
    const distanciaX = Math.max(lugar.left - x, x - lugar.right, 0);
    const distanciaY = Math.max(lugar.top - y, y - lugar.bottom, 0);
    const distancia = Math.sqrt(distanciaX * distanciaX + distanciaY * distanciaY);
    tamanho = Math.min(tamanho, distancia / FOLGA_DO_TEXTO);
  });

  return tamanho;
}

// Desenha um quadro da abertura
function desenharAbertura(tempo) {
  const medidas = aberturaDoSite.medidas;
  const meio = acharMeioDaFoto();
  const lugaresDosTextos = [];

  aberturaDoSite.textos.forEach(function (texto) {
    lugaresDosTextos.push(medirLugarDasLetras(texto));
  });

  medidas.pincel.clearRect(0, 0, medidas.largura, medidas.altura);

  // A pessoa já rolou a página e a foto virou a nuvem em 3D (nuvem.js): aqui não desenha mais nada
  if (topo.retrato.classList.contains("na-nuvem") === true) {
    return;
  }

  medidas.pincel.fillStyle = COR_DO_PONTO;
  medidas.pincel.beginPath();
  topo.pontos.forEach(function (ponto) {
    let parte = (tempo - ponto.espera) / TEMPO_DA_ABERTURA;
    parte = Math.max(0, Math.min(parte, 1));
    const caminho = suavizar(parte);
    const lugar = acharLugarNoCaminho(ponto, caminho);
    const x = meio.x + lugar.x;
    const y = meio.y + lugar.y;

    // Fora da janela não precisa desenhar
    if (x < 0 || x > medidas.largura || y < 0 || y > medidas.altura) {
      return;
    }

    // Sai do tamanho dos pontinhos do fundo e chega no tamanho dele na foto
    let raio = 0.8 + (ponto.fimRaio - 0.8) * caminho;
    // Quem já está chegando volta ao tamanho normal, senão a foto ficaria falhada perto do texto
    const chegando = (caminho - 0.8) / 0.2;
    raio = raio * Math.max(calcularTamanhoPertoDosTextos(x, y, lugaresDosTextos), chegando);
    adicionarPontoNoDesenho(medidas, x, y, raio);
  });
  medidas.pincel.fill();
}

// Um quadro da animação de abertura
function animarAbertura(agora) {
  // A janela mudou de tamanho no meio da abertura: ela já foi encerrada
  if (aberturaDoSite.canvas === null) {
    return;
  }
  if (aberturaDoSite.comeco === null) {
    aberturaDoSite.comeco = agora;
  }
  const tempo = agora - aberturaDoSite.comeco;

  if (tempo > TEMPO_DA_ABERTURA + MAIOR_ESPERA_DA_ABERTURA) {
    encerrarAbertura();
    return;
  }
  desenharAbertura(tempo);
  requestAnimationFrame(animarAbertura);
}

// Tira o canvas da janela toda e deixa a foto em pontos no canvas dela
function encerrarAbertura() {
  if (aberturaDoSite.canvas === null) {
    return;
  }
  aberturaDoSite.canvas.remove();
  aberturaDoSite.canvas = null;

  // Os pontos já estão no lugar: é um voo de 1 milésimo, que no fim mostra a foto real
  voarPara(topo.destinosDaFoto, 1, 0);
  desenharTopo(1);
}

// Cria o canvas da janela toda e começa a abertura
function comecarAbertura() {
  aberturaDoSite.canvas = document.createElement("canvas");
  aberturaDoSite.canvas.className = "abertura-pontos";
  aberturaDoSite.canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(aberturaDoSite.canvas);

  aberturaDoSite.medidas = prepararCanvas(aberturaDoSite.canvas);
  aberturaDoSite.textos = document.querySelectorAll(".menu a, .hero-texto > *, .faixa-grupo > *");
  espalharPontosForaDaJanela();
  requestAnimationFrame(animarAbertura);
}

// Monta a foto do topo com pontos quando o site abre e liga a prévia no botão
function montarFotoDoTopo() {
  topo.retrato = document.querySelector(".retrato");

  // A classe é colocada no começo do index.html, só pra quem aceita animação
  if (document.documentElement.classList.contains("monta-foto") === false) {
    return;
  }

  prepararTopo();
  adicionarEventosDoBotaoDosProjetos();
  aoMudarLarguraDaJanela(function () {
    // No meio de uma animação os pontos são refeitos no tamanho novo e a foto volta
    topo.querVerProjetos = false;
    topo.retrato.classList.remove("com-nome");
    prepararTopo();
    encerrarAbertura();
    voarPara(topo.destinosDaFoto, 1, 0);
  });

  // Se a página já abriu mais embaixo, ninguém veria a animação: mostra a foto direto
  if (window.scrollY > 200) {
    topo.abertura = false;
    topo.retrato.classList.add("pronto");
    return;
  }

  comecarAbertura();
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
      adicionarPontoNoDesenho(chiquinho.medidas, ponto.x, ponto.y, ponto.raio);
    }
  });
  pincel.fill();

  pincel.fillStyle = COR_DOS_OLHOS;
  pincel.beginPath();
  chiquinho.pontos.forEach(function (ponto) {
    if (ponto.olho !== null) {
      const raio = calcularRaioDoPontoDoOlho(ponto, abertura);
      if (raio > 0) {
        adicionarPontoNoDesenho(chiquinho.medidas, ponto.x, ponto.y, raio);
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
      botao.textContent = pegarTexto("verFoto");
      espalharChiquinho();
      ligarChiquinho();
    } else {
      chiquinho.mostrandoFoto = true;
      gato.classList.remove("em-pontos");
      botao.textContent = pegarTexto("verPontos");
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

  aoMudarLarguraDaJanela(prepararChiquinho);
}

document.addEventListener("DOMContentLoaded", function () {
  montarFotoDoTopo();
  montarChiquinho();
});
