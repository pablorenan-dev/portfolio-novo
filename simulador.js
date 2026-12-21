// ======== MINI SIMULADOR DE AFND ========
// Versão pequena do Simulador de AFND (github.com/pablorenan-dev/simulador-afnd).
// O autômato aceita sentenças de "a" e "b" que terminam em "abb".

const ESTADO_INICIAL = "q0";
const ESTADO_FINAL = "q3";
const TEMPO_ENTRE_LETRAS = 800;
const TAMANHO_MAXIMO = 12;

// Cada transição: saindo de um estado, lendo uma letra, vai pra outro estado.
// "seta" é o id do desenho dela no SVG.
// Lendo "a" no q0 existem dois caminhos (q0 e q1): é isso que faz ele ser não determinístico
const TRANSICOES = [
  { de: "q0", letra: "a", para: "q0", seta: "seta-q0-q0" },
  { de: "q0", letra: "b", para: "q0", seta: "seta-q0-q0" },
  { de: "q0", letra: "a", para: "q1", seta: "seta-q0-q1" },
  { de: "q1", letra: "b", para: "q2", seta: "seta-q1-q2" },
  { de: "q2", letra: "b", para: "q3", seta: "seta-q2-q3" }
];

// Cada execução ganha um número. Se a pessoa começar outra, a antiga vê que o número mudou e para
let numeroDaExecucao = 0;

// ======== REGRAS DO AUTÔMATO ========

// Acha todas as transições possíveis a partir dos estados atuais, lendo uma letra
// Ex.: estados ["q0"] e letra "a" -> as transições q0->q0 e q0->q1
function buscarTransicoes(estadosAtuais, letra) {
  const encontradas = [];

  TRANSICOES.forEach(function (transicao) {
    if (estadosAtuais.includes(transicao.de) && transicao.letra === letra) {
      encontradas.push(transicao);
    }
  });

  return encontradas;
}

// Pega os estados de chegada das transições, sem repetir
function pegarEstadosDeChegada(transicoes) {
  const estados = [];

  transicoes.forEach(function (transicao) {
    if (estados.includes(transicao.para) === false) {
      estados.push(transicao.para);
    }
  });

  return estados;
}

// Deixa só as letras "a" e "b". Ex.: "AbC1b" -> "abb"
function limparSentenca(texto) {
  const textoMinusculo = texto.toLowerCase();
  let sentenca = "";

  for (let i = 0; i < textoMinusculo.length; i++) {
    if (textoMinusculo[i] === "a" || textoMinusculo[i] === "b") {
      sentenca = sentenca + textoMinusculo[i];
    }
  }

  return sentenca.slice(0, TAMANHO_MAXIMO);
}

// ======== DESENHO NA TELA ========

// Acende no desenho os estados em que o autômato pode estar e as setas que ele usou
function acenderDesenho(estados, transicoes) {
  document.querySelectorAll(".sim-estado").forEach(function (desenho) {
    desenho.classList.toggle("aceso", estados.includes(desenho.dataset.estado));
  });

  document.querySelectorAll(".sim-seta").forEach(function (desenho) {
    desenho.classList.remove("aceso");
  });

  transicoes.forEach(function (transicao) {
    document.querySelector("#" + transicao.seta).classList.add("aceso");
  });
}

// Mostra a sentença letra por letra, cada uma no seu quadradinho
function montarFita(sentenca) {
  const fita = document.querySelector("#sim-fita");
  fita.textContent = "";

  for (let i = 0; i < sentenca.length; i++) {
    const quadradinho = document.createElement("span");
    quadradinho.textContent = sentenca[i];
    fita.appendChild(quadradinho);
  }
}

// Destaca a letra que está sendo lida agora
function destacarLetra(posicao) {
  document.querySelectorAll("#sim-fita span").forEach(function (quadradinho, indice) {
    quadradinho.classList.toggle("lida", indice < posicao);
    quadradinho.classList.toggle("lendo", indice === posicao);
  });
}

// Ex.: ["q0", "q1"] -> "q0 ou q1" (em inglês, "q0 or q1")
function juntarEstados(estados) {
  return estados.join(pegarTexto("simOu"));
}

function mostrarResultado(texto, foiAceita) {
  const resultado = document.querySelector("#sim-resultado");
  resultado.textContent = texto;
  resultado.classList.toggle("aceita", foiAceita);
}

// ======== EXECUÇÃO ========

// Espera um tempo antes de continuar
function esperar(milissegundos) {
  return new Promise(function (resolve) {
    setTimeout(resolve, milissegundos);
  });
}

// Lê a sentença letra por letra e mostra cada passo
async function executarSentenca(sentenca) {
  numeroDaExecucao = numeroDaExecucao + 1;
  const minhaExecucao = numeroDaExecucao;
  const passo = document.querySelector("#sim-passo");

  let estados = [ESTADO_INICIAL];

  montarFita(sentenca);
  acenderDesenho(estados, []);
  mostrarResultado("", false);
  passo.textContent = pegarTexto("simComeca") + ESTADO_INICIAL + ".";
  await esperar(TEMPO_ENTRE_LETRAS);

  for (let i = 0; i < sentenca.length; i++) {
    // A pessoa começou outra sentença, então esta para aqui
    if (minhaExecucao !== numeroDaExecucao) {
      return;
    }

    const transicoes = buscarTransicoes(estados, sentenca[i]);
    estados = pegarEstadosDeChegada(transicoes);

    destacarLetra(i);
    acenderDesenho(estados, transicoes);
    passo.textContent = pegarTexto("simLeu") + sentenca[i] + pegarTexto("simPodeEstar") + juntarEstados(estados) + ".";
    await esperar(TEMPO_ENTRE_LETRAS);
  }

  if (minhaExecucao !== numeroDaExecucao) {
    return;
  }

  destacarLetra(sentenca.length);
  acenderDesenho(estados, []);

  if (estados.includes(ESTADO_FINAL)) {
    passo.textContent = pegarTexto("simTerminou") + ESTADO_FINAL + pegarTexto("simEstadoFinal");
    mostrarResultado(pegarTexto("simAceita"), true);
  } else {
    passo.textContent = pegarTexto("simNaoTerminou") + ESTADO_FINAL + pegarTexto("simEstadoFinal");
    mostrarResultado(pegarTexto("simRejeitada"), false);
  }
}

// ======== EVENTOS ========

function adicionarEventosDoFormulario() {
  const formulario = document.querySelector("#sim-formulario");
  const input = document.querySelector("#sim-sentenca");

  // Enquanto digita, tira o que não for "a" ou "b"
  input.addEventListener("input", function () {
    input.value = limparSentenca(input.value);
  });

  formulario.addEventListener("submit", function (evento) {
    evento.preventDefault();
    const sentenca = limparSentenca(input.value);

    if (sentenca === "") {
      // Para a execução que estiver rodando, pra ela não apagar o aviso
      numeroDaExecucao = numeroDaExecucao + 1;
      document.querySelector("#sim-passo").textContent = pegarTexto("simDigite");
      mostrarResultado("", false);
      input.focus();
      return;
    }

    executarSentenca(sentenca);
  });
}

// Botões com sentenças prontas: preenchem o campo e já executam
function adicionarEventosDosExemplos() {
  const input = document.querySelector("#sim-sentenca");

  document.querySelectorAll(".sim-exemplo").forEach(function (botao) {
    botao.addEventListener("click", function () {
      input.value = botao.dataset.sentenca;
      executarSentenca(botao.dataset.sentenca);
    });
  });
}

// Quando o simulador aparece na tela pela primeira vez, ele roda o exemplo sozinho
function adicionarEventoDaPrimeiraExecucao() {
  const simulador = document.querySelector("#simulador");
  const querMenosAnimacao = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (querMenosAnimacao === true) {
    return;
  }
  if ("IntersectionObserver" in window === false) {
    return;
  }

  const observador = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (entrada) {
      if (entrada.isIntersecting === false) {
        return;
      }
      observador.disconnect();

      // Se a pessoa já mexeu, não atrapalha
      if (numeroDaExecucao === 0) {
        executarSentenca(document.querySelector("#sim-sentenca").value);
      }
    });
  }, { threshold: 0.6 });

  observador.observe(simulador);
}

document.addEventListener("DOMContentLoaded", function () {
  montarFita(document.querySelector("#sim-sentenca").value);
  acenderDesenho([ESTADO_INICIAL], []);
  adicionarEventosDoFormulario();
  adicionarEventosDosExemplos();
  adicionarEventoDaPrimeiraExecucao();
});
