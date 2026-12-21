// ======== TEXTOS QUE O JAVASCRIPT ESCREVE NA TELA ========

// O site tem duas páginas: index.html (português) e en/index.html (inglês).
// O que fica parado na página é traduzido no HTML. Aqui ficam só os textos que mudam.
const TEXTOS = {
  "pt-BR": {
    tocar: "Tocar",
    pausar: "Pausar",
    verFoto: "Ver a foto",
    verPontos: "Ver em pontos",
    arvore: "Árvore 3D",
    simOu: " ou ",
    simComeca: "Começa em ",
    simLeu: "Leu ",
    simPodeEstar: ". Pode estar em ",
    simTerminou: "Um dos caminhos terminou em ",
    simNaoTerminou: "Nenhum caminho terminou em ",
    simEstadoFinal: ", o estado final.",
    simAceita: "Aceita",
    simRejeitada: "Rejeitada",
    simDigite: "Digite uma sentença com as letras a e b."
  },
  "en": {
    tocar: "Play",
    pausar: "Pause",
    verFoto: "See the photo",
    verPontos: "See it in dots",
    arvore: "3D Tree",
    simOu: " or ",
    simComeca: "Starts at ",
    simLeu: "Read ",
    simPodeEstar: ". Could be at ",
    simTerminou: "One of the paths ended at ",
    simNaoTerminou: "No path ended at ",
    simEstadoFinal: ", the final state.",
    simAceita: "Accepted",
    simRejeitada: "Rejected",
    simDigite: "Type a string using the letters a and b."
  }
};

// Pega um texto no idioma da página. Ex.: pegarTexto("tocar") -> "Tocar" ou "Play"
function pegarTexto(nome) {
  const idioma = document.documentElement.lang;
  return TEXTOS[idioma][nome];
}
