# Portfólio pessoal

Hospedado em: nichterwistz.com

## Retratos de pontos

O `retratos.js` é gerado a partir de `pablo.jpg` e `chiquinho.jpg`. Se trocar uma das fotos, rode de novo:

```
pip install pillow
python ferramentas/gerar_retratos.py
```

O `pontos.js` lê esse arquivo e faz a animação.

## Imagem do link

A `imagem-do-link.png` aparece quando alguém manda o link do site. Pra refazer, abra `ferramentas/imagem-do-link.html` e tire um print da área de 1200 x 630.

## Inglês

A versão em inglês fica em `en/index.html`. Mudou um texto no `index.html`, muda lá também. Os textos que o JavaScript escreve ficam no `textos.js`, nos dois idiomas.

## Nuvem de pontos em 3D

O `nuvem.js` desmancha a foto do topo em pontos, que montam um notebook em 3D. Ele abre com a rolagem, com o vídeo do primeiro projeto rodando na tela, e depois os pontos formam a tela de cada projeto, até o simulador.
Quem desenha é a placa de vídeo (WebGL), sem biblioteca. Sem WebGL, ou pra quem pediu menos animação, o site aparece normal, sem a nuvem.

- As medidas do notebook ficam no `NOTEBOOK`, no começo do arquivo, e o adesivo da tampa vem do `RETRATO_CHIQUINHO`.
- O espaço vazio onde ele abre é o `.palco` do `style.css`. Mais alto, ele abre mais devagar.
- Projeto novo com vídeo entra na sequência sozinho, é só usar a classe `destaque-midia`.

## Cobra do Hiss Havoc

A `projetos/cobra.png` foi desenhada com o código do próprio jogo. O `cobra.js` escolhe qual quadro mostrar.

## Hora e temperatura

O `agora.js` mostra no topo a hora e a temperatura de Santa Cruz do Sul. A temperatura vem da [Open-Meteo](https://open-meteo.com/), grátis pra site sem anúncio, e o crédito no rodapé faz parte da licença. Se ela não responder, fica só a hora.

## Menu

No PC o menu fica na lateral e no celular vira uma barra no topo (é o mesmo HTML, quem muda é o `style.css`). O `menu.js` marca a parte da página que está na tela e troca o desenho de pontos. Entrou uma parte nova no menu? Coloque o `id` dela em `DESENHOS_DO_MENU`.

## Currículo

Os PDFs `curriculo-pablo-nichterwistz.pdf` e `resume-pablo-nichterwistz.pdf` (inglês) saem do Canva, dos designs `Pablo-Curriculo-Site` e `Pablo-Curriculo-Site-EN`. Pra atualizar, exporte de novo e troque o arquivo com o mesmo nome. Eles são públicos: não coloque telefone, endereço nem data de nascimento.
