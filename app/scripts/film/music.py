"""The film's earlier score, written by this code alone. No longer used: since 10 December 2026 the film plays a
ready-made piece (MUSIC.txt and bed.sh beside this file). Kept for the record; running it overwrites <work>/music.wav.

Light music for the story film, made by this code alone: no samples, no recording, nobody else's rights.

A warm held chord, a soft electric piano in broken chords and a small bell melody, in D major, about 70 beats
a minute. Five rounds of eight bars, then one last chord that rings while the film's last picture fades.

    python scripts/film/music.py <work folder>

Reads <work>/film.json for the film's length (assemble once first), writes <work>/music.wav. assemble.mjs lays
it under the voice. To use other music, put your own file there as music.wav (or music.mp3) and assemble again.
"""
import json
import os
import sys

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000
work = sys.argv[1]
seconds = json.load(open(os.path.join(work, "film.json"), encoding="utf-8"))["seconds"]

START = 0.25  # the first note, just after the film's first frame
RING = 5.5  # how long the last chord rings
ROUNDS, BARS = 5, 8
bar = (seconds - START - RING) / (ROUNDS * BARS)
beat = bar / 4
rng = np.random.default_rng(7)
total = int((seconds + 1.0) * SR)
dry = {name: np.zeros((total, 2)) for name in ("pad", "keys", "bell", "bass")}


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def rise(n, k):
    """One over n samples, coming up over the first k."""
    k = max(1, min(k, n))
    e = np.ones(n)
    e[:k] = 0.5 - 0.5 * np.cos(np.pi * np.arange(k) / k)
    return e


def put(track, t, mono, pan=0.0):
    i = int(round(t * SR))
    if i < 0 or i >= total:
        return
    mono = mono[: total - i]
    a = (pan + 1) * np.pi / 4
    dry[track][i : i + len(mono), 0] += mono * np.cos(a)
    dry[track][i : i + len(mono), 1] += mono * np.sin(a)


def keys(midi, vel, dur=3.4):
    """A soft electric piano: one sine bent by another, whose pull dies away within a moment."""
    f = hz(midi)
    t = np.arange(int(dur * SR)) / SR
    tau = 1.5 * (261.6 / f) ** 0.35
    pull = (0.5 + 0.8 * vel) * np.exp(-t / 0.3)
    y = np.sin(2 * np.pi * f * t + pull * np.sin(2 * np.pi * f * t))
    y += 0.1 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / (0.5 * tau))
    y *= np.exp(-t / tau) * rise(len(t), int(0.007 * SR))
    y[-2400:] *= np.linspace(1, 0, 2400)
    return y * vel


def bell(midi, vel, dur=4.6):
    """A small glass bell, as in a music box."""
    f = hz(midi)
    t = np.arange(int(dur * SR)) / SR
    tau = 1.9 * (523.3 / f) ** 0.4
    y = np.sin(2 * np.pi * f * t) * np.exp(-t / tau)
    y += 0.2 * np.sin(2 * np.pi * 2.0 * f * t) * np.exp(-t / (0.45 * tau))
    y += 0.06 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t / (0.22 * tau))
    y += 0.025 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t / (0.08 * tau))
    y *= rise(len(t), int(0.005 * SR))
    y[-2400:] *= np.linspace(1, 0, 2400)
    return y * vel


def low(midi, dur):
    """The ground note: a sine with a little of its octave, so that a small loudspeaker still carries it."""
    f = hz(midi)
    n = int((dur + 0.7) * SR)
    t = np.arange(n) / SR
    y = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) + 0.1 * np.sin(2 * np.pi * 3 * f * t)
    env = rise(n, int(0.3 * SR)) * np.exp(-t / (dur * 1.1))
    tail = int(0.7 * SR)
    env[-tail:] *= np.linspace(1, 0, tail)
    return y * env


def pad(t0, notes, dur):
    """A held chord of slightly mistuned sines, each ear with its own, coming and going slowly."""
    out = 2.8
    n = int((dur + out) * SR)
    t = np.arange(n) / SR
    env = rise(n, int(1.5 * SR)).copy()
    tail = int(out * SR)
    env[-tail:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(tail) / tail)
    i = int(round(t0 * SR))
    for ear in (0, 1):
        y = np.zeros(n)
        for midi in notes:
            f = hz(midi)
            for cents in (-6, 0, 7):
                bend = 2 ** ((cents + rng.uniform(-2, 2) + (2 if ear else -2)) / 1200)
                y += np.sin(2 * np.pi * f * bend * t + rng.uniform(0, 2 * np.pi))
            breath = 0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * t + rng.uniform(0, 2 * np.pi))
            y += 0.16 * np.sin(2 * np.pi * 2 * f * t + rng.uniform(0, 2 * np.pi)) * breath
        y *= env * (0.9 + 0.1 * np.sin(2 * np.pi * 0.07 * t + ear))
        part = y[: total - i]
        dry["pad"][i : i + len(part), ear] += part / len(notes)


# Each bar's chord, low to high: the piano breaks it, the pad holds it an octave lower.
CHORD = [
    [62, 69, 74, 78],  # D
    [64, 69, 73, 76],  # A over C sharp
    [62, 66, 71, 74],  # B minor
    [62, 67, 71, 74],  # G
    [62, 66, 69, 74],  # D over F sharp
    [64, 67, 71, 74],  # E minor seventh
    [62, 67, 71, 79],  # G
    [64, 69, 74, 76],  # A with its fourth held; the fourth falls to the third halfway through the bar
]
GROUND = [38, 49, 47, 43, 42, 40, 43, 45]
FULL = ([0, 1, 2, 1, 3, 1, 2, 1], [0, 2, 1, 2, 3, 2, 1, 2])  # eight notes to the bar
SPARSE = [0, 2, 3, 1]  # four notes to the bar
WEIGHT = [0.95, 0.52, 0.7, 0.5, 0.84, 0.5, 0.68, 0.48]
# The melody: (beat in the bar, note). Every note belongs to its bar's chord.
TUNE_A = [[(0, 78), (2, 81)], [(0, 76), (3, 73)], [(0, 74), (2, 78)], [(0, 71), (3, 74)], [(0, 81), (2, 78)], [(0, 79), (3, 76)], [(0, 74), (2, 71)], [(0, 74), (2, 73)]]
TUNE_B = [[(0, 81), (1.5, 78), (2, 74)], [(0, 76), (2, 81)], [(0, 78), (1.5, 74), (2, 71)], [(0, 74), (2, 79)], [(0, 78), (2, 81), (3, 86)], [(0, 83), (3, 79)], [(0, 79), (2, 74)], [(0, 76), (2, 73)]]


def chord_at(b, half):
    notes = list(CHORD[b])
    if b == 7 and half:
        notes[2] = 73
    return notes


for r in range(ROUNDS):
    for b in range(BARS):
        t0 = START + (r * BARS + b) * bar
        # the pad
        if b == 7:
            pad(t0, [n - 12 for n in chord_at(b, False)], bar / 2)
            pad(t0 + bar / 2, [n - 12 for n in chord_at(b, True)], bar / 2)
        else:
            pad(t0, [n - 12 for n in CHORD[b]], bar)
        # the ground note, from the second round on
        if r >= 1:
            put("bass", t0, low(GROUND[b], bar))
        # the piano: four notes to the bar in the first and the last round, eight in between
        if r in (0, ROUNDS - 1):
            for k, which in enumerate(SPARSE):
                at = t0 + k * beat + rng.uniform(-0.006, 0.006)
                put("keys", at, keys(chord_at(b, k >= 2)[which], (0.9 if k == 0 else 0.62) * rng.uniform(0.9, 1.08)), pan=rng.choice((-0.28, 0.28)))
        else:
            figure = FULL[(r + b) % 2]
            for k, which in enumerate(figure):
                at = t0 + k * beat / 2 + rng.uniform(-0.007, 0.007)
                put("keys", at, keys(chord_at(b, k >= 4)[which], WEIGHT[k] * rng.uniform(0.9, 1.08)), pan=(-0.3 if k % 2 == 0 else 0.3) + rng.uniform(-0.08, 0.08))
        # the bell: one tune in the third round, its answer in the fourth, the first tune's close in the last
        tune = TUNE_A if r == 2 else TUNE_B if r == 3 else TUNE_A if (r == ROUNDS - 1 and b >= 4) else None
        if tune:
            soft = 0.72 if r == ROUNDS - 1 else 1.0
            for at_beat, note in tune[b]:
                put("bell", t0 + at_beat * beat + rng.uniform(-0.008, 0.008), bell(note, soft * rng.uniform(0.82, 1.0)), pan=0.12)

# the last chord: home, rolled upward, left to ring
end = START + ROUNDS * BARS * bar
pad(end, [50, 57, 62, 66], max(0.5, RING - 2.8))
put("bass", end, low(38, RING))
for k, note in enumerate([62, 69, 74, 78, 81]):
    put("keys", end + k * 0.17, keys(note, 0.8 - 0.06 * k, dur=5.0), pan=-0.3 + 0.15 * k)
put("bell", end + 5 * 0.17, bell(86, 0.6), pan=0.12)


def loud(x):
    heard = x[np.abs(x).max(axis=1) > 1e-4]
    return 20 * np.log10(np.sqrt(np.mean(heard**2)) + 1e-12) if len(heard) else -120.0


def at_level(x, db):
    return x * 10 ** ((db - loud(x)) / 20)


def room(length=3.2, rt60=2.6, seed=1):
    """The sound of a large soft room: filtered noise dying away, one for each ear."""
    r = np.random.default_rng(seed)
    n = int(length * SR)
    t = np.arange(n) / SR
    noise = sosfilt(butter(2, [300, 6000], btype="band", fs=SR, output="sos"), r.standard_normal(n))
    ir = noise * np.exp(-6.91 * t / rt60)
    onset = int(0.02 * SR)
    ir[:onset] *= np.linspace(0, 1, onset)
    return ir / np.sqrt(np.sum(ir**2))


parts = {"pad": at_level(dry["pad"], -27.0), "keys": at_level(dry["keys"], -24.5), "bell": at_level(dry["bell"], -27.5), "bass": at_level(dry["bass"], -31.0)}
plain = sum(parts.values())
send = 0.5 * parts["pad"] + 0.9 * parts["keys"] + 1.0 * parts["bell"]
wet = np.stack([fftconvolve(send[:, ear], room(seed=ear + 1))[:total] for ear in (0, 1)], axis=1)
mix = plain + at_level(wet, loud(plain) - 6.5)
mix = sosfilt(butter(2, 45, btype="high", fs=SR, output="sos"), mix, axis=0)
mix = sosfilt(butter(2, 9000, btype="low", fs=SR, output="sos"), mix, axis=0)

# the film's last three seconds take the music down with the picture
last = int(seconds * SR)
fade = int(3.0 * SR)
mix[last - fade : last] *= (0.5 + 0.5 * np.cos(np.pi * np.arange(fade) / fade))[:, None]
mix = mix[:last]
mix *= 10 ** (-6 / 20) / np.abs(mix).max()
wavfile.write(os.path.join(work, "music.wav"), SR, (mix * 32767).astype(np.int16))
print(f"music: {len(mix) / SR:.1f} s, {60 / beat:.1f} beats a minute, a bar is {bar:.3f} s, the last chord at {end:.1f} s, mean level {loud(mix):.1f} dB")
