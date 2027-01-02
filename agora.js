// ======== HORA E TEMPERATURA DE SANTA CRUZ DO SUL ========

// Mostra no topo que horas são e quantos graus faz aqui agora.
// A temperatura vem da Open-Meteo, que é grátis e não pede chave
const ENDERECO_DO_CLIMA = "https://api.open-meteo.com/v1/forecast?latitude=-29.72&longitude=-52.43&current=temperature_2m";
const FUSO_DAQUI = "America/Sao_Paulo";

const DEZ_SEGUNDOS = 10 * 1000;
const QUINZE_MINUTOS = 15 * 60 * 1000;

// Escreve a hora daqui, mesmo que a pessoa esteja em outro país. Ex.: 14:32
function mostrarHora() {
  const hora = document.querySelector(".hero-hora");

  hora.textContent = new Date().toLocaleTimeString("pt-BR", {
    timeZone: FUSO_DAQUI,
    hour: "2-digit",
    minute: "2-digit"
  });
}

// Busca a temperatura. Se não der certo, fica só a hora
async function mostrarTemperatura() {
  const temperatura = document.querySelector(".hero-temperatura");

  try {
    const resposta = await fetch(ENDERECO_DO_CLIMA);
    if (resposta.ok === false) {
      throw new Error("A Open-Meteo respondeu " + resposta.status);
    }
    const dados = await resposta.json();
    const graus = Number(dados.current.temperature_2m);
    if (Number.isFinite(graus) === false) {
      throw new Error("A Open-Meteo não mandou a temperatura");
    }
    temperatura.textContent = Math.round(graus) + " °C";
  } catch (error) {
    console.log(error);
  }
}

document.addEventListener("DOMContentLoaded", function () {
  mostrarHora();
  mostrarTemperatura();

  setInterval(mostrarHora, DEZ_SEGUNDOS);
  setInterval(mostrarTemperatura, QUINZE_MINUTOS);
});
