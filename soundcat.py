
from pathlib import Path
from pydub import AudioSegment
from pydub.silence import detect_nonsilent

INPUT = Path("jackmcbrezel-push-object-over-table-113518.mp3")
OUTPUT = Path("separated_sounds")
OUTPUT.mkdir(exist_ok=True)

# Detection settings
SILENCE_THRESHOLD = -38  # dBFS
MIN_SILENCE = 120        # milliseconds
PADDING = 30             # milliseconds

audio = AudioSegment.from_file(INPUT)

# Detect all sound regions
segments = detect_nonsilent(
    audio,
    min_silence_len=MIN_SILENCE,
    silence_thresh=SILENCE_THRESHOLD,
    seek_step=1
)

for index, (start, end) in enumerate(segments, 1):

    # Preserve a small amount around each sound
    start = max(0, start - PADDING)
    end = min(len(audio), end + PADDING)

    sound = audio[start:end]

    filename = OUTPUT / f"jackmcbrezel_sound_{index:03}.wav"
    sound.export(filename, format="wav")

    print(f"Saved: {filename} | {start} - {end} ms")

print(f"\nFinished! Extracted {len(segments)} sounds.")
