"""Import the supplied Oxford Dictionary isolation recordings."""
import array
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import wave

from normalize_audio import ROOT, normalize


def main(source):
    manifests = ('manifest.json', 'curriculum-manifest.json')
    base, curriculum = (json.loads((ROOT / name).read_text()) for name in manifests)
    rate = base['sampleRate']
    assert curriculum['sampleRate'] == rate
    engine = 'Oxford Dictionary recording via phoneme_audio-main'
    catalog = base['voices']['female']['entries']
    sounds = {key: source / f"{entry['ipa']}_isolation.mp3"
              for key, entry in catalog.items() if key.startswith('ipa-')}
    missing = {key for key, path in sounds.items() if not path.is_file()}
    if missing:
        raise SystemExit(f'Missing required recordings: {", ".join(sorted(missing))}')

    with tempfile.TemporaryDirectory(prefix='.phoneme-import-', dir=ROOT) as directory:
        stage = Path(directory)
        recordings = {}
        for key, path in sounds.items():
            decoded = subprocess.check_output([
                'ffmpeg', '-v', 'error', '-xerror', '-f', 'mp3', '-i', str(path),
                '-map', '0:a:0', '-ac', '1', '-ar', str(rate), '-f', 's16le', 'pipe:1',
            ])
            samples = normalize(array.array('h', decoded))
            active = [i for i, sample in enumerate(samples) if abs(sample) > 40]
            assert len(active) > 100 and max(map(abs, samples)) < 32000, path
            assert 0.1 < len(samples) / rate < 5, path
            wav = stage / f'{key}.wav'
            with wave.open(str(wav), 'wb') as output:
                output.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
                output.writeframes(samples.tobytes())
            data = wav.read_bytes()
            recordings[key] = (data, {
                'duration': len(samples) / rate,
                'sha256': hashlib.sha256(data).hexdigest(),
                'activeDuration': (active[-1] - active[0] + 1) / rate,
                'engine': engine,
                'sourceFile': path.name,
                'sourceSha256': hashlib.sha256(path.read_bytes()).hexdigest(),
            })
            wav.unlink()

        for voice, catalog in base['voices'].items():
            voice_stage = stage / voice
            voice_stage.mkdir()
            for key, (data, metadata) in recordings.items():
                original = catalog['entries'][key]
                catalog['entries'][key] = {'ipa': original['ipa'], 'phonemes': original['phonemes'], **metadata}
                (voice_stage / f'{key}.wav').write_bytes(data)
            for key, entry in curriculum['voices'][voice]['entries'].items():
                if not key.endswith('-sound'):
                    continue
                assert len(entry['words']) == len(entry['clips']) == 1, key
                data, metadata = recordings['ipa-' + entry['clips'][0]['id']]
                entry.update(metadata)
                for segment in [*entry['words'], *entry['clips']]:
                    segment.update(start=0, end=metadata['duration'])
                (voice_stage / f'{key}.wav').write_bytes(data)

        version = hashlib.sha256(''.join(metadata['sha256'] for _, metadata in recordings.values()).encode()).hexdigest()[:12]
        engine_summary = 'Kokoro neural speech for letters and connected text; Oxford Dictionary recordings for isolated IPA'
        for manifest in (base, curriculum):
            manifest.update(engine=engine_summary, phonemeAudioVersion=version)
        base['notice'] = 'Both voice choices share the imported recordings for all 44 isolated phonemes.'
        curriculum['notice'] = 'Isolated sounds reuse the phoneme library. Connected speech uses model word timings and proportional teaching poses.'
        for name, manifest in zip(manifests, (base, curriculum)):
            (stage / name).write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
        for path in sorted(stage.glob('*/*.wav')) + [stage / name for name in manifests]:
            path.replace(ROOT / path.relative_to(stage))

    print(f'Imported {len(recordings)} phonemes ({version}).')


if __name__ == '__main__':
    main(Path(sys.argv[1]).expanduser().resolve())
