#!/usr/bin/env python3
"""Render Pip's lines (data/script.json) to assets/voice/*.mp3 with Kokoro-82M (Apache-2.0), offline.

Dev-only. Setup once:
  python3 -m venv .venv-voice && .venv-voice/bin/pip install kokoro-onnx soundfile
  mkdir -p tools/voice/model && cd tools/voice/model
  curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
  curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
Run:  .venv-voice/bin/python tools/voice/render.py [--model-dir DIR] [--force]
Needs ffmpeg. Only changed or missing clips are rendered (a hash of voice + text is kept in assets/voice/index.json).
"""
import argparse, hashlib, json, os, re, subprocess, sys, tempfile

def clip_name(id_, key, n):
    parts = [id_] + ([re.sub(r'[^A-Za-z0-9]+', '-', key)] if key else []) + [str(n)]
    return '.'.join(parts)

def all_clips(script):
    for id_, v in script['lines'].items():
        if isinstance(v, list):
            for n, t in enumerate(v): yield clip_name(id_, None, n), t
        else:
            for key, lst in v.items():
                for n, t in enumerate(lst): yield clip_name(id_, key, n), t

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--model-dir', default='tools/voice/model')
    ap.add_argument('--force', action='store_true')
    a = ap.parse_args()
    script = json.load(open('data/script.json'))
    voice = script['voice']
    out_dir = 'assets/voice'
    os.makedirs(out_dir, exist_ok=True)
    idx_path = os.path.join(out_dir, 'index.json')
    old = json.load(open(idx_path)) if os.path.exists(idx_path) else {}
    clips = list(all_clips(script))
    want = {}
    todo = []
    for name, text in clips:
        h = hashlib.sha1(f"{voice['engine']}|{voice['voice']}|{voice.get('speed', 1)}|{text}".encode()).hexdigest()[:12]
        want[name] = h
        if a.force or old.get(name) != h or not os.path.exists(f'{out_dir}/{name}.mp3'):
            todo.append((name, text))
    if todo:
        import soundfile as sf
        from kokoro_onnx import Kokoro
        k = Kokoro(f'{a.model_dir}/kokoro-v1.0.onnx', f'{a.model_dir}/voices-v1.0.bin')
        for name, text in todo:
            audio, sr = k.create(text, voice=voice['voice'], speed=voice.get('speed', 1.0), lang='en-us')
            with tempfile.NamedTemporaryFile(suffix='.wav') as w:
                sf.write(w.name, audio, sr)
                # Trim silence, even out loudness, small mono MP3.
                subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w.name, '-af',
                                'silenceremove=start_periods=1:start_threshold=-50dB,areverse,'
                                'silenceremove=start_periods=1:start_threshold=-50dB,areverse,'
                                'loudnorm=I=-16:TP=-1.5:LRA=11,aresample=24000',
                                '-ac', '1', '-b:a', '40k', f'{out_dir}/{name}.mp3'], check=True)
            print('rendered', name)
    for f in os.listdir(out_dir):
        if f.endswith('.mp3') and f[:-4] not in want:
            os.remove(os.path.join(out_dir, f)); print('removed', f)
    json.dump(dict(sorted(want.items())), open(idx_path, 'w'), indent=1)
    open(idx_path, 'a').write('\n')
    print(f'{len(clips)} clips, {len(todo)} rendered')

if __name__ == '__main__':
    sys.exit(main())
