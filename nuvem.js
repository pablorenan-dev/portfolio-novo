// ======== NUVEM DE PONTOS EM 3D ========

// Uma nuvem só de pontos acompanha a rolagem da página inteira:
// 1. sai da foto do topo e vira o Pablo em 3D
// 2. se desmancha e forma a tela do primeiro projeto, com as cores do vídeo rodando
// 3. quando os pontos encostam um no outro, o vídeo de verdade aparece no lugar deles
// 4. voa pro próximo projeto, e depois do último vai embora
//
// São milhares de pontos, então quem desenha é a placa de vídeo (WebGL).
// O JavaScript só conta pra ela em que parte do caminho a nuvem está.
// O volume da foto vem da pablo-profundidade.png: quanto mais claro, mais perto.

// Os pontos ficam numa grade com a mesma proporção dos vídeos (16 por 10)
const GRADE_DO_PC = { colunas: 304, linhas: 190 };
const GRADE_DO_CELULAR = { colunas: 160, linhas: 100 };

// Paradas do caminho. As telas dos projetos vêm depois da pessoa: 2, 3 e 4
const PARADA_FOTO = 0;
const PARADA_PESSOA = 1;
const PRIMEIRA_TELA = 2;

// Quantos textos a nuvem consegue desviar ao mesmo tempo
const MAXIMO_DE_TEXTOS = 8;
// Sem rolar por esse tempo (em milissegundos), a nuvem termina o caminho sozinha
const TEMPO_PARADO = 160;

// ======== PROGRAMAS DA PLACA DE VÍDEO ========

// Roda uma vez pra cada ponto e decide onde ele fica
const PROGRAMA_DOS_PONTOS = `
  attribute vec2 aGrade;     // lugar do ponto na tela do projeto, de 0 a 1
  attribute vec4 aPessoa;    // lugar na foto (x, y), profundidade e força
  attribute float aSorte;    // número sorteado, de 0 a 1

  uniform vec2 uJanela;
  uniform float uNitidez;
  uniform float uTempo;
  uniform float uVoo;        // 0 = saindo, 1 = chegou
  uniform mediump float uSaiDaPessoa;
  uniform mediump float uVaiEmbora;
  uniform vec3 uPessoa;      // centro (x, y) e tamanho
  uniform vec2 uGiro;
  uniform vec4 uTelaDe;      // centro (x, y), largura e altura
  uniform vec4 uTelaPara;
  uniform float uColunas;
  uniform float uSomeNoMeio;
  uniform float uPontoDaPessoa;
  uniform float uForcaDosTextos[${MAXIMO_DE_TEXTOS}];
  uniform vec4 uTextos[${MAXIMO_DE_TEXTOS}];

  varying vec2 vGrade;
  varying vec2 vFoto;
  varying float vParte;
  varying float vForca;
  varying float vNaPessoa;
  varying float vFechado;
  varying float vBrilho;

  const float PI = 3.14159265;
  const float DISTANCIA_DA_CAMERA = 1500.0;

  // Coloca o ponto na foto em 3D e gira em volta do centro
  vec3 lugarNaPessoa() {
    vec3 lugar = vec3(aPessoa.xy - 0.5, (aPessoa.z - 0.62) * 0.62) * uPessoa.z;
    float x = lugar.x * cos(uGiro.x) + lugar.z * sin(uGiro.x);
    float z = lugar.z * cos(uGiro.x) - lugar.x * sin(uGiro.x);
    float y = lugar.y * cos(uGiro.y) - z * sin(uGiro.y);
    z = z * cos(uGiro.y) + lugar.y * sin(uGiro.y);
    return vec3(uPessoa.xy + vec2(x, y), z);
  }

  vec3 lugarNaTela(vec4 tela) {
    return vec3(tela.xy + (aGrade - 0.5) * tela.zw, 0.0);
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

  void main() {
    // Cada ponto sai numa hora: a onda atravessa a tela, com um pouco de sorteio
    float ordem = mix(aGrade.x * 0.6 + aGrade.y * 0.4, aSorte, 0.3);
    float parte = clamp(uVoo * 1.7 - ordem * 0.7, 0.0, 1.0);
    parte = parte * parte * (3.0 - 2.0 * parte);

    vec3 saida = lugarNaTela(uTelaDe);
    if (uSaiDaPessoa > 0.5) {
      saida = lugarNaPessoa();
    }

    vec3 chegada = lugarNaTela(uTelaPara);
    if (uVaiEmbora > 0.5) {
      chegada = saida + vec3((aSorte - 0.5) * 500.0, -uJanela.y * (0.3 + aSorte * 0.7), 300.0);
    }

    vec3 lugar = mix(saida, chegada, parte);

    // No meio do voo a folha de pontos ondula, e alguns chegam bem perto da câmera
    float altura = sin(parte * PI);
    float onda = sin(aGrade.x * 7.0 + uTempo * 0.7 + parte * 3.0) + cos(aGrade.y * 5.0 - uTempo * 0.5);
    float sorteLateral = fract(aSorte * 57.31) - 0.5;
    float muitoPerto = pow(aSorte, 12.0);
    lugar.z += altura * (onda * 130.0 + (aSorte - 0.5) * 160.0 + muitoPerto * 700.0);
    lugar.x += altura * (sin(aGrade.y * 6.0 + uTempo * 0.6) * 60.0 + sorteLateral * 90.0);
    lugar.y += altura * (cos(aGrade.x * 6.0 + uTempo * 0.5) * 70.0 + (fract(aSorte * 91.7) - 0.5) * 90.0);

    // Quanto mais perto da câmera, maior e mais longe do centro
    float zoom = DISTANCIA_DA_CAMERA / (DISTANCIA_DA_CAMERA - lugar.z);
    vec2 naJanela = uJanela * 0.5 + (lugar.xy - uJanela * 0.5) * zoom;

    vNaPessoa = uSaiDaPessoa * (1.0 - parte);
    float forcaSaida = mix(forcaNaTela(uTelaDe), aPessoa.w, uSaiDaPessoa);
    float forcaChegada = mix(forcaNaTela(uTelaPara), 0.0, uVaiEmbora);
    vForca = mix(forcaSaida, forcaChegada, parte);
    vForca *= mix(1.0, 0.35, muitoPerto * altura);
    vForca *= longeDosTextos(naJanela);
    // No celular o texto ocupa a largura toda, então os pontos somem no meio do voo
    vForca *= 1.0 - uSomeNoMeio * smoothstep(0.15, 0.5, parte) * (1.0 - smoothstep(0.55, 0.85, parte));

    // Perto do fim os pontos crescem e encostam um no outro, até virar imagem
    float noFim = smoothstep(0.93, 1.0, uVoo) * (1.0 - uVaiEmbora);
    float noComeco = (1.0 - smoothstep(0.0, 0.05, uVoo)) * (1.0 - uSaiDaPessoa);
    vFechado = max(noFim, noComeco);

    float larguraDaTela = mix(uTelaDe.z, uTelaPara.z, parte);
    float pontoDaTela = larguraDaTela / uColunas * mix(0.92, 1.3, vFechado);
    float tamanho = mix(pontoDaTela, uPontoDaPessoa, vNaPessoa);

    vGrade = aGrade;
    vFoto = aPessoa.xy;
    vParte = parte;
    vBrilho = altura;
    gl_Position = vec4(naJanela.x / uJanela.x * 2.0 - 1.0, 1.0 - naJanela.y / uJanela.y * 2.0, -lugar.z / 3000.0, 1.0);
    gl_PointSize = max(tamanho * zoom * uNitidez, 1.0);
  }
`;

// Roda pra cada pixel de cada ponto e decide a cor dele
const PROGRAMA_DAS_CORES = `
  precision mediump float;

  uniform sampler2D uFoto;
  uniform sampler2D uImagemDe;
  uniform sampler2D uImagemPara;
  uniform float uSaiDaPessoa;
  uniform float uVaiEmbora;
  uniform float uForca;

  varying vec2 vGrade;
  varying vec2 vFoto;
  varying float vParte;
  varying float vForca;
  varying float vNaPessoa;
  varying float vFechado;
  varying float vBrilho;

  void main() {
    // Ponto redondo, que vira quadrado quando a tela se fecha
    vec2 lugar = abs(gl_PointCoord - 0.5) * 2.0;
    float redondo = length(lugar);
    float quadrado = max(lugar.x, lugar.y);
    float distancia = mix(redondo, quadrado, vFechado);

    vec3 foto = texture2D(uFoto, vFoto).rgb;
    float brilho = dot(foto, vec3(0.3, 0.59, 0.11));
    // Cores da foto um pouco mais calmas, e as partes escuras sem sumir no fundo
    foto = mix(foto, vec3(brilho), 0.3) * 1.08 + vec3(0.13, 0.13, 0.12);

    vec3 corSaida = mix(texture2D(uImagemDe, vGrade).rgb, foto, uSaiDaPessoa);
    vec3 corChegada = mix(texture2D(uImagemPara, vGrade).rgb, corSaida, uVaiEmbora);
    vec3 cor = mix(corSaida, corChegada, smoothstep(0.35, 0.85, vParte));
    // No meio do voo os pontos acendem, senão as telas escuras somem no fundo
    cor = cor * (1.0 + vBrilho * 0.8) + vec3(0.05) * vBrilho;

    // Na foto, parte clara tem ponto grande e parte escura tem ponto pequeno
    float raio = mix(1.0, 0.72 + brilho * 0.4, vNaPessoa);
    float forca = vForca * uForca * (1.0 - smoothstep(raio - 0.25, raio, distancia) * (1.0 - vFechado));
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
  // Parte da foto que a pessoa ocupa, usada pra calcular o tamanho dos pontos
  areaDaPessoa: 1,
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
  // De 0 a 1: quanto a foto do topo virou 3D com o mouse em cima
  mouseNaFoto: false,
  viradaDoMouse: 0,
  mouseX: 0,
  mouseY: 0,
  giroX: 0,
  giroY: 0,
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
    "uJanela", "uNitidez", "uTempo", "uVoo", "uSaiDaPessoa", "uVaiEmbora", "uPessoa", "uGiro",
    "uTelaDe", "uTelaPara", "uColunas", "uSomeNoMeio", "uPontoDaPessoa", "uTextos", "uForcaDosTextos", "uFoto", "uImagemDe", "uImagemPara", "uForca"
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

// ======== CRIAÇÃO DOS PONTOS ========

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

// Lê a imagem de profundidade e devolve um número de 0 a 255 pra cada pixel
function lerProfundidade(imagem) {
  const canvas = document.createElement("canvas");
  canvas.width = imagem.naturalWidth;
  canvas.height = imagem.naturalHeight;
  const pincel = canvas.getContext("2d");
  pincel.drawImage(imagem, 0, 0);
  const cores = pincel.getImageData(0, 0, canvas.width, canvas.height).data;

  // Cada pixel tem 4 números (vermelho, verde, azul e transparência). A imagem é cinza, basta o primeiro
  const numeros = [];
  for (let i = 0; i < cores.length; i += 4) {
    numeros.push(cores[i]);
  }
  return { lado: canvas.width, numeros: numeros };
}

// Pega a profundidade num lugar da foto. Fora da pessoa é 0
function pegarProfundidade(profundidade, x, y) {
  const linha = limitar(Math.floor(y), 0, profundidade.lado - 1);
  return profundidade.numeros[linha * profundidade.lado + x];
}

// Separa os pixels da foto que são da pessoa, linha por linha, de cima pra baixo
function pegarPixelsDaPessoa(profundidade) {
  const linhas = [];
  let total = 0;

  for (let y = 0; y < profundidade.lado; y++) {
    const linha = { y: y, antes: total, pixels: [] };
    for (let x = 0; x < profundidade.lado; x++) {
      if (profundidade.numeros[y * profundidade.lado + x] > 0) {
        linha.pixels.push(x);
      }
    }
    total += linha.pixels.length;
    linhas.push(linha);
  }

  return { linhas: linhas, total: total };
}

// Os pontos vão sumindo perto da borda da foto, pra pessoa não terminar num corte reto
function calcularForcaNaBorda(x, y) {
  const embaixo = limitar((1 - y) / 0.16, 0, 1);
  const esquerda = limitar(x / 0.08, 0, 1);
  const direita = limitar((1 - x) / 0.08, 0, 1);
  return embaixo * Math.min(esquerda, direita);
}

// Cria todos os pontos. Cada um tem uma casa na tela do projeto e outra na pessoa.
// A primeira linha da tela vira o cabelo e a última vira o moletom, assim os vizinhos continuam vizinhos
function criarPontosDaNuvem(profundidade) {
  const colunas = nuvem.grade.colunas;
  const linhas = nuvem.grade.linhas;
  const lado = profundidade.lado;
  const pessoa = pegarPixelsDaPessoa(profundidade);
  const total = colunas * linhas;

  const grade = new Float32Array(total * 2);
  const casas = new Float32Array(total * 4);
  const sortes = new Float32Array(total);
  let linhaDaFoto = 0;
  let ponto = 0;

  for (let linha = 0; linha < linhas; linha++) {
    // Desce na foto até a linha que tem a mesma parte da pessoa já passada
    const alvo = ((linha + 0.5) / linhas) * pessoa.total;
    while (linhaDaFoto < lado - 1 && pessoa.linhas[linhaDaFoto + 1].antes <= alvo) {
      linhaDaFoto++;
    }
    const pixels = pessoa.linhas[linhaDaFoto].pixels;
    const parteDaLinha = (alvo - pessoa.linhas[linhaDaFoto].antes) / pixels.length;
    // Onde a pessoa é estreita (no cabelo), as linhas ficam mais longe uma da outra
    const espacoEntreLinhas = pessoa.total / linhas / pixels.length * 1.2;

    for (let coluna = 0; coluna < colunas; coluna++) {
      const pixel = pixels[Math.floor(((coluna + 0.5) / colunas) * pixels.length)];

      // Um pouco de sorteio na altura, pra não dar pra ver as linhas da grade no rosto.
      // Se o ponto caiu fora da pessoa, ele fica na linha dele mesmo
      let altura = linhaDaFoto + parteDaLinha + (Math.random() - 0.5) * espacoEntreLinhas;
      if (pegarProfundidade(profundidade, pixel, altura) === 0) {
        altura = linhaDaFoto + parteDaLinha;
      }

      const numero = pegarProfundidade(profundidade, pixel, altura);
      const x = (pixel + Math.random()) / lado;
      const y = altura / lado;

      grade[ponto * 2] = (coluna + 0.5) / colunas;
      grade[ponto * 2 + 1] = (linha + 0.5) / linhas;
      casas[ponto * 4] = x;
      casas[ponto * 4 + 1] = y;
      casas[ponto * 4 + 2] = numero / 255;
      casas[ponto * 4 + 3] = calcularForcaNaBorda(x, y);
      sortes[ponto] = Math.random();
      ponto++;
    }
  }

  nuvem.totalDePontos = total;
  nuvem.areaDaPessoa = pessoa.total / (lado * lado);
  enviarLista(nuvem.gl, "aGrade", grade, 2);
  enviarLista(nuvem.gl, "aPessoa", casas, 4);
  enviarLista(nuvem.gl, "aSorte", sortes, 1);
}

// ======== TELAS DOS PROJETOS ========

// Guarda o vídeo de cada projeto e um canvas pequeno, com um pixel pra cada ponto
function criarTelas() {
  document.querySelectorAll(".destaque-midia").forEach(function (midia) {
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

// Encolhe uma imagem pro canvas pequeno e manda as cores pra placa de vídeo
function pintarTela(tela, fonte) {
  const gl = nuvem.gl;
  tela.pincel.drawImage(fonte, 0, 0, tela.canvas.width, tela.canvas.height);
  gl.bindTexture(gl.TEXTURE_2D, tela.imagem);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, tela.canvas);
}

// Copia o quadro atual do vídeo, mas só se ele mudou desde a última vez
function atualizarCoresDaTela(tela) {
  const temQuadro = tela.video.readyState >= 2 && tela.video.currentTime > 0;
  if (temQuadro === false || tela.video.currentTime === tela.ultimoTempo) {
    return;
  }
  tela.ultimoTempo = tela.video.currentTime;
  pintarTela(tela, tela.video);
}

// Diz onde a tela do projeto está na janela: centro, largura e altura
function medirTela(tela) {
  const area = tela.midia.getBoundingClientRect();
  return [area.left + area.width / 2, area.top + area.height / 2, area.width, area.height];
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
    { rolagem: topoDoPalco - altura * 0.2, parada: PARADA_PESSOA },
    { rolagem: fimDoPalco - altura * 0.9, parada: PARADA_PESSOA }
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

// ======== PESSOA EM 3D ========

// Diz o centro e o tamanho da pessoa: começa em cima da foto e cresce até o meio do palco
function medirPessoa() {
  const foto = nuvem.retrato.getBoundingClientRect();
  const palco = nuvem.palco.getBoundingClientRect();
  const crescer = suavizar(limitar((nuvem.parada - 0.08) / 0.92, 0, 1));

  const tamanho = Math.min(palco.width * 1.2, nuvem.altura * 1.1);
  const centroX = palco.left + palco.width / 2;
  const centroY = nuvem.altura * 0.5;

  // A foto do site corta a imagem quadrada num círculo do mesmo tamanho, então os lugares batem
  return [
    misturar(foto.left + foto.width / 2, centroX, crescer),
    misturar(foto.top + foto.height / 2, centroY, crescer),
    misturar(foto.width, tamanho, crescer)
  ];
}

// A pessoa vira conforme a rolagem e acompanha um pouco o mouse
function girarPessoa(agora, segundos) {
  const palco = nuvem.palco.getBoundingClientRect();
  const crescer = limitar(nuvem.parada, 0, 1);
  const passou = limitar((nuvem.altura - palco.top) / palco.height, 0, 1);

  const giroDaRolagem = (passou - 0.5) * 1.1 * crescer;
  const balanco = Math.sin(agora / 1900) * 0.05 * crescer;
  const forcaDoMouse = Math.max(crescer * 0.22, nuvem.viradaDoMouse * 0.5);

  const alvoX = giroDaRolagem + balanco + nuvem.mouseX * forcaDoMouse;
  const alvoY = nuvem.mouseY * forcaDoMouse * -0.6;
  const passo = 1 - Math.exp(-segundos * 8);
  nuvem.giroX += (alvoX - nuvem.giroX) * passo;
  nuvem.giroY += (alvoY - nuvem.giroY) * passo;
}

// ======== DESVIO DOS TEXTOS ========

// Guarda os textos que a nuvem não pode cobrir. Os do topo somem quando a foto cresce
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

// O texto do topo vai sumindo enquanto a foto cresce: 1 com a foto no lugar, 0 com a pessoa quase inteira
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

// Conta pra placa de vídeo onde a nuvem está e manda desenhar
function desenharNuvem(agora) {
  const gl = nuvem.gl;
  const lugares = nuvem.lugares;
  const pessoa = medirPessoa();
  const ultimaTela = nuvem.telas.length - 1;

  // De onde os pontos saem e pra onde vão. Antes da parada 1 eles ficam só na pessoa
  const inicio = Math.floor(nuvem.parada);
  const saiDaPessoa = inicio <= PARADA_PESSOA;
  const telaDe = nuvem.telas[limitar(inicio - PRIMEIRA_TELA, 0, ultimaTela)];
  const telaPara = nuvem.telas[limitar(inicio + 1 - PRIMEIRA_TELA, 0, ultimaTela)];
  const vaiEmbora = inicio + 1 - PRIMEIRA_TELA > ultimaTela;
  let voo = nuvem.parada - inicio;
  if (inicio < PARADA_PESSOA) {
    voo = 0;
  }

  gl.activeTexture(gl.TEXTURE1);
  if (saiDaPessoa === false) {
    atualizarCoresDaTela(telaDe);
  }
  if (voo > 0) {
    atualizarCoresDaTela(telaPara);
  }

  usarImagem(0, nuvem.imagemDaFoto, "uFoto");
  usarImagem(1, telaDe.imagem, "uImagemDe");
  usarImagem(2, telaPara.imagem, "uImagemPara");

  // Distância média entre dois pontos da pessoa
  const espaco = Math.sqrt(nuvem.areaDaPessoa / nuvem.totalDePontos) * pessoa[2];

  gl.uniform2f(lugares.uJanela, nuvem.largura, nuvem.altura);
  gl.uniform1f(lugares.uNitidez, nuvem.nitidez);
  gl.uniform1f(lugares.uTempo, (agora / 1000) % 1000);
  gl.uniform1f(lugares.uVoo, voo);
  gl.uniform1f(lugares.uSaiDaPessoa, Number(saiDaPessoa));
  gl.uniform1f(lugares.uVaiEmbora, Number(vaiEmbora));
  gl.uniform3fv(lugares.uPessoa, pessoa);
  gl.uniform2f(lugares.uGiro, nuvem.giroX, nuvem.giroY);
  gl.uniform4fv(lugares.uTelaDe, medirTela(telaDe));
  gl.uniform4fv(lugares.uTelaPara, medirTela(telaPara));
  gl.uniform1f(lugares.uColunas, nuvem.grade.colunas);
  gl.uniform1f(lugares.uSomeNoMeio, Number(telaPequena()));
  gl.uniform1f(lugares.uPontoDaPessoa, espaco * 1.3);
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
  if (nuvem.parada === PARADA_FOTO) {
    return nuvem.viradaDoMouse === 0;
  }
  return nuvem.parada >= PRIMEIRA_TELA && nuvem.parada === Math.round(nuvem.parada);
}

// Faz um quadro da animação. Quando a nuvem descansa, para de desenhar pra não gastar bateria
function animarNuvem(agora) {
  const segundos = Math.min((agora - nuvem.ultimoQuadro) / 1000, 0.05);
  nuvem.ultimoQuadro = agora;

  moverNuvem(agora, segundos);
  moverViradaDoMouse(segundos);
  girarPessoa(agora, segundos);
  atualizarTelasProntas();

  const descansando = nuvemDescansando();
  nuvem.retrato.classList.toggle("na-nuvem", nuvem.parada > 0 || nuvem.viradaDoMouse > 0);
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

// ======== MOUSE NA FOTO DO TOPO ========

// Vai de 0 a 1 enquanto o mouse está na foto, e volta quando ele sai
function moverViradaDoMouse(segundos) {
  const mexer = nuvem.mouseNaFoto === true && nuvem.retrato.classList.contains("pronto") === true;

  if (mexer === true) {
    nuvem.viradaDoMouse = Math.min(1, nuvem.viradaDoMouse + segundos * 5);
    return;
  }
  // Antes de devolver a foto, espera a pessoa voltar a olhar pra frente
  if (Math.abs(nuvem.giroX) > 0.01 && nuvem.viradaDoMouse > 0.02) {
    nuvem.viradaDoMouse = nuvem.viradaDoMouse * (1 - segundos * 6);
    return;
  }
  nuvem.viradaDoMouse = 0;
}

// Com o mouse em cima, a foto vira 3D e olha pra ele
function adicionarEventosDoMouseNaNuvem() {
  if (temMouse() === false) {
    return;
  }

  document.addEventListener("mousemove", function (evento) {
    nuvem.mouseX = (evento.clientX / nuvem.largura - 0.5) * 2;
    nuvem.mouseY = (evento.clientY / nuvem.altura - 0.5) * 2;

    // Em cima da foto, conta a partir do centro dela
    if (nuvem.mouseNaFoto === true) {
      const foto = nuvem.retrato.getBoundingClientRect();
      nuvem.mouseX = ((evento.clientX - foto.left) / foto.width - 0.5) * 2;
      nuvem.mouseY = ((evento.clientY - foto.top) / foto.height - 0.5) * 2;
    }
  });

  nuvem.retrato.addEventListener("mouseenter", function () {
    nuvem.mouseNaFoto = true;
    ligarNuvem();
  });

  nuvem.retrato.addEventListener("mouseleave", function () {
    nuvem.mouseNaFoto = false;
  });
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

    const imagemDaFoto = await carregarImagem(foto.src);
    const imagemDaProfundidade = await carregarImagem(foto.src.replace("pablo.jpg", "pablo-profundidade.png"));
    nuvem.imagemDaFoto = criarImagem(gl, imagemDaFoto);
    criarPontosDaNuvem(lerProfundidade(imagemDaProfundidade));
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
  adicionarEventosDoMouseNaNuvem();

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
