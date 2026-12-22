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

O `nuvem.js` faz a foto do topo virar pontos em 3D, que voam e formam a tela de cada projeto com as cores do vídeo rodando.
Quem desenha é a placa de vídeo (WebGL), sem biblioteca. Sem WebGL, ou pra quem pediu menos animação, o site aparece normal, sem a nuvem.

O volume da foto vem da `pablo-profundidade.png` (quanto mais claro, mais perto). Se a `pablo.jpg` mudar, gere de novo.
Os modelos que precisa baixar antes estão explicados no começo do arquivo:

```
pip install onnxruntime opencv-python-headless numpy
python ferramentas/gerar_profundidade.py pasta-dos-modelos
```

## Cobra do Hiss Havoc

A `projetos/cobra.png` foi desenhada com o código do próprio jogo. O `cobra.js` escolhe qual quadro mostrar.

## Menu

No PC o menu fica na lateral e no celular vira uma barra no topo (é o mesmo HTML, quem muda é o `style.css`). O `menu.js` marca a parte da página que está na tela e troca o desenho de pontos. Entrou uma parte nova no menu? Coloque o `id` dela em `DESENHOS_DO_MENU`.

## Currículo

Os PDFs `curriculo-pablo-nichterwistz.pdf` e `resume-pablo-nichterwistz.pdf` (inglês) saem do Canva, dos designs `Pablo-Curriculo-Site` e `Pablo-Curriculo-Site-EN`. Pra atualizar, exporte de novo e troque o arquivo com o mesmo nome. Eles são públicos: não coloque telefone, endereço nem data de nascimento.
