"""Records Fuzzy's lines into voice/, with Supertonic 3 on your own computer.

  pip install supertonic        (also needs Node and ffmpeg)
  python tools/record.py        records what is new or changed
  python tools/record.py --all  records everything again, for example after changing VOICE or PITCH

The voice is AI-generated, and the model's license (OpenRAIL-M) asks you to say so.
"""
import argparse, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import soundfile as sf
from supertonic import TTS

VOICE, PITCH, SPEED = 'M1', 1.3, 1.06  # M1 to M5 or F1 to F5. A higher pitch makes him smaller.

# How to read what is written differently from how it sounds.
BOTH = [('M.Sc.', 'Master of Science'), ('B.Tech.', 'B-Tech'), ('Pvt. Ltd.', 'Private Limited'), ('MQTT', 'M Q T T'), ('CoAP', 'Co-app'), ('OPC-UA', 'O P C U A'), ('TLS/SSL', 'T L S and S S L'), ('CI/CD', 'C I C D'), ('C/C++', 'C and C plus plus'), ('MySQL', 'My S Q L'), ('Oracle DB', 'Oracle D B'), (' R.', ' R .')]
SAY = {
    'en': BOTH + [('REST APIs', 'REST A-P-eyes'), ('93%', 'ninety-three percent'), ('78%', 'seventy-eight percent'), ('(C1)', 'at level C one'), ('(B1)', 'at level B one'), ('Om nom nom…', 'Ohm, nom, nom, nom!'), ('D. Y. Patil', 'D Y Patil'), ('LLMs', 'L L Ems')],
    'de': [('T L S and S S L', 'T L S und S S L'), ('C and C plus plus', 'C und C plus plus'), ('Harshvardhans', 'Harschwardans'), ('Harshvardhan', 'Harschwardan'), ('REST-APIs', 'REST A P Is'), ('93 %', 'dreiundneunzig Prozent'), ('78 %', 'achtundsiebzig Prozent'), ('(C1)', 'auf Niveau C eins'), ('(B1)', 'auf Niveau B eins'), ('Mampf, mampf…', 'Mampf, mampf, mampf!'), ('D. Y. Patil', 'D Y Patil'), ('Kolhapur', 'Kolapur'), (' R .', ' Err.'), ('Stellenanzeige', 'Stellen-Anzeige'), ('Pst.', 'Psst!'), ('Der Hut gehört aber mir.', 'Der Hut, der gehört aber mir!')],
}
SAY['de'] = BOTH + SAY['de']

def spoken(text, lang):
    for a, b in SAY[lang]: text = text.replace(a, b)
    return re.sub(r'[“”„"]', '', text)

if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('--all', action='store_true'); p.add_argument('--model', help='folder with the model, if it is already downloaded'); p.add_argument('--lang', choices=['en', 'de']); a = p.parse_args()
    root = Path(__file__).resolve().parent.parent
    tts = TTS(model_dir=a.model, auto_download=not a.model, intra_op_num_threads=2); style = tts.get_voice_style(voice_name=VOICE)
    for lang in [a.lang] if a.lang else ['en', 'de']:
        lines = json.loads(subprocess.check_output(['node', '-e', f"import('./lines.js').then(m => console.log(JSON.stringify(m.linesIn('{lang}'))))"], cwd=root))
        folder, index = root / 'voice' / lang, root / 'voice' / f'{lang}.json'; folder.mkdir(parents=True, exist_ok=True)
        old = json.loads(index.read_text()) if index.exists() and not a.all else {}; new = {}
        for text in lines:
            # The name depends on the words and the voice, so browsers never keep an outdated file.
            name = hashlib.sha256(f'{VOICE}{PITCH}{SPEED}{spoken(text, lang)}'.encode()).hexdigest()[:10]; file = f'voice/{lang}/{name}.mp3'
            if old.get(text, [''])[0] != file or not (root / file).exists():
                wav, _ = tts.synthesize(spoken(text, lang), voice_style=style, lang=lang, total_steps=12, speed=1.0)
                with tempfile.TemporaryDirectory() as tmp:
                    sf.write(f'{tmp}/a.wav', wav.squeeze(), tts.sample_rate)
                    trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse'
                    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{tmp}/a.wav', '-af', f'asetrate={int(tts.sample_rate * PITCH)},aresample=44100,atempo={SPEED / PITCH:.4f},{trim},loudnorm=I=-17:TP=-1.5:LRA=7', '-ar', '44100', '-ac', '1', '-b:a', '56k', '-map_metadata', '-1', str(root / file)], check=True)
                print(lang, text[:60], flush=True)
            new[text] = [file]
        index.write_text(json.dumps(new, ensure_ascii=False, indent=0) + '\n')
        keep = {Path(f[0]).name for f in new.values()}
        for f in folder.glob('*.mp3'):
            if f.name not in keep: f.unlink()
