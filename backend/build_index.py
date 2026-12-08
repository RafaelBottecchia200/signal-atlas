"""Build a portable semantic review index using the MiniLM sentence encoder."""
import argparse
import json
from pathlib import Path

import numpy as np
import onnxruntime as ort
from sklearn.decomposition import PCA
from tokenizers import Tokenizer

ROOT = Path(__file__).resolve().parents[1]


def encode(texts, model_dir):
    tokenizer = Tokenizer.from_file(str(model_dir / "tokenizer.json"))
    tokenizer.enable_truncation(max_length=256)
    tokenizer.enable_padding()
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    session = ort.InferenceSession(str(model_dir / "model.onnx"), options,
                                   providers=["CPUExecutionProvider"])
    batches = []
    for start in range(0, len(texts), 24):
        tokens = tokenizer.encode_batch(texts[start:start + 24])
        ids = np.array([token.ids for token in tokens], dtype=np.int64)
        mask = np.array([token.attention_mask for token in tokens], dtype=np.int64)
        inputs = {"input_ids": ids, "attention_mask": mask, "token_type_ids": np.zeros_like(ids)}
        hidden = session.run(None, {key.name: inputs[key.name] for key in session.get_inputs()})[0]
        pooled = (hidden * mask[:, :, None]).sum(axis=1) / mask.sum(axis=1, keepdims=True)
        batches.append(pooled / np.linalg.norm(pooled, axis=1, keepdims=True))
    return np.vstack(batches)


def build(model_dir):
    rows = json.loads((ROOT / "backend/reviews.json").read_text())
    topics = json.loads((ROOT / "backend/topics.json").read_text())
    vectors = encode([row["text"] for row in rows] + list(topics.values()), model_dir)
    embeddings, anchors = vectors[:len(rows)], vectors[len(rows):]
    scores = embeddings @ anchors.T
    positions = PCA(n_components=2, svd_solver="full").fit_transform(embeddings)
    for row, position, score in zip(rows, positions, scores):
        row.update(topic=list(topics)[int(score.argmax())], x=round(float(position[0]), 5),
                   y=round(float(position[1]), 5))
    (ROOT / "public/atlas.json").write_text(json.dumps(rows, indent=2) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("model_dir", type=Path)
    build(parser.parse_args().model_dir)
