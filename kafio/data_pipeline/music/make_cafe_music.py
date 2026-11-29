"""
Compose Kafio's original background music (v2): lo-fi / neo-soul cafe phrases, all in D major at 76 BPM.
The app shuffles them into a new order every session and plays them GAPLESS: each file is
8 bars of music followed by a reverb TAIL; the app starts the next phrase exactly when the
tail begins (end of bar 8), so the tail overlaps the next downbeat — one continuous song.

Everything is synthesised here (FM electric piano, pad, bass, brushed drums, reverb, tape warmth,
vinyl) — no samples, no third-party audio, so the music is 100% Kafio's own.

Output: ../../app/assets/music/phrase-XX.mp3  (mono, 32 kHz, 80 kbps)
Run:    python make_cafe_music.py
Needs:  numpy, scipy, lameenc  (pip install lameenc)

Keep TAIL_S in sync with TAIL_S in app/src/lib/music.tsx.
"""
from pathlib import Path

import lameenc
import numpy as np
from scipy.signal import butter, fftconvolve, lfilter

SR = 32000
BPM = 76
BEAT = 60 / BPM
BAR = 4 * BEAT
BARS = 8                 # music part ≈ 25.3 s
TAIL_S = 2.0             # reverb tail appended after bar 8 (overlaps the next phrase)
N_PHRASES = 12
OUT = Path(__file__).resolve().parents[2] / "app" / "assets" / "music"

# Neo-soul voicings in D major (MIDI), mid register, no low mud. Root is listed separately for the bass.
CHORDS = {
    "Dmaj9": (50, [57, 61, 64, 66]),    # A C# E F#
    "Bm9": (47, [57, 61, 62, 66]),      # A C# D F#
    "Em9": (52, [55, 59, 62, 66]),      # G B D F#
    "A13sus": (45, [55, 59, 62, 66]),   # G B D F# over A
    "Gmaj9": (43, [57, 59, 62, 66]),    # A B D F#
    "F#m7": (42, [57, 61, 64, 66]),     # A C# E F#  (over F#)
    "Em11": (52, [55, 57, 62, 66]),     # G A D F#
    "A7": (45, [55, 61, 64, 67]),       # G C# E G
    "Gmaj7#11": (43, [54, 59, 61, 66]), # F# B C# F#
    "D6/9": (50, [57, 59, 64, 66]),     # A B E F#
}
PROGRESSIONS = [  # 4 chords, each held 2 bars
    ["Dmaj9", "Bm9", "Em9", "A13sus"],
    ["Gmaj9", "F#m7", "Em11", "A7"],
    ["Dmaj9", "Gmaj7#11", "Em9", "A13sus"],
    ["Bm9", "Gmaj9", "D6/9", "A13sus"],
    ["Em9", "A13sus", "Dmaj9", "Bm9"],
    ["Gmaj9", "A7", "F#m7", "Bm9"],
]
SCALE = [62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81]  # D major, melody register
RHYTHMS = [  # melodic rhythm cells over 2 bars, in eighth-note steps (0..15)
    [0, 3, 4, 6, 10], [1, 2, 4, 7, 9, 12], [0, 2, 3, 6, 8, 11], [2, 4, 5, 8, 12, 14], [0, 4, 6, 7, 10, 13],
]


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def adsr(n, a=0.005, d1=0.35, d2=2.5, mix=0.55):
    t = np.arange(n) / SR
    att = np.clip(t / a, 0, 1)
    return att * (mix * np.exp(-t / d1) + (1 - mix) * np.exp(-t / d2))


def fm_epiano(m, dur, vel):
    """DX-style electric piano: 1:1 FM body with decaying index (brighter when louder) + 14:1 tine,
    two slightly detuned voices for warmth."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = hz(m)
    out = np.zeros(n)
    for det in (-0.0015, 0.0015):
        fc = f * (1 + det)
        idx = (0.6 + 2.4 * vel) * np.exp(-t / 0.35) + 0.25
        body = np.sin(2 * np.pi * fc * t + idx * np.sin(2 * np.pi * fc * t))
        tine = 0.18 * vel * np.sin(2 * np.pi * fc * t + 1.2 * np.sin(2 * np.pi * 14 * fc * t)) * np.exp(-t / 0.05)
        out += body + tine
    trem = 1 + 0.05 * np.sin(2 * np.pi * 4.2 * t)
    return 0.5 * vel * out * trem * adsr(n)


def pad(notes, dur):
    """Very soft warm pad: a few harmonics, slow attack/release."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for m in notes:
        f = hz(m)
        for h, a in ((1, 1.0), (2, 0.35), (3, 0.15)):
            out += a * np.sin(2 * np.pi * f * h * t + 0.3 * np.sin(2 * np.pi * 0.3 * t))
    env = np.minimum(np.clip(t / 1.2, 0, 1), np.clip((dur - t) / 1.0, 0, 1))
    return out * env / len(notes)


def bass(m, dur, vel):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = hz(m)
    tone = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t) + 0.08 * np.sin(2 * np.pi * 3 * f * t)
    env = np.clip(t / 0.015, 0, 1) * np.exp(-t / 1.1) * np.clip((dur - t) / 0.05, 0, 1)
    return vel * tone * env


def kick(vel=0.5):
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    f = 70 * np.exp(-t / 0.04) + 42
    return vel * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.13) * np.clip(t / 0.003, 0, 1)


def snare(rng, vel=0.25):
    """Lazy brushed snare: band-passed noise swish + tiny body."""
    n = int(0.28 * SR)
    t = np.arange(n) / SR
    b, a = butter(2, [900 / (SR / 2), 6000 / (SR / 2)], btype="band")
    noise = lfilter(b, a, rng.standard_normal(n)) * np.exp(-t / 0.09) * np.clip(t / 0.01, 0, 1)
    body = 0.4 * np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.04)
    return vel * (noise + body)


def hat(rng, vel=0.06):
    n = int(0.07 * SR)
    t = np.arange(n) / SR
    b, a = butter(2, 7000 / (SR / 2), btype="high")
    return vel * lfilter(b, a, rng.standard_normal(n)) * np.exp(-t / 0.02)


def room_ir(seconds=2.2, seed=7):
    """Synthetic room impulse response: decaying filtered noise (soft, dark)."""
    rng = np.random.default_rng(seed)
    n = int(seconds * SR)
    t = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-t / 0.55)
    b, a = butter(1, 3500 / (SR / 2), btype="low")
    ir = lfilter(b, a, ir)
    ir[: int(0.012 * SR)] = 0  # pre-delay
    return ir / np.sqrt(np.sum(ir**2))


IR = room_ir()


def place(buf, sig, start):
    i = max(0, int(round(start * SR)))
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i]


def melody(rng, prog):
    """Motif-based melody: a 2-bar motif, repeated with variation, ending on a chord tone."""
    cell = RHYTHMS[int(rng.integers(len(RHYTHMS)))]
    start = int(rng.integers(2, 6))
    motif = []
    deg = start
    for _ in cell:  # mostly stepwise, occasional leap
        deg = int(np.clip(deg + rng.choice([-2, -1, -1, 1, 1, 2, 3]), 0, len(SCALE) - 1))
        motif.append(deg)
    notes = []  # (bar_offset_steps, midi, length_steps)
    for rep in range(4):  # 4 × 2 bars
        degs = list(motif)
        if rep in (1, 3):  # variation: shift a couple of notes
            for k in rng.choice(len(degs), size=min(2, len(degs)), replace=False):
                degs[k] = int(np.clip(degs[k] + rng.choice([-1, 1, 2]), 0, len(SCALE) - 1))
        if rep == 3:  # cadence: land on D or F# (root / 3rd) and hold
            degs[-1] = int(rng.choice([0, 2, 7]))
        chord_root, chord = CHORDS[prog[rep]]
        for k, (step, d) in enumerate(zip(cell, degs)):
            m = SCALE[d]
            # nudge to nearest chord tone on strong steps for consonance
            if step % 4 == 0:
                tones = [c + 12 * o for c in chord for o in (0, 1)]
                m = min(tones, key=lambda x: abs(x - m))
            nxt = cell[k + 1] if k + 1 < len(cell) else 16
            length = (nxt - step) if not (rep == 3 and k == len(cell) - 1) else 8
            notes.append((rep * 16 + step, m, length))
    return notes


def phrase(idx):
    rng = np.random.default_rng(2000 + idx)
    total = BARS * BAR + TAIL_S
    dry = np.zeros(int(total * SR))
    prog = PROGRESSIONS[idx % len(PROGRESSIONS)]
    if idx >= len(PROGRESSIONS):
        k = int(rng.integers(1, 4))
        prog = prog[k:] + prog[:k]
    swing = BEAT / 2 * 0.22
    eighth = BEAT / 2
    drums_from = int(rng.choice([0, 0, 2]))  # some phrases ease in without drums
    light = idx % 4 == 3                     # some phrases are keys + bass only

    def hum():
        return rng.normal(0, 0.006)  # human timing

    for c, name in enumerate(prog):
        root, voicing = CHORDS[name]
        t0 = c * 2 * BAR
        # pad under everything (very quiet)
        place(dry, 0.05 * pad(voicing, 2 * BAR + 0.8), t0)
        for b in range(2):
            tb = t0 + b * BAR
            # keys: rolled chord on 1, soft re-voice on the "and" of 2 or 3
            for k, m in enumerate(voicing):
                place(dry, fm_epiano(m, BAR + 1.0, 0.22 + 0.04 * rng.random()), tb + k * 0.018 + hum())
            hit = int(rng.choice([3, 5]))
            for k, m in enumerate(voicing[1:]):
                place(dry, fm_epiano(m, BEAT * 1.6, 0.12), tb + hit * eighth + swing + k * 0.012 + hum())
            # bass: root on 1, approach note into next bar
            place(dry, bass(root, BEAT * 2.6, 0.5), tb + hum())
            place(dry, bass(root + int(rng.choice([7, 12, 0])), BEAT * 0.9, 0.32), tb + 2.5 * BEAT + swing + hum())
            # drums
            bar_i = c * 2 + b
            if not light and bar_i >= drums_from:
                place(dry, kick(0.55), tb)
                place(dry, kick(0.35), tb + 2.5 * BEAT + swing)
                place(dry, snare(rng, 0.22), tb + BEAT + 0.012)
                place(dry, snare(rng, 0.22), tb + 3 * BEAT + 0.012)
                for e in range(8):
                    place(dry, hat(rng, 0.05 if e % 2 else 0.075), tb + e * eighth + (swing if e % 2 else 0) + hum())

    if not light:
        for step, m, length in melody(rng, prog):
            start = step * eighth + (swing if step % 2 else 0) + hum()
            place(dry, fm_epiano(m, length * eighth + 0.6, 0.30 + 0.06 * rng.random()), start)

    # mix: room reverb, tape warmth, gentle EQ, vinyl
    wet = fftconvolve(dry, IR)[: len(dry)]
    mix = dry + 0.32 * wet
    mix = np.tanh(1.6 * mix / (np.max(np.abs(mix)) + 1e-9)) / np.tanh(1.6)
    b, a = butter(2, 6500 / (SR / 2), btype="low")
    mix = lfilter(b, a, mix)
    b, a = butter(1, 45 / (SR / 2), btype="high")
    mix = lfilter(b, a, mix)
    crackle = (rng.random(len(mix)) < 0.0004) * rng.standard_normal(len(mix)) * 0.025
    mix = mix + crackle + rng.standard_normal(len(mix)) * 0.0012

    # edges: tiny fade-in; the tail fades out over TAIL_S so it blends under the next phrase
    fi = int(0.008 * SR)
    mix[:fi] *= np.linspace(0, 1, fi)
    tail_start = int(BARS * BAR * SR)
    tail = len(mix) - tail_start
    mix[tail_start:] *= np.linspace(1, 0, tail) ** 1.5
    return mix / (np.max(np.abs(mix)) + 1e-9) * 0.8


def to_mp3(x, path):
    enc = lameenc.Encoder()
    enc.set_bit_rate(80)
    enc.set_in_sample_rate(SR)
    enc.set_channels(1)
    enc.set_quality(2)
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    path.write_bytes(enc.encode(pcm) + enc.flush())


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("phrase-*.mp3"):
        old.unlink()
    total = 0
    for i in range(N_PHRASES):
        p = OUT / f"phrase-{i + 1:02d}.mp3"
        to_mp3(phrase(i), p)
        total += p.stat().st_size
    print(f"Wrote {N_PHRASES} phrases ({BARS * BAR:.1f} s music + {TAIL_S} s tail each, "
          f"{N_PHRASES * BARS * BAR / 60:.1f} min of music, {total / 1024:.0f} KB) to {OUT}")


if __name__ == "__main__":
    main()
