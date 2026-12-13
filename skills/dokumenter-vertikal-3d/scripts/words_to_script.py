#!/usr/bin/env python3
"""Turn per-word timestamps (ElevenLabs Scribe `words`, or any [{text,start,end}] list) into src/script.js.

Usage: python3 words_to_script.py words.json <vo_offset> <duration> > src/script.js
  words.json: the transcript's `words` array (or an object holding it under "words").
  Bracketed audio tags such as "[calm," are dropped. Phrases break after . , ? ! so a caption
  never holds more than one clause; very long clauses break every 6 words.
"""
import json, sys

data = json.load(open(sys.argv[1]))
words = data['words'] if isinstance(data, dict) else data
offset, duration = float(sys.argv[2]), float(sys.argv[3])

phrases, cur, in_tag = [], [], False
for w in words:
    if w.get('type', 'word') != 'word':
        continue
    t = w['text'].strip()
    if t.startswith('['):
        in_tag = True
    if in_tag:
        if t.endswith(']'):
            in_tag = False
        continue
    cur.append(f"{t.replace('|', '').replace('/', '')},{w['start']:.2f},{w['end']:.2f}")
    if t[-1] in '.,?!' or len(cur) >= 6:
        phrases.append('|'.join(cur)); cur = []
if cur:
    phrases.append('|'.join(cur))

print(f"""/* Naskah & timing: transkrip per kata dari audio narasi (detik relatif terhadap awal audio). */
export const VO_OFFSET = {offset};
export const DURATION = {duration};
const RAW = `{'/'.join(phrases)}`;
export const PHRASES = RAW.split('/').map(p => {{
  const words = p.split('|').map(w => {{
    const m = w.match(/^(.*?),([\\d.]+),([\\d.]+)$/);
    return {{ w: m[1], s: +m[2] + VO_OFFSET, e: +m[3] + VO_OFFSET }};
  }});
  return {{ words, s: words[0].s, e: words[words.length - 1].e }};
}});""")
