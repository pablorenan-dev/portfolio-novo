// ======== NUVEM DE PONTOS EM 3D ========

// Uma nuvem só de pontos acompanha a rolagem da página inteira:
// 1. sai da foto do topo e monta um notebook fechado
// 2. o notebook abre, com o vídeo do primeiro projeto rodando na tela dele
// 3. a tela do notebook voa pro lugar do projeto, e os pontos do corpo dele completam a imagem
// 4. quando os pontos encostam um no outro, o vídeo de verdade aparece no lugar deles
// 5. voa pro próximo projeto, até o simulador, e depois vai embora
//
// São milhares de pontos, então quem desenha é a placa de vídeo (WebGL).
// O JavaScript só conta pra ela em que parte do caminho a nuvem está.

// Os pontos ficam numa grade com a mesma proporção dos vídeos (16 por 10)
const GRADE_DO_PC = { colunas: 304, linhas: 190 };
const GRADE_DO_CELULAR = { colunas: 160, linhas: 100 };

// Paradas do caminho. As telas dos projetos vêm depois do notebook: 2, 3, 4 e 5
const PARADA_FOTO = 0;
const PARADA_NOTEBOOK = 1;
const PRIMEIRA_TELA = 2;

// O que a nuvem está formando. A placa de vídeo recebe esses mesmos números
const FORMA_FOTO = 0;
const FORMA_NOTEBOOK = 1;
const FORMA_TELA = 2;
const FORMA_LONGE = 3;

// Medidas do notebook. A largura dele vale 1 e o resto é em relação a ela
const NOTEBOOK = {
  larguraDaTela: 0.94,
  alturaDaTela: 0.5875,
  inicioDaTela: 0.032,
  alturaDaTampa: 0.64,
  profundidade: 0.67,
  espessura: 0.026
};

// O adesivo do Chiquinho nas costas da tampa, com a mesma proporção do retrato dele
const ADESIVO = { largura: 0.336, altura: 0.42, comeco: 0.11 };

// Partes do notebook. As três primeiras ficam na tampa e giram junto com ela
const PARTE_TELA = 0;
const PARTE_BORDA_DA_TAMPA = 1;
const PARTE_COSTAS = 2;
const PARTE_TECLADO = 3;
const PARTE_BASE = 4;

// Quantos textos a nuvem consegue desviar ao mesmo tempo
const MAXIMO_DE_TEXTOS = 8;
// Sem rolar por esse tempo (em milissegundos), a nuvem termina o caminho sozinha
const TEMPO_PARADO = 160;

// ======== PROGRAMAS DA PLACA DE VÍDEO ========

// Roda uma vez pra cada ponto e decide onde ele fica
const PROGRAMA_DOS_PONTOS = `
  attribute vec2 aGrade;     // lugar do ponto na tela do projeto, de 0 a 1
  attribute vec4 aNotebook;  // lugar no notebook (x, y, z) e a parte dele
  attribute float aTom;      // claridade no notebook. Acima de 1 é a cor de acento
  attribute float aSorte;    // número sorteado, de 0 a 1

  uniform vec2 uJanela;
  uniform float uNitidez;
  uniform float uTempo;
  uniform float uVoo;        // 0 = saindo, 1 = chegou
  uniform mediump float uFormaDe;
  uniform mediump float uFormaPara;
  uniform vec3 uFotoNaJanela;     // centro (x, y) e largura
  uniform vec3 uNotebook;    // centro (x, y) e largura
  uniform vec2 uGiro;        // pro lado e pra baixo
  uniform float uTampa;      // ângulo da tampa: 0 é fechada
  uniform vec4 uTelaDe;      // centro (x, y), largura e altura
  uniform vec4 uTelaPara;
  uniform vec2 uGrade;       // quantas colunas e linhas de pontos
  uniform float uSomeNoMeio;
  uniform float uForcaDosTextos[${MAXIMO_DE_TEXTOS}];
  uniform vec4 uTextos[${MAXIMO_DE_TEXTOS}];

  varying vec2 vGrade;
  varying vec2 vFoto;
  varying float vParte;
  varying float vForca;
  varying float vFechado;
  varying float vBrilho;
  varying float vParteDoNotebook;
  varying float vTom;

  const float PI = 3.14159265;
  const float DISTANCIA_DA_CAMERA = 1900.0;

  bool ehForma(float forma, float numero) {
    return abs(forma - numero) < 0.5;
  }

  // Dobra a grade quadrada num círculo, sem cruzar os pontos. Vai de -1 a 1
  vec2 lugarNoCirculo() {
    vec2 lugar = aGrade * 2.0 - 1.0;
    return lugar * sqrt(1.0 - lugar.yx * lugar.yx * 0.5);
  }

  // Coloca o ponto no notebook, abre a tampa e gira tudo em volta do meio
  vec3 lugarNoNotebook() {
    vec3 lugar = aNotebook.xyz;

    // Na tampa, o y é a distância até a dobradiça e o z é a grossura
    if (aNotebook.w < ${PARTE_COSTAS}.5) {
      lugar.y = -0.004 - sin(uTampa) * aNotebook.y + cos(uTampa) * aNotebook.z;
      lugar.z = cos(uTampa) * aNotebook.y + sin(uTampa) * aNotebook.z;
    }
    lugar -= vec3(0.0, -0.25, 0.22);

    float x = lugar.x * cos(uGiro.x) + lugar.z * sin(uGiro.x);
    float z = lugar.z * cos(uGiro.x) - lugar.x * sin(uGiro.x);
    float y = lugar.y * cos(uGiro.y) + z * sin(uGiro.y);
    z = z * cos(uGiro.y) - lugar.y * sin(uGiro.y);
    return vec3(uNotebook.xy, 0.0) + vec3(x, y, z) * uNotebook.z;
  }

  // Esconde as partes do notebook que estão viradas pro outro lado ou tampadas
  float forcaNoNotebook() {
    float virada = smoothstep(0.0, 0.35, sin(uTampa - uGiro.y));
    if (aNotebook.w < ${PARTE_TELA}.5) {
      return virada;
    }
    if (ehForma(aNotebook.w, ${PARTE_COSTAS}.0)) {
      return 1.0 - virada;
    }
    if (ehForma(aNotebook.w, ${PARTE_TECLADO}.0)) {
      return smoothstep(0.45, 1.0, uTampa);
    }
    return 1.0;
  }

  // Os cantos das telas são arredondados: ali não tem ponto
  float forcaNaTela(vec4 tela) {
    vec2 canto = abs(aGrade - 0.5) * tela.zw - (tela.zw * 0.5 - 20.0);
    return 1.0 - step(20.0, length(max(canto, 0.0)));
  }

  // 0 em cima de um texto, 1 longe dele
  float longeDosTextos(vec2 lugar) {
    float longe = 1.0;
    for (int i = 0; i < ${MAXIMO_DE_TEXTOS}; i++) {
      vec2 meio = (uTextos[i].xy + uTextos[i].zw) * 0.5;
      vec2 metade = (uTextos[i].zw - uTextos[i].xy) * 0.5;
      float distancia = length(max(abs(lugar - meio) - metade, 0.0));
      longe = min(longe, mix(1.0, smoothstep(8.0, 80.0, distancia), uForcaDosTextos[i]));
    }
    return longe;
  }

  // Junta o que cada forma precisa: lugar (x, y, z) e tamanho do ponto
  vec4 lugarNaForma(float forma, vec4 tela) {
    if (ehForma(forma, ${FORMA_FOTO}.0)) {
      return vec4(uFotoNaJanela.xy + lugarNoCirculo() * uFotoNaJanela.z * 0.5, 0.0, uFotoNaJanela.z / uGrade.y * 1.3);
    }
    if (ehForma(forma, ${FORMA_NOTEBOOK}.0)) {
      // Na tela do notebook vai só metade dos pontos, então eles são um pouco maiores
      float tamanho = 0.94 / uGrade.x * 1.42;
      if (aNotebook.w > 0.5) {
        tamanho = 1.12 / uGrade.x;
      }
      // Nas teclas os pontos se encostam
      if (ehForma(aNotebook.w, ${PARTE_TECLADO}.0)) {
        tamanho = 1.5 / uGrade.x;
      }
      return vec4(lugarNoNotebook(), tamanho * uNotebook.z);
    }
    return vec4(tela.xy + (aGrade - 0.5) * tela.zw, 0.0, max(tela.z / uGrade.x, tela.w / uGrade.y) * 0.92);
  }

  float forcaNaForma(float forma, vec4 tela) {
    if (ehForma(forma, ${FORMA_FOTO}.0)) {
      return 1.0;
    }
    if (ehForma(forma, ${FORMA_NOTEBOOK}.0)) {
      return forcaNoNotebook();
    }
    if (ehForma(forma, ${FORMA_TELA}.0)) {
      return forcaNaTela(tela);
    }
    return 0.0;
  }

  void main() {
    // A tela do notebook voa inteira pro lugar do projeto. O resto dos pontos voa solto
    float inteira = 0.0;
    if (ehForma(uFormaDe, ${FORMA_NOTEBOOK}.0) && aNotebook.w < 0.5) {
      inteira = 1.0;
    }

    // Cada ponto sai numa hora: a onda atravessa a tela, com um pouco de sorteio
    float ordem = mix(aGrade.x * 0.6 + aGrade.y * 0.4, aSorte, 0.3);
    ordem = mix(ordem, 0.4, inteira);
    float parte = clamp(uVoo * 1.7 - ordem * 0.7, 0.0, 1.0);
    parte = parte * parte * (3.0 - 2.0 * parte);

    vec4 saida = lugarNaForma(uFormaDe, uTelaDe);
    vec4 chegada = lugarNaForma(uFormaPara, uTelaPara);
    if (ehForma(uFormaPara, ${FORMA_LONGE}.0)) {
      chegada = saida + vec4((aSorte - 0.5) * 500.0, -uJanela.y * (0.3 + aSorte * 0.7), 300.0, 0.0);
    }

    vec4 juntos = mix(saida, chegada, parte);
    vec3 lugar = juntos.xyz;
    float altura = sin(parte * PI);
    float solto = altura * (1.0 - inteira);

    // No meio do voo a folha de pontos ondula, e alguns chegam bem perto da câmera
    float onda = sin(aGrade.x * 7.0 + uTempo * 0.7 + parte * 3.0) + cos(aGrade.y * 5.0 - uTempo * 0.5);
    float sorteLateral = fract(aSorte * 57.31) - 0.5;
    float muitoPerto = pow(aSorte, 12.0);
    lugar.z += solto * (onda * 130.0 + (aSorte - 0.5) * 160.0 + muitoPerto * 900.0);
    lugar.x += solto * (sin(aGrade.y * 6.0 + uTempo * 0.6) * 60.0 + sorteLateral * 90.0);
    lugar.y += solto * (cos(aGrade.x * 6.0 + uTempo * 0.5) * 70.0 + (fract(aSorte * 91.7) - 0.5) * 90.0);

    // Quanto mais perto da câmera, maior e mais longe do centro
    float zoom = DISTANCIA_DA_CAMERA / (DISTANCIA_DA_CAMERA - lugar.z);
    vec2 naJanela = uJanela * 0.5 + (lugar.xy - uJanela * 0.5) * zoom;

    vForca = mix(forcaNaForma(uFormaDe, uTelaDe), forcaNaForma(uFormaPara, uTelaPara), parte);
    vForca *= mix(1.0, 0.35, muitoPerto * solto);
    vForca *= longeDosTextos(naJanela);
    // No celular o texto ocupa a largura toda, então os pontos somem no meio do voo
    vForca *= 1.0 - uSomeNoMeio * smoothstep(0.15, 0.5, parte) * (1.0 - smoothstep(0.55, 0.85, parte));

    // Perto da foto ou de uma tela os pontos crescem e encostam um no outro, até virar imagem
    vFechado = 0.0;
    if (ehForma(uFormaPara, ${FORMA_TELA}.0)) {
      vFechado = smoothstep(0.93, 1.0, uVoo);
    }
    if (ehForma(uFormaDe, ${FORMA_NOTEBOOK}.0) == false) {
      vFechado = max(vFechado, 1.0 - smoothstep(0.0, 0.05, uVoo));
    }

    vGrade = aGrade;
    vFoto = lugarNoCirculo() * 0.5 + 0.5;
    vParte = parte;
    vBrilho = solto;
    vParteDoNotebook = aNotebook.w;
    vTom = aTom;
    gl_Position = vec4(naJanela.x / uJanela.x * 2.0 - 1.0, 1.0 - naJanela.y / uJanela.y * 2.0, -lugar.z / 3000.0, 1.0);
    gl_PointSize = max(juntos.w * mix(1.0, 1.42, vFechado) * zoom * uNitidez, 1.0);
  }
`;

// Roda pra cada pixel de cada ponto e decide a cor dele
const PROGRAMA_DAS_CORES = `
  precision mediump float;

  uniform sampler2D uFoto;
  uniform sampler2D uImagemDe;
  uniform sampler2D uImagemPara;
  uniform float uFormaDe;
  uniform float uFormaPara;
  uniform float uLigado;     // 0 = tela do notebook apagada, 1 = acesa
  uniform float uForca;

  varying vec2 vGrade;
  varying vec2 vFoto;
  varying float vParte;
  varying float vForca;
  varying float vFechado;
  varying float vBrilho;
  varying float vParteDoNotebook;
  varying float vTom;

  // As mesmas cores calmas que o style.css dá pra foto
  vec3 corDaFoto() {
    vec3 foto = texture2D(uFoto, vFoto).rgb;
    float cinza = dot(foto, vec3(0.3, 0.59, 0.11));
    return mix(foto, vec3(cinza), 0.35);
  }

  vec3 corDoNotebook(vec3 corDaTela) {
    if (vParteDoNotebook < 0.5) {
      return mix(vec3(0.05, 0.053, 0.055), corDaTela * 1.45, uLigado);
    }
    if (vTom > 1.0) {
      return vec3(0.83, 0.847, 0.541);
    }
    // A tela acesa ilumina um pouco o resto
    return vec3(0.925, 0.922, 0.902) * vTom * (0.8 + uLigado * 0.2);
  }

  vec3 corDaForma(float forma, vec3 corDaTela) {
    if (forma < 0.5) {
      return corDaFoto();
    }
    if (forma < 1.5) {
      return corDoNotebook(corDaTela);
    }
    return corDaTela;
  }

  void main() {
    // Ponto redondo, que vira quadrado quando a imagem se fecha
    vec2 lugar = abs(gl_PointCoord - 0.5) * 2.0;
    float distancia = mix(length(lugar), max(lugar.x, lugar.y), vFechado);

    vec3 corSaida = corDaForma(uFormaDe, texture2D(uImagemDe, vGrade).rgb);
    vec3 corChegada = corSaida;
    if (uFormaPara < 2.5) {
      corChegada = corDaForma(uFormaPara, texture2D(uImagemPara, vGrade).rgb);
    }
    vec3 cor = mix(corSaida, corChegada, smoothstep(0.35, 0.85, vParte));
    // No meio do voo os pontos acendem, senão as telas escuras somem no fundo
    cor = cor * (1.0 + vBrilho * 0.8) + vec3(0.05) * vBrilho;

    float forca = vForca * uForca * (1.0 - smoothstep(0.72, 1.0, distancia) * (1.0 - vFechado));
    if (forca < 0.03) {
      discard;
    }

    gl_FragColor = vec4(cor * forca, forca);
  }
`;

// ======== DADOS DA NUVEM ========

const nuvem = {
  canvas: null,
  gl: null,
  programa: null,
  lugares: {},
  grade: null,
  totalDePontos: 0,
  largura: 0,
  altura: 0,
  nitidez: 1,
  telas: [],
  textos: [],
  retrato: null,
  palco: null,
  moldura: null,
  // Onde a nuvem está no caminho e pra onde ela vai
  parada: 0,
  alvo: 0,
  forca: 0,
  // Quanto do palco já passou, de 0 a 1. É o que abre o notebook
  abertura: 0,
  mouseX: 0,
  mouseY: 0,
  giroX: 0,
  giroY: 0,
  tampa: 0,
  ligado: 0,
  ultimaTentativaDoVideo: 0,
  ultimaRolagem: 0,
  ultimoQuadro: 0,
  desenhando: false
};

// Deixa um número entre o mínimo e o máximo
function limitar(numero, minimo, maximo) {
  return Math.max(minimo, Math.min(numero, maximo));
}

// Acha o valor entre dois números. Ex.: misturar(0, 10, 0.5) -> 5
function misturar(inicio, fim, parte) {
  return inicio + (fim - inicio) * parte;
}

// Vai de 0 a 1 começando e terminando devagar, no trecho entre "inicio" e "fim"
function andarDevagar(parte, inicio, fim) {
  const andou = limitar((parte - inicio) / (fim - inicio), 0, 1);
  return andou * andou * (3 - 2 * andou);
}

// ======== PREPARO DO WEBGL ========

// Compila um dos dois programas da placa de vídeo
function compilarPrograma(gl, tipo, texto) {
  const parte = gl.createShader(tipo);
  gl.shaderSource(parte, texto);
  gl.compileShader(parte);
  if (gl.getShaderParameter(parte, gl.COMPILE_STATUS) === false) {
    throw new Error(gl.getShaderInfoLog(parte));
  }
  return parte;
}

// Junta os dois programas e guarda o endereço de cada variável deles
function criarPrograma(gl) {
  const programa = gl.createProgram();
  gl.attachShader(programa, compilarPrograma(gl, gl.VERTEX_SHADER, PROGRAMA_DOS_PONTOS));
  gl.attachShader(programa, compilarPrograma(gl, gl.FRAGMENT_SHADER, PROGRAMA_DAS_CORES));
  gl.linkProgram(programa);
  if (gl.getProgramParameter(programa, gl.LINK_STATUS) === false) {
    throw new Error(gl.getProgramInfoLog(programa));
  }
  gl.useProgram(programa);

  const nomes = [
    "uJanela", "uNitidez", "uTempo", "uVoo", "uFormaDe", "uFormaPara", "uFotoNaJanela", "uNotebook", "uGiro", "uTampa",
    "uTelaDe", "uTelaPara", "uGrade", "uSomeNoMeio", "uTextos", "uForcaDosTextos",
    "uFoto", "uImagemDe", "uImagemPara", "uLigado", "uForca"
  ];
  nomes.forEach(function (nome) {
    nuvem.lugares[nome] = gl.getUniformLocation(programa, nome);
  });

  return programa;
}

// Cria uma imagem na placa de vídeo. "fonte" pode ser uma foto ou um canvas
function criarImagem(gl, fonte) {
  const imagem = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, imagem);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fonte);
  return imagem;
}

// Manda uma lista de números pra placa de vídeo. "quantos" é quantos números cada ponto usa
function enviarLista(gl, nome, lista, quantos) {
  const lugar = gl.getAttribLocation(nuvem.programa, nome);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, lista, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(lugar);
  gl.vertexAttribPointer(lugar, quantos, gl.FLOAT, false, 0, 0);
}

// ======== TELAS DOS PROJETOS ========

// Carrega uma imagem e espera ela ficar pronta
function carregarImagem(endereco) {
  return new Promise(function (resolver, rejeitar) {
    const imagem = new Image();
    imagem.addEventListener("load", function () {
      resolver(imagem);
    });
    imagem.addEventListener("error", function () {
      rejeitar(new Error("Não carregou: " + endereco));
    });
    imagem.src = endereco;
  });
}

// Guarda a tela de cada projeto e um canvas pequeno, com um pixel pra cada ponto.
// O simulador também é uma tela, só que sem vídeo
function criarTelas() {
  document.querySelectorAll(".destaque-midia, .simulador").forEach(function (midia) {
    const canvas = document.createElement("canvas");
    canvas.width = nuvem.grade.colunas;
    canvas.height = nuvem.grade.linhas;

    const tela = {
      midia: midia,
      video: midia.querySelector("video"),
      pincel: canvas.getContext("2d"),
      canvas: canvas,
      imagem: criarImagem(nuvem.gl, canvas),
      ultimoTempo: -1
    };
    nuvem.telas.push(tela);

    if (tela.video === null) {
      return;
    }
    // Enquanto o vídeo não toca, as cores vêm da capa dele
    carregarImagem(tela.video.poster).then(function (capa) {
      if (tela.ultimoTempo === -1) {
        pintarTela(tela, capa);
      }
    }).catch(function (error) {
      console.log(error);
    });
  });
}

// Manda o canvas pequeno pra placa de vídeo
function enviarCoresDaTela(tela) {
  const gl = nuvem.gl;
  gl.bindTexture(gl.TEXTURE_2D, tela.imagem);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, tela.canvas);
}

// Encolhe uma imagem ou o quadro do vídeo pro canvas pequeno
function pintarTela(tela, fonte) {
  tela.pincel.drawImage(fonte, 0, 0, tela.canvas.width, tela.canvas.height);
  enviarCoresDaTela(tela);
}

// Copia o quadro atual do vídeo, mas só se ele mudou desde a última vez
function atualizarCoresDaTela(tela) {
  if (tela.video === null) {
    desenharSimuladorNoCanvas(tela);
    enviarCoresDaTela(tela);
    return;
  }

  const temQuadro = tela.video.readyState >= 2 && tela.video.currentTime > 0;
  if (temQuadro === false || tela.video.currentTime === tela.ultimoTempo) {
    return;
  }
  tela.ultimoTempo = tela.video.currentTime;
  pintarTela(tela, tela.video);
}

// ======== SIMULADOR EM PONTOS ========

// Copia o simulador pro canvas pequeno do jeito que ele está agora, com os estados acesos
function desenharSimuladorNoCanvas(tela) {
  const pincel = tela.pincel;
  const area = tela.midia.getBoundingClientRect();

  // Daqui pra frente as medidas são as mesmas da página, contando do canto do simulador
  pincel.setTransform(tela.canvas.width / area.width, 0, 0, tela.canvas.height / area.height, 0, 0);
  pincel.fillStyle = "#141516";
  pincel.fillRect(0, 0, area.width, area.height);
  pincel.textAlign = "center";
  pincel.textBaseline = "alphabetic";

  desenharAutomato(pincel, tela.midia.querySelector(".sim-desenho"), area);
  tela.midia.querySelectorAll(".sim-fita span, .sim-passo, .sim-resultado, .sim-formulario label, .sim-formulario input, .sim-formulario button")
    .forEach(function (elemento) {
      desenharElemento(pincel, elemento, area);
    });

  pincel.setTransform(1, 0, 0, 1, 0, 0);
}

// Desenha as setas, os estados e as letras do autômato
function desenharAutomato(pincel, desenho, area) {
  const lugar = desenho.getBoundingClientRect();
  const escala = lugar.width / desenho.viewBox.baseVal.width;

  pincel.save();
  pincel.translate(lugar.left - area.left, lugar.top - area.top);
  pincel.scale(escala, escala);

  desenho.querySelectorAll("path, circle, text").forEach(function (parte) {
    const estilo = getComputedStyle(parte);
    // Um pouco mais grosso que na página, senão a linha some entre um ponto e outro
    pincel.lineWidth = 3;
    pincel.strokeStyle = estilo.stroke;
    pincel.fillStyle = estilo.fill;

    if (parte.tagName === "path") {
      pincel.stroke(new Path2D(parte.getAttribute("d")));
    }
    if (parte.tagName === "circle") {
      const circulo = new Path2D();
      circulo.arc(parte.cx.baseVal.value, parte.cy.baseVal.value, parte.r.baseVal.value, 0, Math.PI * 2);
      pincel.fill(circulo);
      pincel.stroke(circulo);
    }
    if (parte.tagName === "text") {
      pincel.font = estilo.fontSize + " " + estilo.fontFamily;
      pincel.fillText(parte.textContent, Number(parte.getAttribute("x")), Number(parte.getAttribute("y")));
    }
  });

  pincel.restore();
}

// Desenha um botão, um campo ou um texto do simulador: o fundo, a borda e o que está escrito
function desenharElemento(pincel, elemento, area) {
  const lugar = elemento.getBoundingClientRect();
  const estilo = getComputedStyle(elemento);
  const x = lugar.left - area.left;
  const y = lugar.top - area.top;

  pincel.fillStyle = estilo.backgroundColor;
  pincel.fillRect(x, y, lugar.width, lugar.height);

  if (elemento.matches("input, button")) {
    pincel.lineWidth = 2;
    pincel.strokeStyle = estilo.borderTopColor;
    pincel.strokeRect(x, y, lugar.width, lugar.height);
  }

  let texto = elemento.textContent;
  if (elemento.tagName === "INPUT") {
    texto = elemento.value;
  }
  pincel.font = estilo.fontSize + " " + estilo.fontFamily;
  pincel.fillStyle = estilo.color;
  pincel.fillText(texto, x + lugar.width / 2, y + lugar.height / 2 + 5, lugar.width);
}

// Diz onde a tela do projeto está na janela: centro, largura e altura
function medirTela(tela) {
  const area = tela.midia.getBoundingClientRect();
  return [area.left + area.width / 2, area.top + area.height / 2, area.width, area.height];
}

// ======== NOTEBOOK ========

// Enche um retângulo com pontos em fileiras. O retângulo começa em (x, y)
function encherRetangulo(quantos, x, y, largura, altura) {
  const lugares = [];
  const colunas = Math.max(1, Math.round(Math.sqrt(quantos * largura / altura)));
  const linhas = Math.max(1, Math.round(quantos / colunas));

  for (let linha = 0; linha < linhas; linha++) {
    for (let coluna = 0; coluna < colunas; coluna++) {
      lugares.push({
        x: x + (coluna + 0.5) / colunas * largura,
        y: y + (linha + 0.5) / linhas * altura
      });
    }
  }
  return lugares;
}

// Coloca pontos só no contorno de um retângulo com cantos arredondados
function contornarRetangulo(quantos, x, y, largura, altura, raio) {
  const lugares = [];
  const retoX = largura - raio * 2;
  const retoY = altura - raio * 2;
  const curva = Math.PI * raio / 2;
  const volta = (retoX + retoY + curva * 2) * 2;

  // Cada lado: onde começa, pra que lado anda, o tamanho e o centro da curva no fim dele
  const lados = [
    { x: x + raio, y: y, andaX: 1, andaY: 0, tamanho: retoX, curvaX: x + largura - raio, curvaY: y + raio, angulo: -Math.PI / 2 },
    { x: x + largura, y: y + raio, andaX: 0, andaY: 1, tamanho: retoY, curvaX: x + largura - raio, curvaY: y + altura - raio, angulo: 0 },
    { x: x + largura - raio, y: y + altura, andaX: -1, andaY: 0, tamanho: retoX, curvaX: x + raio, curvaY: y + altura - raio, angulo: Math.PI / 2 },
    { x: x, y: y + altura - raio, andaX: 0, andaY: -1, tamanho: retoY, curvaX: x + raio, curvaY: y + raio, angulo: Math.PI }
  ];

  for (let i = 0; i < quantos; i++) {
    let andado = i / quantos * volta;
    let numero = 0;
    while (andado > lados[numero].tamanho + curva && numero < 3) {
      andado -= lados[numero].tamanho + curva;
      numero++;
    }

    const lado = lados[numero];
    if (andado <= lado.tamanho) {
      lugares.push({ x: lado.x + lado.andaX * andado, y: lado.y + lado.andaY * andado });
    } else {
      const angulo = lado.angulo + (andado - lado.tamanho) / raio;
      lugares.push({ x: lado.curvaX + Math.cos(angulo) * raio, y: lado.curvaY + Math.sin(angulo) * raio });
    }
  }
  return lugares;
}

// Cria os pontos da tampa: a borda em volta da tela e as costas dela.
// Aqui o y é a distância até a dobradiça e o z é a grossura
function criarTampa(quantos) {
  const pontos = [];

  // Três contornos, um na frente, um no meio e um atrás, dão a grossura da tampa
  [0, -0.009, -0.018].forEach(function (z) {
    contornarRetangulo(quantos * 0.045, -0.5, 0, 1, NOTEBOOK.alturaDaTampa, 0.025).forEach(function (lugar) {
      pontos.push({ x: lugar.x, y: lugar.y, z: z, parte: PARTE_BORDA_DA_TAMPA, tom: 0.85 });
    });
  });

  // As costas são lisas, com o Chiquinho no meio que nem um adesivo
  encherRetangulo(quantos * 0.55, -0.49, 0.01, 0.98, NOTEBOOK.alturaDaTampa - 0.02).forEach(function (lugar) {
    if (pegarClaridadeDoAdesivo(lugar.x, lugar.y) === 0) {
      pontos.push({ x: lugar.x, y: lugar.y, z: -0.018, parte: PARTE_COSTAS, tom: 0.36 });
    }
  });

  encherRetangulo(quantos * 0.42, -ADESIVO.largura / 2, ADESIVO.comeco, ADESIVO.largura, ADESIVO.altura).forEach(function (lugar) {
    let claridade = pegarClaridadeDoAdesivo(lugar.x, lugar.y);
    if (claridade === 0) {
      return;
    }
    // Um pouco mais claro que o retrato, pra aparecer bem. Acima de 1 seria a cor de acento
    claridade = Math.min(claridade * 1.2, 1);
    // A parte clara dos olhos fica na cor de acento, igual no resto do site
    if (claridade > 0.45 && ficaNoOlhoDoAdesivo(lugar.x, lugar.y) === true) {
      claridade = 2;
    }
    pontos.push({ x: lugar.x, y: lugar.y, z: -0.021, parte: PARTE_COSTAS, tom: claridade });
  });
  return pontos;
}

// Diz a claridade do Chiquinho num lugar das costas da tampa. Fora dele é 0.
// A cabeça aponta pra dobradiça, assim ele fica em pé com o notebook fechado
function pegarClaridadeDoAdesivo(x, y) {
  const coluna = Math.floor((x / ADESIVO.largura + 0.5) * RETRATO_CHIQUINHO.colunas);
  const linha = Math.floor((y - ADESIVO.comeco) / ADESIVO.altura * RETRATO_CHIQUINHO.linhas);

  if (coluna < 0 || coluna >= RETRATO_CHIQUINHO.colunas || linha < 0 || linha >= RETRATO_CHIQUINHO.linhas) {
    return 0;
  }
  return Number(RETRATO_CHIQUINHO.numeros[linha * RETRATO_CHIQUINHO.colunas + coluna]) / 9;
}

// Diz se um lugar das costas da tampa cai dentro de um dos olhos do Chiquinho
function ficaNoOlhoDoAdesivo(x, y) {
  const parteX = x / ADESIVO.largura + 0.5;
  const parteY = (y - ADESIVO.comeco) / ADESIVO.altura;

  return RETRATO_CHIQUINHO.olhos.some(function (olho) {
    const distanciaX = (parteX - olho.x) / olho.raioX;
    const distanciaY = (parteY - olho.y) / olho.raioY;
    return Math.hypot(distanciaX, distanciaY) < 1;
  });
}

// Cria as teclas: cinco fileiras de quatorze e a barra de espaço embaixo
function criarTeclado(quantos) {
  const pontos = [];
  const passoX = 0.86 / 14;
  const passoZ = 0.058;
  const teclas = [];

  for (let fileira = 0; fileira < 5; fileira++) {
    for (let coluna = 0; coluna < 14; coluna++) {
      teclas.push({ x: -0.43 + coluna * passoX, z: 0.07 + fileira * passoZ, largura: passoX * 0.8, tom: 0.62 });
    }
  }
  teclas.push({ x: -0.43 + 4 * passoX, z: 0.07 + 5 * passoZ, largura: passoX * 5.8, tom: 0.62 });
  // A tecla Enter ganha a cor de acento do site
  teclas[41].tom = 2;

  teclas.forEach(function (tecla) {
    const pontosDaTecla = quantos * tecla.largura / (passoX * 0.8 * 70 + passoX * 5.8);
    encherRetangulo(pontosDaTecla, tecla.x, tecla.z, tecla.largura, passoZ * 0.76).forEach(function (lugar) {
      pontos.push({ x: lugar.x, y: -0.003, z: lugar.y, parte: PARTE_TECLADO, tom: tecla.tom });
    });
  });

  contornarRetangulo(quantos * 0.04, -0.15, 0.45, 0.3, 0.17, 0.012).forEach(function (lugar) {
    pontos.push({ x: lugar.x, y: -0.002, z: lugar.y, parte: PARTE_TECLADO, tom: 0.6 });
  });
  return pontos;
}

// Cria a base: o fundo escuro embaixo das teclas e a borda em volta
function criarBase(quantos) {
  const pontos = [];

  encherRetangulo(quantos * 0.6, -0.49, 0.01, 0.98, NOTEBOOK.profundidade - 0.02).forEach(function (lugar) {
    pontos.push({ x: lugar.x, y: 0, z: lugar.y, parte: PARTE_BASE, tom: 0.17 });
  });

  // Quatro contornos, um embaixo do outro, dão a grossura da base
  for (let camada = 0; camada < 4; camada++) {
    const tom = 0.9 - camada * 0.2;
    contornarRetangulo(quantos * 0.1, -0.5, 0, 1, NOTEBOOK.profundidade, 0.025).forEach(function (lugar) {
      pontos.push({ x: lugar.x, y: NOTEBOOK.espessura * camada / 3, z: lugar.y, parte: PARTE_BASE, tom: tom });
    });
  }
  return pontos;
}

// Junta todas as partes do corpo do notebook, menos a tela
function criarCorpoDoNotebook(quantos) {
  const tampa = criarTampa(quantos * 0.52);
  const teclado = criarTeclado(quantos * 0.26);
  const base = criarBase(quantos * 0.22);
  return tampa.concat(teclado, base);
}

// ======== CRIAÇÃO DOS PONTOS ========

// Cria todos os pontos. Cada um tem uma casa na tela do projeto e outra no notebook.
// Os pontos se alternam que nem num tabuleiro de xadrez: um vai pra tela do notebook e o outro pro corpo.
// Assim a tela dele já é a imagem do projeto, só com metade dos pontos
function criarPontosDaNuvem() {
  const colunas = nuvem.grade.colunas;
  const linhas = nuvem.grade.linhas;
  const total = colunas * linhas;
  const corpo = criarCorpoDoNotebook(total / 2);

  const grade = new Float32Array(total * 2);
  const casas = new Float32Array(total * 4);
  const tons = new Float32Array(total);
  const sortes = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    const coluna = i % colunas;
    const linha = Math.floor(i / colunas);
    const x = (coluna + 0.5) / colunas;
    const y = (linha + 0.5) / linhas;

    // Começa contando que o ponto é da tela
    let casa = {
      x: (x - 0.5) * NOTEBOOK.larguraDaTela,
      y: NOTEBOOK.inicioDaTela + (1 - y) * NOTEBOOK.alturaDaTela,
      z: 0.001,
      parte: PARTE_TELA,
      tom: 0
    };
    if ((coluna + linha) % 2 === 1) {
      // Anda pela lista do corpo na mesma ordem dos pontos, repetindo ou pulando alguns pra dar a conta
      casa = corpo[Math.floor(i / total * corpo.length)];
    }

    grade[i * 2] = x;
    grade[i * 2 + 1] = y;
    casas[i * 4] = casa.x;
    casas[i * 4 + 1] = casa.y;
    casas[i * 4 + 2] = casa.z;
    casas[i * 4 + 3] = casa.parte;
    tons[i] = casa.tom;
    sortes[i] = Math.random();
  }

  nuvem.totalDePontos = total;
  enviarLista(nuvem.gl, "aGrade", grade, 2);
  enviarLista(nuvem.gl, "aNotebook", casas, 4);
  enviarLista(nuvem.gl, "aTom", tons, 1);
  enviarLista(nuvem.gl, "aSorte", sortes, 1);
}

// ======== CAMINHO DA ROLAGEM ========

// Monta a lista de paradas: em tal rolagem, a nuvem está em tal lugar.
// Quando duas paradas seguidas têm o mesmo número, a nuvem espera ali
function montarCaminho() {
  const rolagem = window.scrollY;
  const palco = nuvem.palco.getBoundingClientRect();
  const topoDoPalco = palco.top + rolagem;
  const fimDoPalco = palco.bottom + rolagem;
  const altura = nuvem.altura;

  // A foto só vira pontos depois que deu pra ver o começo da página inteiro.
  // No celular ele é mais alto que a janela, então demora um pouco mais
  const comecou = Math.max(0, topoDoPalco - altura);

  const caminho = [
    { rolagem: comecou, parada: PARADA_FOTO },
    { rolagem: topoDoPalco - altura * 0.2, parada: PARADA_NOTEBOOK },
    { rolagem: fimDoPalco - altura * 0.9, parada: PARADA_NOTEBOOK }
  ];

  // Cada tela fica pronta um pouco antes e um pouco depois do meio da janela
  nuvem.telas.forEach(function (tela, numero) {
    const area = tela.midia.getBoundingClientRect();
    const meio = area.top + rolagem + area.height / 2 - altura / 2;
    caminho.push({ rolagem: meio - altura * 0.24, parada: PRIMEIRA_TELA + numero });
    caminho.push({ rolagem: meio + altura * 0.24, parada: PRIMEIRA_TELA + numero });
  });

  const ultima = caminho[caminho.length - 1];
  caminho.push({ rolagem: ultima.rolagem + altura * 0.5, parada: ultima.parada + 1 });
  return caminho;
}

// Acha em que parte do caminho a rolagem está. Ex.: 2.5 é o meio do voo entre dois projetos
function calcularParada(caminho) {
  const rolagem = window.scrollY;

  if (rolagem <= caminho[0].rolagem) {
    return PARADA_FOTO;
  }
  for (let i = 1; i < caminho.length; i++) {
    if (rolagem < caminho[i].rolagem) {
      const anterior = caminho[i - 1];
      const distancia = caminho[i].rolagem - anterior.rolagem;
      const parte = limitar((rolagem - anterior.rolagem) / distancia, 0, 1);
      return misturar(anterior.parada, caminho[i].parada, parte);
    }
  }
  return caminho[caminho.length - 1].parada;
}

// Anda um pouco em direção ao alvo. Se a pessoa parou de rolar no meio de um voo, termina o voo
function moverNuvem(agora, segundos) {
  nuvem.alvo = calcularParada(montarCaminho());
  if (agora - nuvem.ultimaRolagem > TEMPO_PARADO) {
    nuvem.alvo = Math.round(nuvem.alvo);
  }

  const distancia = nuvem.alvo - nuvem.parada;
  nuvem.parada += distancia * (1 - Math.exp(-segundos * 7));
  if (Math.abs(distancia) < 0.004) {
    nuvem.parada = nuvem.alvo;
  }
}

// ======== MOVIMENTO DO NOTEBOOK ========

// Diz o centro e a largura da foto do topo
function medirFoto() {
  const foto = nuvem.retrato.getBoundingClientRect();
  return [foto.left + foto.width / 2, foto.top + foto.height / 2, foto.width];
}

// Diz o centro e a largura do notebook, que fica no meio do palco.
// Fechado ele é mais baixo, então começa um pouco pra cima e desce enquanto a tampa sobe
function medirNotebook() {
  const palco = nuvem.palco.getBoundingClientRect();
  const largura = Math.min(palco.width * 0.8, nuvem.altura * 0.95);
  const falta = 1 - andarDevagar(nuvem.abertura, 0.06, 0.66);
  return [palco.left + palco.width / 2, nuvem.altura * 0.52 - largura * 0.22 * falta, largura];
}

// Abre e gira o notebook conforme a rolagem. No fim ele fica de frente, com a tela virada pra quem olha
function moverNotebook(agora, segundos) {
  const palco = nuvem.palco.getBoundingClientRect();
  const comeco = nuvem.altura * 0.5;
  const fim = nuvem.altura * 0.95 - palco.height;
  const passou = limitar((comeco - palco.top) / (comeco - fim), 0, 1);

  const passo = 1 - Math.exp(-segundos * 7);
  nuvem.abertura += (passou - nuvem.abertura) * passo;

  // O mouse mexe um pouco o notebook, menos quando ele já está indo embora
  const forcaDoMouse = 1 - limitar((nuvem.parada - PARADA_NOTEBOOK) * 4, 0, 1);
  const balanco = Math.sin(agora / 1900) * 0.03;
  const girando = andarDevagar(nuvem.abertura, 0, 0.72);
  const inclinacao = misturar(0.95, 0.2, girando);

  const alvoX = misturar(-0.5, 0, girando) + (nuvem.mouseX * 0.14 + balanco) * forcaDoMouse;
  const alvoY = inclinacao + nuvem.mouseY * 0.06 * forcaDoMouse;
  nuvem.giroX += (alvoX - nuvem.giroX) * passo;
  nuvem.giroY += (alvoY - nuvem.giroY) * passo;

  // Aberta, a tampa passa um pouco dos 90 graus pra compensar a inclinação da câmera
  nuvem.tampa = misturar(0.07, Math.PI / 2 + inclinacao, andarDevagar(nuvem.abertura, 0.06, 0.66));
  nuvem.ligado = andarDevagar(nuvem.abertura, 0.3, 0.55);
}

// Toca o vídeo do primeiro projeto enquanto ele aparece na tela do notebook
function tocarVideoDoNotebook(agora) {
  const video = nuvem.telas[0].video;
  const aparecendo = nuvem.ligado > 0 && nuvem.parada > 0.5 && nuvem.parada < PRIMEIRA_TELA;

  if (aparecendo === false || video.paused === false || video.dataset.pausadoPelaPessoa === "sim") {
    return;
  }
  // Se o navegador não deixou tocar, espera um pouco antes de tentar de novo
  if (agora - nuvem.ultimaTentativaDoVideo > 1500) {
    nuvem.ultimaTentativaDoVideo = agora;
    tocarVideo(video);
  }
}

// Pausa o vídeo quando a pessoa volta pro começo da página
function pausarVideoDoNotebook() {
  const video = nuvem.telas[0].video;
  if (nuvem.parada === PARADA_FOTO && video.paused === false) {
    video.pause();
  }
}

// ======== DESVIO DOS TEXTOS ========

// Guarda os textos que a nuvem não pode cobrir. Os do topo somem quando a foto vira o notebook
function escolherTextos() {
  document.querySelectorAll(
    ".menu, .hero-texto, .faixa-grupo, #projetos > .secao-titulo, .projetos-intro, .destaque-info"
  ).forEach(function (elemento) {
    const trecho = document.createRange();
    trecho.selectNodeContents(elemento);
    const some = elemento.closest(".moldura") !== null;
    nuvem.textos.push({ trecho: trecho, some: some });
  });
}

// O texto do topo vai sumindo enquanto a foto se desmancha: 1 com a foto no lugar, 0 com o notebook quase pronto
function forcaDoTopo() {
  return 1 - suavizar(limitar((nuvem.parada - 0.12) / 0.36, 0, 1));
}

// Mede os textos que estão na janela agora (esquerda, topo, direita e baixo) e conta pra placa de vídeo
function enviarTextos() {
  const forcas = new Float32Array(MAXIMO_DE_TEXTOS);
  const medidas = new Float32Array(MAXIMO_DE_TEXTOS * 4);
  // Os lugares que sobram ficam bem longe da janela
  medidas.fill(-9999);
  let quantos = 0;

  nuvem.textos.forEach(function (texto) {
    const area = texto.trecho.getBoundingClientRect();
    const naJanela = area.bottom > -60 && area.top < nuvem.altura + 60;
    if (naJanela === true && quantos < MAXIMO_DE_TEXTOS) {
      medidas[quantos * 4] = area.left;
      medidas[quantos * 4 + 1] = area.top;
      medidas[quantos * 4 + 2] = area.right;
      medidas[quantos * 4 + 3] = area.bottom;
      forcas[quantos] = 1;
      if (texto.some === true) {
        forcas[quantos] = forcaDoTopo();
      }
      quantos++;
    }
  });

  nuvem.gl.uniform4fv(nuvem.lugares.uTextos, medidas);
  nuvem.gl.uniform1fv(nuvem.lugares.uForcaDosTextos, forcas);
}

// ======== DESENHO ========

// Ajusta o canvas pro tamanho da janela
function ajustarTamanho() {
  nuvem.largura = nuvem.canvas.clientWidth;
  nuvem.altura = nuvem.canvas.clientHeight;
  // Acima de 2 ninguém nota a diferença, só pesa mais
  nuvem.nitidez = Math.min(window.devicePixelRatio, 2);
  nuvem.canvas.width = Math.round(nuvem.largura * nuvem.nitidez);
  nuvem.canvas.height = Math.round(nuvem.altura * nuvem.nitidez);
  nuvem.gl.viewport(0, 0, nuvem.canvas.width, nuvem.canvas.height);
}

// Liga uma imagem num dos espaços da placa de vídeo
function usarImagem(espaco, imagem, nome) {
  const gl = nuvem.gl;
  gl.activeTexture(gl.TEXTURE0 + espaco);
  gl.bindTexture(gl.TEXTURE_2D, imagem);
  gl.uniform1i(nuvem.lugares[nome], espaco);
}

// Diz o que a nuvem forma em cada parada. Ex.: 0 é a foto, 1 é o notebook e 2 é a primeira tela
function pegarForma(parada) {
  if (parada === PARADA_FOTO) {
    return FORMA_FOTO;
  }
  if (parada === PARADA_NOTEBOOK) {
    return FORMA_NOTEBOOK;
  }
  if (parada < PRIMEIRA_TELA + nuvem.telas.length) {
    return FORMA_TELA;
  }
  return FORMA_LONGE;
}

// Pega a tela de uma parada. O notebook usa a do primeiro projeto
function pegarTela(parada) {
  return nuvem.telas[limitar(parada - PRIMEIRA_TELA, 0, nuvem.telas.length - 1)];
}

// Conta pra placa de vídeo onde a nuvem está e manda desenhar
function desenharNuvem(agora) {
  const gl = nuvem.gl;
  const lugares = nuvem.lugares;

  // De onde os pontos saem e pra onde vão
  const inicio = Math.floor(nuvem.parada);
  const voo = nuvem.parada - inicio;
  const telaDe = pegarTela(inicio);
  const telaPara = pegarTela(inicio + 1);

  gl.activeTexture(gl.TEXTURE1);
  atualizarCoresDaTela(telaDe);
  if (voo > 0 && telaPara !== telaDe) {
    atualizarCoresDaTela(telaPara);
  }

  usarImagem(0, nuvem.imagemDaFoto, "uFoto");
  usarImagem(1, telaDe.imagem, "uImagemDe");
  usarImagem(2, telaPara.imagem, "uImagemPara");

  gl.uniform2f(lugares.uJanela, nuvem.largura, nuvem.altura);
  gl.uniform1f(lugares.uNitidez, nuvem.nitidez);
  gl.uniform1f(lugares.uTempo, (agora / 1000) % 1000);
  gl.uniform1f(lugares.uVoo, voo);
  gl.uniform1f(lugares.uFormaDe, pegarForma(inicio));
  gl.uniform1f(lugares.uFormaPara, pegarForma(inicio + 1));
  gl.uniform3fv(lugares.uFotoNaJanela, medirFoto());
  gl.uniform3fv(lugares.uNotebook, medirNotebook());
  gl.uniform2f(lugares.uGiro, nuvem.giroX, nuvem.giroY);
  gl.uniform1f(lugares.uTampa, nuvem.tampa);
  gl.uniform1f(lugares.uLigado, nuvem.ligado);
  gl.uniform4fv(lugares.uTelaDe, medirTela(telaDe));
  gl.uniform4fv(lugares.uTelaPara, medirTela(telaPara));
  gl.uniform2f(lugares.uGrade, nuvem.grade.colunas, nuvem.grade.linhas);
  gl.uniform1f(lugares.uSomeNoMeio, Number(telaPequena() === true && inicio >= PARADA_NOTEBOOK));
  enviarTextos();
  gl.uniform1f(lugares.uForca, nuvem.forca);

  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.drawArrays(gl.POINTS, 0, nuvem.totalDePontos);
}

// Mostra o vídeo de verdade quando a tela está formada e esconde quando ela vira pontos
function atualizarTelasProntas() {
  nuvem.telas.forEach(function (tela, numero) {
    const pronta = nuvem.parada === PRIMEIRA_TELA + numero;
    tela.midia.classList.toggle("tela-pronta", pronta);
  });
}

// Diz se a nuvem está parada em cima de algo que já existe na página (a foto ou um vídeo) ou já foi embora
function nuvemDescansando() {
  return nuvem.parada !== PARADA_NOTEBOOK && nuvem.parada === Math.round(nuvem.parada);
}

// Faz um quadro da animação. Quando a nuvem descansa, para de desenhar pra não gastar bateria
function animarNuvem(agora) {
  const segundos = Math.min((agora - nuvem.ultimoQuadro) / 1000, 0.05);
  nuvem.ultimoQuadro = agora;

  moverNuvem(agora, segundos);
  moverNotebook(agora, segundos);
  tocarVideoDoNotebook(agora);
  pausarVideoDoNotebook();
  atualizarTelasProntas();

  const descansando = nuvemDescansando();
  nuvem.retrato.classList.toggle("na-nuvem", nuvem.parada > 0);
  nuvem.moldura.style.setProperty("--forca-do-topo", forcaDoTopo());

  // Os pontos aparecem na hora, mas somem aos poucos por cima do vídeo
  if (descansando === true) {
    nuvem.forca = Math.max(0, nuvem.forca - segundos * 3);
  } else {
    nuvem.forca = 1;
  }
  desenharNuvem(agora);

  const acabou = descansando === true && nuvem.forca === 0 && nuvem.parada === nuvem.alvo;
  if (acabou === true && agora - nuvem.ultimaRolagem > TEMPO_PARADO) {
    nuvem.desenhando = false;
    return;
  }
  requestAnimationFrame(animarNuvem);
}

// Começa a desenhar, se já não estiver desenhando
function ligarNuvem() {
  if (nuvem.desenhando === true) {
    return;
  }
  nuvem.desenhando = true;
  nuvem.ultimoQuadro = performance.now();
  requestAnimationFrame(animarNuvem);
}

// ======== COMEÇO ========

// Cria o canvas que cobre a janela toda, sem atrapalhar os cliques
function criarCanvasDaNuvem() {
  const canvas = document.createElement("canvas");
  canvas.className = "nuvem";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  return canvas;
}

// Volta pro site normal, com a foto e os vídeos sempre visíveis
function desligarNuvem() {
  document.documentElement.classList.remove("com-nuvem");
  nuvem.retrato.classList.remove("na-nuvem");
  nuvem.canvas.remove();
}

function adicionarEventosDaNuvem() {
  window.addEventListener("scroll", function () {
    nuvem.ultimaRolagem = performance.now();
    ligarNuvem();
  }, { passive: true });

  window.addEventListener("resize", function () {
    ajustarTamanho();
    ligarNuvem();
  });

  if (temMouse() === true) {
    document.addEventListener("mousemove", function (evento) {
      nuvem.mouseX = (evento.clientX / nuvem.largura - 0.5) * 2;
      nuvem.mouseY = (evento.clientY / nuvem.altura - 0.5) * 2;
    });
  }

  // Acontece quando o aparelho fica sem memória de vídeo
  nuvem.canvas.addEventListener("webglcontextlost", desligarNuvem);
}

// Prepara tudo. Se algo falhar, o site continua como era sem a nuvem
async function montarNuvem() {
  const foto = document.querySelector(".hero-foto");
  nuvem.retrato = document.querySelector(".retrato");
  nuvem.palco = document.querySelector(".palco");
  nuvem.moldura = document.querySelector(".moldura");
  nuvem.canvas = criarCanvasDaNuvem();
  nuvem.gl = nuvem.canvas.getContext("webgl", { alpha: true, antialias: false });

  if (nuvem.gl === null) {
    nuvem.canvas.remove();
    return;
  }

  try {
    nuvem.grade = GRADE_DO_PC;
    if (telaPequena() === true) {
      nuvem.grade = GRADE_DO_CELULAR;
    }

    const gl = nuvem.gl;
    nuvem.programa = criarPrograma(gl);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    nuvem.imagemDaFoto = criarImagem(gl, await carregarImagem(foto.src));
    criarPontosDaNuvem();
    criarTelas();
    escolherTextos();
  } catch (error) {
    console.log(error);
    desligarNuvem();
    return;
  }

  document.documentElement.classList.add("com-nuvem");
  ajustarTamanho();
  adicionarEventosDaNuvem();

  // Quem abre a página já no meio dela vê tudo no lugar, sem voo
  nuvem.parada = Math.round(calcularParada(montarCaminho()));
  ligarNuvem();
}

document.addEventListener("DOMContentLoaded", function () {
  const querMenosAnimacao = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (querMenosAnimacao === true) {
    return;
  }
  montarNuvem();
});
