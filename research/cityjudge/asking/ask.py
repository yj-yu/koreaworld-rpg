"""Put the questions to the model and keep its answers.

python3 ask.py 26b answers.npz                  words, million, plans and turned: about 100 GB of weights are read and none are kept
python3 ask.py 26b part.npz words million       some of the jobs
"""
import sys
import time

import residents
import sheet
import words

JOBS = {"words": words.fill, "million": words.million,
        "plans": lambda s: (residents.fill(s, "plans", notices=("none", "concert", "lantern")), residents.fill(s, "plans", range(0, 125, 5), ("busan",))),
        "turned": lambda s: residents.fill(s, "turned")}

if __name__ == "__main__":
    model, path, *jobs = sys.argv[1:]
    s = sheet.Sheet(model)
    for job in jobs or JOBS:
        JOBS[job](s)
    print(len(s.packs), "texts,", s.size(), "tokens,", len(s.want), "answers to read", flush=True)
    start = time.time()
    s.run(path)
    print(f"took {time.time() - start:.0f} s")
