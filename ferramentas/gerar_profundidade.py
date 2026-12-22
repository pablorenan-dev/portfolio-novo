"""Gera a pablo-profundidade.png, que o nuvem.js usa pra dar volume à foto do topo.

Na imagem, quanto mais clara a parte, mais perto ela está de quem olha.
O preto puro é o fundo da foto, que não vira ponto.

Usa dois modelos prontos, que precisam ser baixados antes (não vão pro repositório):
- depth.onnx: https://github.com/fabio-sim/Depth-Anything-ONNX/releases (depth_anything_v2_vits.onnx)
- recorte.onnx: https://github.com/danielgatis/rembg/releases (isnet-general-use.onnx)

Como usar:
pip install onnxruntime opencv-python-headless numpy
python ferramentas/gerar_profundidade.py pasta-dos-modelos
"""

import sys

import cv2
import numpy as np
import onnxruntime

TAMANHO = 256
MENOR_VALOR = 40
PERTO = 0.7
MAIOR_DEGRAU = 0.1


# Roda um modelo na foto e devolve o resultado com valores de 0 a 1
def rodar_modelo(caminho, foto, lado, media, desvio):
    entrada = cv2.resize(foto, (lado, lado), interpolation=cv2.INTER_AREA)
    entrada = entrada.astype(np.float32) / 255
    entrada = (entrada - media) / desvio
    entrada = entrada.transpose(2, 0, 1)[None].astype(np.float32)

    modelo = onnxruntime.InferenceSession(caminho)
    nome = modelo.get_inputs()[0].name
    saida = np.squeeze(modelo.run(None, {nome: entrada})[0])

    menor = saida.min()
    maior = saida.max()
    return (saida - menor) / (maior - menor)


def main():
    pasta = sys.argv[1]
    foto = cv2.cvtColor(cv2.imread("pablo.jpg"), cv2.COLOR_BGR2RGB)

    profundidade = rodar_modelo(
        pasta + "/depth.onnx", foto, 518,
        np.array([0.485, 0.456, 0.406]), np.array([0.229, 0.224, 0.225]))
    recorte = rodar_modelo(pasta + "/recorte.onnx", foto, 1024, 0.5, 1.0)

    profundidade = cv2.resize(profundidade, (TAMANHO, TAMANHO), interpolation=cv2.INTER_AREA)
    recorte = cv2.resize(recorte, (TAMANHO, TAMANHO), interpolation=cv2.INTER_AREA)

    # O recorte deixa o celular de fora, mas ele está bem na frente, junto com a mão
    pessoa = (recorte > 0.5) | (profundidade > PERTO)

    # Tira a beirada, que mistura a cor da pessoa com a da parede
    pessoa = cv2.erode(pessoa.astype(np.uint8), np.ones((5, 5), np.uint8)) == 1

    # Usa toda a escala de cinza só com a pessoa, pra ela ter mais volume
    menor = np.percentile(profundidade[pessoa], 1)
    maior = np.percentile(profundidade[pessoa], 99)
    volume = np.clip((profundidade - menor) / (maior - menor), 0, 1)

    # A mão está muito mais perto que o rosto. A raiz aproxima os dois e dá mais volume pro rosto
    volume = np.sqrt(volume)

    # Onde a profundidade pula de uma vez (do rosto pra mão), os pontos ficariam soltos no ar
    degrau = cv2.dilate(volume, np.ones((3, 3))) - cv2.erode(volume, np.ones((3, 3)))
    pessoa = pessoa & (degrau < MAIOR_DEGRAU)

    imagem = MENOR_VALOR + volume * (255 - MENOR_VALOR)
    imagem[pessoa == False] = 0
    cv2.imwrite("pablo-profundidade.png", imagem.astype(np.uint8))


main()
