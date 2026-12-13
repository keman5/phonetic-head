# Local English demonstration audio

222 mono 16-bit PCM WAV files: 44 phonemes, 26 letter names, one alphabet
and 40 lesson recordings per voice slot. Both slots share the 44 isolated
phoneme recordings. Playback is offline.

## Letter names and connected speech (114 files)

`interactive-lab/build.sh natural` runs `generate-natural-audio.py`
with Kokoro v1.0, kokoro-onnx 0.6.1 and the British voices bf_emma / bm_george.
Generation speed is 0.9; no reverb, echo or post-generation time stretching
is applied. Files are resampled to 22050 Hz mono PCM with short silent margins.
Alphabet intervals correspond exactly to the individual letter recordings.

The script verifies model checksums and stages all output before replacing
assets. The manifests record each file's engine, voice, duration and SHA256.
Word boundaries use the model duration output. Within-word phoneme poses
are proportional teaching guides, not measured phoneme or forced alignment.
Short utterance quality and accent still require a teacher's listening review.

Kokoro model (Apache-2.0): https://huggingface.co/hexgrad/Kokoro-82M
ONNX export and wrapper (MIT): https://github.com/thewh1teagle/kokoro-onnx
Fixed model/voice release: https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.1

## Isolated phonemes (108 files including lesson sounds)

The supplied `phoneme_audio-main` archive attributes its isolation recordings
to [Oxford Dictionary](https://oalecd10.cp.com.cn/#/desktop/dict). The 44 files
are converted to 22,050 Hz mono PCM at the original speed. Single-sound lessons
reuse their library recordings. The archive does not include a redistribution license.

Run the import from `interactive-lab` with ffmpeg installed:

```sh
bash build.sh import-phonemes /path/to/phoneme_audio-main/audio
```

The `all` build mode recreates the legacy synthetic library. Rerun the import
after that mode to restore the dictionary recordings.

At runtime 1× means the original file speed. User-selected slow playback
preserves pitch but can still introduce browser time-stretch artifacts.
Audio-clock synchronization does not certify anatomical or pronunciation accuracy.

Isolated phonemes use gain only to raise quiet peaks to -6 dBFS, retaining
the original samples' timing and silence. Louder recordings are unchanged.
Run `bash build.sh volume` from `interactive-lab` to normalize existing
phonemes, synchronize course sound recordings, and update manifest hashes.
This operation is idempotent and does not regenerate neural speech.
