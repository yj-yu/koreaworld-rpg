# Hugging Face research dataset

Published at https://huggingface.co/datasets/yj2218/koop-research (synthetic citizens, simulation outputs, research kit benchmark).

- `build-dataset.mjs` builds the dataset into `out/hf-dataset` (about 25 MB, 25 seconds):
  `node --max-old-space-size=8000 research/hf/build-dataset.mjs --agents 200000 --days 7 --seed 1`
- `CARD.md` is the dataset card template (becomes `README.md` on Hugging Face, placeholders filled from the run).
- `upload.py` uploads with your own Hugging Face login (`hf auth login`, the token stays on your machine):
  `python research/hf/upload.py --repo yj2218/koop-research`

Only synthetic people and aggregate public statistics go in. Do not add building level data or anything about real individuals.
Rebuild and upload again after engine, kit or projection changes so the snapshot matches the code.
