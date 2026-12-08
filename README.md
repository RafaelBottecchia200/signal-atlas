# Signal Atlas

![React](https://img.shields.io/badge/React-19-192338) ![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6) ![Model](https://img.shields.io/badge/embeddings-MiniLM-276860) ![Status](https://img.shields.io/badge/status-working_demo-396649) ![License](https://img.shields.io/badge/license-MIT-515668)

Explore a rating shift, identify the topics contributing to it and inspect the original reviews behind the numbers.

![Review observatory with a semantic map, rating breakdown and source evidence](docs/observatory.png)

## Why I built this

In e-commerce, an average rating can fall while the underlying complaints tell very different stories. I wanted a reviewer to go from a monthly change to specific evidence in a few clicks. The demo includes 128 synthetic English reviews across four months. No customer data, hosted model or API key is required.

## Try the investigation

Open March 2026. Compare the average with February, click the largest negative contribution under **What changed?**, and read the lowest-rated reviews in the reader. Select a map point to open its source. Use the legend to reset the topic to **All**. Switch to January to see how the interface handles a period without a baseline.

## Architecture

| Layer                  | Implementation                                                                                                                                                                                                                                                                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Offline model pipeline | The quantized ONNX export of the Sentence Transformers all-MiniLM-L6-v2 model encodes the review text and four topic descriptions. Masked mean pooling and L2 normalization produce sentence vectors. The closest topic by cosine similarity supplies the label.                                                                         |
| Semantic map           | PCA projects the full corpus into two dimensions. Shared D3 scales keep points in comparable positions across months. Nearby points suggest similar wording. Projection loses information, and topic assignment can be imperfect.                                                                                                        |
| Rating analysis        | For each period, sum each topic's deviations from the previous month's overall mean and divide by the period's total review count. Subtract the previous period's share from the current share. Contributions add to the overall rating change, including changes in topic mix. This is descriptive attribution, not proof of causation. |
| Frontend               | React and TypeScript share the selected month, topic and review across the map, breakdown and evidence reader. The checked-in index powers the default static build.                                                                                                                                                                     |
| Optional API           | FastAPI serves the same index with month and topic filters. OpenAPI documentation is available at /docs.                                                                                                                                                                                                                                 |

## Getting started

Use Node.js 22.13 or newer and npm in the repository root.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. To test and serve a production build:

```sh
npm test
npm run build
npm run preview
```

The static build is written to `dist/`. It includes all data needed for the demo.

### Optional Python API

Use Python 3.12 in a virtual environment. From the repository root:

```sh
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.api:app
```

Run the frontend dev server in a second terminal and open its URL with `?source=api`. Vite forwards API calls to port 8000. Try `/api/reviews?month=2026-03&topic=Delivery` on the API server. For production API mode, route the same relative API path through your web server.

### Rebuild the model index

The demo ships precomputed embeddings projected to coordinates and assigned labels. Inference runs locally when rebuilding. Download the two model assets once using the following shell commands from the repository root:

```sh
python -m pip install -r backend/requirements-model.txt
mkdir -p model
curl -fL https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2/resolve/main/tokenizer.json -o model/tokenizer.json
curl -fL https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2/resolve/main/onnx/model_quint8_avx2.onnx -o model/model.onnx
(cd model && sha256sum -c ../backend/model.sha256)
python backend/build_index.py model
```

The checksum file identifies the exact assets used for this release. Source text and topic definitions live in `backend/reviews.json` and `backend/topics.json`. The pipeline writes `public/atlas.json`. Model weights remain subject to the [model's Apache 2.0 license](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2).

## Screenshots and GIFs

The overview above is captured from the production build. Replace `docs/observatory.png` to refresh it. To add a walkthrough, save a recording of the March investigation as `docs/investigation.gif` and embed it here with Markdown image syntax.

## License

Project code and synthetic examples are distributed under the [MIT license](LICENSE).
