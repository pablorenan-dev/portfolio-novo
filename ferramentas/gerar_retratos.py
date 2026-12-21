# Transforma as fotos em desenhos de pontos e salva no retratos.js.
# Só precisa rodar de novo se trocar a foto (pablo.jpg ou chiquinho.jpg):
#   pip install pillow
#   python ferramentas/gerar_retratos.py
#
# Cada foto vira uma grade. Cada casa da grade guarda um número de 0 a 9:
# 0 é escuro (sem ponto) e 9 é bem claro (ponto grande).

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageOps

PASTA = Path(__file__).resolve().parent.parent


def abrir_em_cinza(nome):
    imagem = ImageOps.exif_transpose(Image.open(PASTA / nome))
    return ImageOps.grayscale(imagem)


# Reduz a imagem pra colunas x linhas e troca o brilho de cada casa por um número de 0 a 9
def virar_numeros(cinza, mascara, colunas, linhas, gama):
    # Aumenta o contraste olhando só pra parte que aparece no desenho
    cinza = ImageOps.autocontrast(cinza, cutoff=1, mask=mascara)
    cinza = cinza.resize((colunas, linhas), Image.LANCZOS)
    cinza = cinza.filter(ImageFilter.UnsharpMask(radius=1.2, percent=110, threshold=0))
    mascara = mascara.resize((colunas, linhas), Image.LANCZOS)

    numeros = ""
    for y in range(linhas):
        for x in range(colunas):
            brilho = cinza.getpixel((x, y)) / 255
            parte_visivel = mascara.getpixel((x, y)) / 255
            numeros += str(round(brilho**gama * parte_visivel * 9))
    return numeros


def gerar_pablo():
    colunas = linhas = 64
    cinza = abrir_em_cinza("pablo.jpg")
    mascara = Image.new("L", cinza.size, 0)
    ImageDraw.Draw(mascara).ellipse((0, 0, cinza.width - 1, cinza.height - 1), fill=255)
    return colunas, linhas, virar_numeros(cinza, mascara, colunas, linhas, 1.15)


def gerar_chiquinho():
    colunas, linhas = 72, 90
    # Pedaço da foto com a cabeça e o peito dele
    esquerda, topo, largura, altura = 296, 16, 544, 680
    cinza = abrir_em_cinza("chiquinho.jpg")

    # Contorno do gato, pra porta e o sofá não aparecerem
    contorno = [
        (470, 38), (500, 66), (530, 120), (572, 190), (630, 204), (682, 212), (705, 180), (750, 146),
        (796, 136), (796, 190), (772, 250), (752, 292), (752, 350), (738, 405), (716, 455), (694, 492),
        (664, 530), (650, 580), (622, 630), (570, 672), (490, 696), (400, 690), (330, 660), (300, 606), (318, 555),
        (330, 500), (362, 446), (408, 400), (424, 330), (430, 250), (430, 140), (438, 66),
    ]
    mascara = Image.new("L", cinza.size, 0)
    ImageDraw.Draw(mascara).polygon(contorno, fill=255)
    mascara = mascara.filter(ImageFilter.GaussianBlur(3))

    # O desenho vai sumindo embaixo, em vez de terminar num corte reto
    for y in range(topo + altura - 190, topo + altura):
        quanto_sobra = ((topo + altura - y) / 190) ** 1.3
        faixa = mascara.crop((0, y, cinza.width, y + 1)).point(lambda valor: int(valor * quanto_sobra))
        mascara.paste(faixa, (0, y))

    recorte = (esquerda, topo, esquerda + largura, topo + altura)
    numeros = virar_numeros(cinza.crop(recorte), mascara.crop(recorte), colunas, linhas, 1.0)

    # Centro e tamanho de cada olho na foto: (x, y, raio na largura, raio na altura)
    olhos = []
    for x, y, raio_x, raio_y in [(571, 314, 33, 34), (712, 346, 26, 31)]:
        olhos.append(
            f"    {{ x: {(x - esquerda) / largura:.4f}, y: {(y - topo) / altura:.4f}, "
            f"raioX: {raio_x / largura:.4f}, raioY: {raio_y / altura:.4f} }}"
        )
    return colunas, linhas, numeros, olhos


# Prévia dos projetos: o botão "Ver projetos" faz a foto do topo virar estes desenhos
LADO_DO_PROJETO = 52


# Quadro do UGD: três colunas com cartões
def desenhar_ugd():
    imagem = Image.new("L", (520, 520), 0)
    lapis = ImageDraw.Draw(imagem)
    lapis.rounded_rectangle((20, 70, 500, 450), 24, fill=60)
    alturas = [[80, 110, 60], [110, 70], [60]]
    for coluna, cartoes in enumerate(alturas):
        x = 45 + coluna * 150
        lapis.rounded_rectangle((x, 92, x + 70, 110), 6, fill=170)
        y = 130
        for altura in cartoes:
            lapis.rounded_rectangle((x, y, x + 130, y + altura), 10, fill=255)
            lapis.rectangle((x + 20, y + 20, x + 90, y + 29), fill=70)
            y += altura + 20
    return imagem


# Cobra do Hiss Havoc: o quadro de frente da imagem que o cobra.js usa
def desenhar_hiss_havoc():
    cobras = Image.open(PASTA / "projetos" / "cobra.png").convert("RGBA")
    cobra = cobras.crop((4 * 112, 0, 5 * 112, 122)).resize((478, 520), Image.LANCZOS)
    imagem = Image.new("L", (520, 520), 0)
    imagem.paste(ImageOps.grayscale(cobra), (21, 0), cobra.getchannel("A"))
    return imagem


# Árvore 3D: tronco, galhos e copas, com uma pessoa em cada copa
def desenhar_arvore():
    imagem = Image.new("L", (520, 520), 0)
    lapis = ImageDraw.Draw(imagem)
    copas = [(260, 95, 78), (140, 165, 72), (380, 165, 72), (85, 275, 60), (435, 275, 60), (260, 235, 80)]
    lapis.polygon([(238, 500), (282, 500), (272, 300), (248, 300)], fill=150)
    for x, y, raio in copas:
        lapis.line((260, 390, x, y), fill=130, width=16)
    for x, y, raio in copas:
        lapis.ellipse((x - raio, y - raio, x + raio, y + raio), fill=95)
        lapis.ellipse((x - raio + 12, y - raio + 4, x + raio - 16, y + raio - 24), fill=135)
    for x, y, raio in copas:
        lapis.ellipse((x - 30, y - 30, x + 30, y + 30), fill=20)
        lapis.ellipse((x - 21, y - 21, x + 21, y + 21), fill=255)
    return imagem


# Simulador de AFND: dois estados, a seta entre eles e a volta no primeiro
def desenhar_automato():
    imagem = Image.new("L", (520, 520), 0)
    lapis = ImageDraw.Draw(imagem)
    lapis.arc((42, 120, 178, 290), 150, 390, fill=130, width=18)
    lapis.line((190, 320, 300, 320), fill=130, width=16)
    lapis.polygon([(290, 285), (335, 320), (290, 355)], fill=130)
    lapis.ellipse((30, 240, 190, 400), fill=60, outline=255, width=26)
    lapis.ellipse((340, 240, 500, 400), fill=60, outline=255, width=26)
    lapis.ellipse((388, 288, 452, 352), fill=255)
    return imagem


# Lista de projetos: quatro janelinhas
def desenhar_janelas():
    imagem = Image.new("L", (520, 520), 0)
    lapis = ImageDraw.Draw(imagem)
    for x in (40, 280):
        for y in (70, 280):
            lapis.rounded_rectangle((x, y, x + 200, y + 170), 20, fill=95)
            lapis.rounded_rectangle((x, y, x + 200, y + 45), 20, fill=255)
    return imagem


# Contato: um envelope
def desenhar_carta():
    imagem = Image.new("L", (520, 520), 0)
    lapis = ImageDraw.Draw(imagem)
    lapis.rounded_rectangle((30, 110, 490, 410), 28, fill=110)
    lapis.rounded_rectangle((30, 110, 490, 410), 28, outline=255, width=22)
    lapis.line([(48, 135), (260, 290), (472, 135)], fill=255, width=26, joint="curve")
    return imagem


def gerar_projeto(imagem):
    tudo = Image.new("L", imagem.size, 255)
    return LADO_DO_PROJETO, LADO_DO_PROJETO, virar_numeros(imagem, tudo, LADO_DO_PROJETO, LADO_DO_PROJETO, 1.0)


def escrever(nome, colunas, linhas, numeros, olhos=()):
    texto = f"const {nome} = {{\n  colunas: {colunas},\n  linhas: {linhas},\n"
    # A posição dos olhos vai de 0 a 1: 0.5 é o meio do desenho
    if olhos:
        texto += "  olhos: [\n" + ",\n".join(olhos) + "\n  ],\n"
    texto += "  numeros:\n"
    fileiras = []
    for y in range(linhas):
        fileiras.append('    "' + numeros[y * colunas : (y + 1) * colunas] + '"')
    return texto + " +\n".join(fileiras) + "\n};\n"


conteudo = "// Arquivo gerado por ferramentas/gerar_retratos.py. Não precisa editar na mão.\n"
conteudo += "// Cada número é o brilho de um ponto: 0 não aparece e 9 é o maior.\n\n"
conteudo += escrever("RETRATO_PABLO", *gerar_pablo()) + "\n"
conteudo += escrever("RETRATO_CHIQUINHO", *gerar_chiquinho()) + "\n"
conteudo += escrever("DESENHO_UGD", *gerar_projeto(desenhar_ugd())) + "\n"
conteudo += escrever("DESENHO_HISS_HAVOC", *gerar_projeto(desenhar_hiss_havoc())) + "\n"
conteudo += escrever("DESENHO_ARVORE", *gerar_projeto(desenhar_arvore())) + "\n"
conteudo += escrever("DESENHO_AUTOMATO", *gerar_projeto(desenhar_automato())) + "\n"
conteudo += escrever("DESENHO_JANELAS", *gerar_projeto(desenhar_janelas())) + "\n"
conteudo += escrever("DESENHO_CARTA", *gerar_projeto(desenhar_carta()))
(PASTA / "retratos.js").write_text(conteudo, encoding="utf-8")
print("retratos.js gerado")
