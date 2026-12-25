"""A question sheet for an open language model. Every answer is read as a whole distribution, not as one sampled text.

``number`` asks for a whole number. The digits are single tokens, so every possible first and second digit is written as a
leaf of the tree and the probability of each number up to 100 or 999 follows from one pass. ``choice`` asks for one of a few
words. ``mass`` says which share of the probability kept to the asked form; the rest is dropped.
"""
import json

import numpy as np

import openlm as o

T = o.Tokens()
DIGIT = [T(str(d))[0] for d in range(10)]
END = 106
COMMA = T("1,000")[1]
assert T.text([COMMA]) == "," and T("12,000")[:3] == [DIGIT[1], DIGIT[2], COMMA]


def beginnings(*words):
    """First tokens of words that take several tokens."""
    return sorted({T(s + w)[0] for w in words for s in ("", " ")})


class Sheet:
    def __init__(self, model):
        self.model = model
        think = [100] + T("thought\n") + [101] if model in o.MODELS and o.MODELS[model][5] else []
        self.turn = [END] + T("\n") + [105] + T("model\n") + think
        self.common = [2, 105] + T("user\n")
        self.packs, self.want, self.asked = [], [], []

    def pack(self, text):
        self.packs.append(o.Pack(T(text)))
        return self.packs[-1]

    def say(self, text, after=0):
        return self.packs[-1].say(T(text), after)

    def _row(self, node):
        self.want.append((len(self.packs) - 1, self.packs[-1].last(node)))
        return len(self.want) - 1

    def number(self, key, text, after=0, upto=100, ends=(END,)):
        """ends: tokens that may close the number. A comma closes the thousands of a number of people. None: anything."""
        p = self.packs[-1]
        n = p.say(T(text) + self.turn, after)
        rows = [self._row(n)]
        for d in range(10):
            m = p.say([DIGIT[d]], n)
            rows.append(self._row(m))
            if upto > 100:
                for e in range(10):
                    rows.append(self._row(p.say([DIGIT[e]], m)))
            elif d == 1:
                ten = p.say([DIGIT[0]], m)
        if upto <= 100:
            rows.append(self._row(ten))
        self.asked.append((key, "number", (upto, ends), rows))

    def choice(self, key, text, words, after=0):
        """words: {name: token ids}"""
        n = self.packs[-1].say(T(text) + self.turn, after)
        self.asked.append((key, "choice", words, [self._row(n)]))

    def size(self):
        return sum(len(p.tokens) for p in self.packs)

    def show(self, i=0):
        return T.text(self.common + self.packs[i].tokens)

    def run(self, path, passes=1):
        """Answers every question and writes them down: path.npz with one row of probabilities per question."""
        ids = sorted(set(DIGIT) | {END, COMMA} | {t for a in self.asked if a[1] == "choice" for w in a[2].values() for t in w})
        z = np.empty((len(self.want), len(ids)), np.float32)
        bounds = np.linspace(0, len(self.packs), passes + 1).astype(int)
        pack = np.array([w[0] for w in self.want])
        for a, b in zip(bounds[:-1], bounds[1:]):
            rows = np.flatnonzero((pack >= a) & (pack < b))
            z[rows] = o.ask(self.model, self.common, self.packs[a:b], [(self.want[r][0] - a, self.want[r][1]) for r in rows], ids=ids,
                            log=lambda s: print(s, flush=True))
        at = {t: i for i, t in enumerate(ids)}
        D, Z = [at[t] for t in DIGIT], np.exp(z.astype(np.float64))
        out = {}
        for key, kind, arg, rows in self.asked:
            if kind == "choice":
                v = np.array([Z[rows[0], [at[t] for t in w]].sum() for w in arg.values()])
                out.setdefault(kind, []).append((key, v))
                continue
            upto, ends = arg
            close = lambda rows: 1 - Z[rows][..., D].sum(-1) if ends is None else sum(Z[rows][..., at[t]] for t in ends)
            if upto <= 100:
                v = np.zeros(101)
                first, after = Z[rows[0], D], Z[rows[1:11]]
                v[:10] = first * close(rows[1:11])
                v[10:100] = (first[1:, None] * after[1:, D]).ravel()
                more = Z[rows[11], D[0]]                        # "10" may go on to "100"
                v[100], v[10] = v[10] * more, v[10] * (1 - more)
            else:
                v = np.zeros(1000)
                first = Z[rows[0], D]
                grid = np.array(rows[1:]).reshape(10, 11)
                one, two = Z[grid[:, 0]], Z[grid[:, 1:]]
                v[:10] = first * close(grid[:, 0])
                tens = first[:, None] * one[:, D]
                v[10:100] = (tens * close(grid[:, 1:]))[1:].ravel()
                v[100:] = (tens[:, :, None] * two[:, :, D])[1:].ravel()
            out.setdefault(kind if kind == "choice" else f"number{len(v)}", []).append((key, v))
        np.savez_compressed(path, **{k: np.array([v for _, v in r]) if len({len(v) for _, v in r}) == 1 else
                                     np.array([np.pad(v, (0, 8 - len(v))) for _, v in r]) for k, r in out.items()},
                            **{"keys_" + k: np.array([json.dumps(key, ensure_ascii=False) for key, _ in r]) for k, r in out.items()})
        return out


def load(path):
    """{kind: {key: probabilities}}; keys are tuples."""
    d = np.load(path)
    return {k: {tuple(json.loads(j)): v for j, v in zip(d["keys_" + k], d[k])} for k in d.files if not k.startswith("keys_")}


def mean(v):
    return float((v * np.arange(len(v))).sum() / v.sum())


def quantile(v, q):
    c = np.cumsum(v) / v.sum()
    return float(np.searchsorted(c, q))
