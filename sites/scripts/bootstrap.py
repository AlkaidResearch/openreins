"""Reproduce default_rng(2027).integers and percentile CIs using stdlib only.

The paper resamples uniformly sized case clusters in publication order.
Use the same SeedSequence, PCG64 and bounded uint32 draws, reset per CI.
"""

from collections import Counter
from functools import lru_cache
from itertools import islice

B = 10000
SEED = 2027
MASK = (1 << 32) - 1


def seed_words(seed):
    def mix_hash(value, factor):
        nonlocal h
        value ^= h
        h = h * factor & MASK
        value = value * h & MASK
        return value ^ (value >> 16)

    h = 0x43B0D7E5
    pool = [mix_hash(x, 0x931E8875) for x in (seed, 0, 0, 0)]
    for src in range(4):
        for dst in range(4):
            if src != dst:
                x = mix_hash(pool[src], 0x931E8875)
                y = (0xCA01F9DD * pool[dst] - 0x4973F715 * x) & MASK
                pool[dst] = y ^ (y >> 16)
    h = 0x8B51F9DD
    words = [mix_hash(x, 0x58F38DED) for x in pool * 2]
    return [words[i] + (words[i + 1] << 32) for i in range(0, 8, 2)]


def indices(n):
    a, b, c, d = seed_words(SEED)
    inc = (((c << 64) + d) << 1) | 1
    state = (a << 64) + b + inc
    state = (state * 0x2360ED051FC65DA44385DF649FCCF645 + inc) % (1 << 128)
    while True:
        state = (state * 0x2360ED051FC65DA44385DF649FCCF645 + inc) % (1 << 128)
        rot = state >> 122
        x = (state ^ (state >> 64)) % (1 << 64)
        x = ((x >> rot) | (x << (64 - rot))) % (1 << 64)
        for word in (x & MASK, x >> 32):
            product = word * n
            if product & MASK >= (1 << 32) % n:
                yield product >> 32


@lru_cache(None)
def resamples(n):
    stream = indices(n)
    return [tuple(islice(stream, n)) for _ in range(B)]


def interval(counts, n):
    totals = sorted(sum(map(counts.__getitem__, idx)) for idx in resamples(len(counts)))

    def percentile(q):
        pos = q * (B - 1)
        i = int(pos)
        return round(100 * (totals[i] + (totals[i + 1] - totals[i]) * (pos - i)) / n, 4)

    return [percentile(0.025), percentile(0.975)]


def sign_flip(deltas):
    """Exact two-sided tail via integer signed sums (also for >22 cases)."""
    freq = Counter({0: 1})
    for d in deltas:
        freq = Counter({s + d: k for s, k in freq.items()}) + Counter(
            {s - d: k for s, k in freq.items()}
        )
    tail = sum(k for s, k in freq.items() if abs(s) >= abs(sum(deltas)))
    return tail / 2 ** len(deltas)
