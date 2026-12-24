"""Listens to the card's song and writes down when each cat has something to play.

    python tools/score.py <the song>

The song keeps a steady beat, so everything is written as a count of small steps, an eighth of a
second each, from its first beat. What is written goes to src/cats/score.ts. For another song, set
BEAT and FIRST to its own, and END to where it should start again.
"""

import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import median_filter
from scipy.signal import butter, sosfiltfilt, stft

BEAT = 0.5  # seconds from one beat to the next
FIRST = 0.273  # when the first beat falls
END = 91.0  # a whole number of beats, so the beat runs on when the song starts again
STEP = BEAT / 4
RATE = 44100
LEFT, RIGHT = 1, 2

raw = subprocess.run(
    ["ffmpeg", "-v", "error", "-i", sys.argv[1], "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"],
    capture_output=True, check=True).stdout
song = np.frombuffer(raw, np.float32)
steps = int((min(END, len(song) / RATE) - FIRST) / STEP) - 1


def jumps(low, high):
    """How much louder that band gets at each step, in decibels, and how loud it is then."""
    band = sosfiltfilt(butter(4, [low, high], "bandpass", fs=RATE, output="sos"), song) ** 2
    total = np.concatenate([[0], np.cumsum(band)])

    def level(start, end):
        a, b = max(0, int(start * RATE)), max(1, int(end * RATE))
        return np.sqrt((total[b] - total[a]) / (b - a)) + 1e-5

    at = [FIRST + step * STEP for step in range(steps)]
    loud = np.array([level(t + 0.004, t + 0.05) for t in at])
    before = np.array([level(t - 0.05, t - 0.012) for t in at])
    return 20 * np.log10(loud / before), loud


def struck(low, high, rise):
    up, loud = jumps(low, high)
    # A step counts if the band leaps there, and is not faint beside the strokes around it.
    return [s for s in range(steps) if up[s] > rise and loud[s] > 0.22 * np.percentile(loud[max(0, s - 32):s + 33], 90)]


def drums():
    hits, last = [], RIGHT
    for step in struck(40, 300, 7):
        if step % 4 == 0:
            # The boom is on the big drum, on the left, and the clap that answers it on the small one.
            paw = LEFT if step % 8 == 0 else RIGHT
        else:
            paw = LEFT + RIGHT - last
        hits.append((step, paw))
        last = paw
    return hits


def shaker():
    return struck(6000, 15000, 3)


def tune():
    """The melody, as (step, how many steps it is held)."""
    rate, hop = 22050, 110
    half = song[::2] if len(song) % 2 == 0 else song[:-1:2]
    f, _, z = stft(half, rate, nperseg=1536, noverlap=1536 - hop, nfft=4096)
    m = np.abs(z)
    # Drums are short and wide. What lasts is the voice.
    lasting = median_filter(m[:, ::2], size=(1, 11)).repeat(2, axis=1)[:, :m.shape[1]]
    m = np.minimum(m, lasting * 1.5)
    pitches = np.arange(62, 85)
    power = np.zeros((len(pitches), m.shape[1]))
    for row, pitch in enumerate(pitches):
        base = 440 * 2 ** ((pitch - 69) / 12)
        for multiple, share in ((1, 1), (2, 0.8), (3, 0.6), (4, 0.5)):
            near = (f > base * multiple * 0.985) & (f < base * multiple * 1.015)
            power[row] += share * np.log1p(80 * m[near].max(0))

    def heard(start, end):
        return power[:, max(0, int(start * rate / hop)):max(1, int(end * rate / hop))].mean(1)

    notes = []  # [step, pitch, how long]
    for step in range(steps):
        t = FIRST + step * STEP
        now = heard(t + 0.035, t + 0.11)
        up = now - heard(t - 0.05, t - 0.005)
        top = int(np.argmax(now))
        if not notes:
            if up[top] > 0.45:
                notes.append([step, top, 1])
            continue
        last = notes[-1]
        since = step - last[0]
        leap = abs(top - last[1])
        # The voice slides up into some notes. That is one note, not two.
        slide = since == 1 and leap <= 2
        if up[top] > 0.45 and not slide and (leap >= 1 or since >= 2):
            notes.append([step, top, 1])
        elif slide and leap:
            last[1] = top
            last[2] = 2
        elif top == last[1] and last[2] == since:
            last[2] = since + 1
    return [(step, held) for step, _, held in notes]


def listed(rows, each):
    out, line = [], " "
    for row in rows:
        word = f" {each(row)},"
        if len(line) + len(word) > 110:
            out.append(line)
            line = " "
        line += word
    return "\n".join([*out, line])


beats, melody, shakes = drums(), tune(), shaker()
Path(__file__).parent.parent.joinpath("src", "cats", "score.ts").write_text(
    f"""// What each cat plays, and when. Written by tools/score.py, which listens to the song.

// Seconds from one beat to the next, when the first one falls, and where the song starts again. That
// is a whole number of beats from its start, so the beat runs on.
export const BEAT = {BEAT};
export const FIRST = {FIRST};
export const END = {END};

// The steps everything below is counted in, to a beat.
export const STEPS = 4;

// The drums: the step, and which paw, 1 for the one on the left and 2 for the one on the right.
export const DRUMS: [step: number, paw: number][] = [
{listed(beats, lambda hit: f"[{hit[0]}, {hit[1]}]")}
];

// The melody: the step, and for how many the note is held.
export const TUNE: [step: number, held: number][] = [
{listed(melody, lambda note: f"[{note[0]}, {note[1]}]")}
];

// The jingles of the tambourine.
export const SHAKES: number[] = [
{listed(shakes, str)}
];
""", encoding="utf-8", newline="\n")

print(f"{len(beats)} drum strokes, {len(melody)} notes, {len(shakes)} jingles, in {steps} steps")
for name, rows in (("drums", {s: "xLR"[p] for s, p in beats}), ("tune", {s: str(min(h, 9)) for s, h in melody}), ("shaker", {s: "x" for s in shakes})):
    print(name)
    for bar in range(0, steps, 64):
        print(f"  {FIRST + bar * STEP:6.2f} " + " ".join("".join(rows.get(s, ".") for s in range(b, b + 16)) for b in range(bar, bar + 64, 16)))
