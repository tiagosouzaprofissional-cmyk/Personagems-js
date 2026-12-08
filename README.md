# Personagem animada — Three.js

Uma demonstração web 3D com personagem original, estilizada e adulta, criada proceduralmente em Three.js. O projeto usa malhas geométricas e rig articulado simples; não depende de arquivos de modelo externos.

## Executar

1. Extraia o pacote.
2. Abra um terminal nessa pasta e inicie um servidor HTTP local, por exemplo:
   - `python3 -m http.server 8000`
   - ou `npx serve .`
3. Acesse `http://localhost:8000`.

A página importa Three.js pelo jsDelivr e, portanto, precisa de conexão com a internet. Não abra o HTML diretamente como `file://`, pois módulos ES precisam de um servidor local.

## Controles

- Botões da página ou teclas **1–6**: parada, andar, andar rápido, correr, acelerar e gesto de tapa.
- **Espaço**: voltar para parada.
- Arrastar sobre a cena: girar a personagem.
- Roda do mouse: aproximar ou afastar.

O gesto de tapa é uma animação de ação estilizada, sem contato com outra pessoa. A demonstração pode ser adaptada para importar um modelo GLB/GLTF com rig próprio; este projeto não inclui exportação de um arquivo de modelo 3D.
