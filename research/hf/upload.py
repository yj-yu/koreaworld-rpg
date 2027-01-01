#!/usr/bin/env python3
"""Upload out/hf-dataset to a Hugging Face dataset repo.

Log in first with your own account (the token stays on your machine, never in the repo or chat):
    pip install -U huggingface_hub
    hf auth login
Then:
    python research/hf/upload.py --repo YOUR_NAME/koop-research
"""
import argparse
from huggingface_hub import HfApi

ap = argparse.ArgumentParser()
ap.add_argument("--repo", required=True)
ap.add_argument("--dir", default="out/hf-dataset")
ap.add_argument("--private", action="store_true")
a = ap.parse_args()
api = HfApi()
api.create_repo(a.repo, repo_type="dataset", private=a.private, exist_ok=True)
api.upload_folder(repo_id=a.repo, repo_type="dataset", folder_path=a.dir, commit_message="KO-OP research dataset snapshot")
print(f"https://huggingface.co/datasets/{a.repo}")
