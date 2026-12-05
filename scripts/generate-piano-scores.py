"""Regenerate [start seconds, end seconds, MIDI key, strength] for the About piano.

Run offline with basic-pitch 0.4, ONNX Runtime, soundfile and soxr.
"""

import json
from pathlib import Path

import numpy as np
import soundfile as sf
import soxr
from basic_pitch import ICASSP_2022_MODEL_PATH
from basic_pitch.constants import ANNOT_N_FRAMES, AUDIO_SAMPLE_RATE, FFT_HOP
from basic_pitch.inference import Model, window_audio_file
from basic_pitch.note_creation import output_to_notes_polyphonic


music = Path(__file__).resolve().parents[1] / "public" / "music"
scores = music / "score"
scores.mkdir(exist_ok=True)
model = Model(ICASSP_2022_MODEL_PATH)


def transcribe(track):
    samples, rate = sf.read(track, dtype="float32", always_2d=True)
    audio = soxr.resample(samples.mean(axis=1), rate, AUDIO_SAMPLE_RATE)
    # Drop the uncertain edges of each prediction. Advance by exactly the
    # retained frames so key strikes stay on the MP3 clock through the outro.
    margin = 15
    stride = (ANNOT_N_FRAMES - 2 * margin) * FFT_HOP
    padded = np.pad(audio, (margin * FFT_HOP, 0))
    frames, onsets = [], []
    for window, _ in window_audio_file(padded, stride):
        output = model.predict(window[None])
        frames.append(output["note"][0, margin:-margin])
        onsets.append(output["onset"][0, margin:-margin])

    length = len(audio) // FFT_HOP
    notes = output_to_notes_polyphonic(
        np.concatenate(frames)[:length],
        np.concatenate(onsets)[:length],
        onset_thresh=0.49,
        frame_thresh=0.3,
        min_note_len=6,
        infer_onsets=True,
        min_freq=None,
        max_freq=None,
        melodia_trick=False,
    )

    def seconds(frame):
        # On these mixes the model trails the measured attacks by about 20 ms.
        return max(0, round(frame * FFT_HOP / AUDIO_SAMPLE_RATE - 0.020, 3))

    # Ignore spurious pitches in silence at the ends of the recordings.
    return sorted(
        [seconds(start), seconds(end), int(pitch), round(float(level), 2)]
        for start, end, pitch, level in notes
        if np.mean(audio[start * FFT_HOP : end * FFT_HOP] ** 2) > 1e-6
    )


for song in ("baby_girl", "aiaiai", "3"):
    cues = transcribe(music / f"{song}.mp3")
    rows = (json.dumps(cue, separators=(",", ":")) for cue in cues)
    output_path = scores / f"{song}.json"
    output_path.write_text("[\n" + ",\n".join(rows) + "\n]\n", encoding="utf-8")
    print(f"{song}: {len(cues)} notes")
