#!/usr/bin/env python3
"""Server-side render: one H.264 file per scene, joined with the narration.
Only for when the person cannot export in their own browser (the page's Ekspor MP4 button is faster on a real GPU).
Without a GPU, 1080x1920 runs ~1-3 s per frame: a 76 s film is 1.5-2.5 hours. Say so before starting.

Usage: python3 render.py <file.html> <narration.mp3> <vo_offset_seconds> <cut1> <cut2> ... <end>
  cuts = scene boundaries in video seconds, starting at 0 and ending at the duration, e.g. 0 10.55 18.15 ... 76
Writes seg/NN.mp4 (resumable: finished segments are skipped) and final.mp4.
"""
import asyncio, base64, os, pathlib, subprocess, sys, time
from playwright.async_api import async_playwright

FPS = 30
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
ENC = ['-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast',
       '-crf', '20', '-maxrate', '9M', '-bufsize', '18M', '-color_primaries', 'bt709', '-color_trc', 'bt709',
       '-colorspace', 'bt709', '-color_range', 'tv', '-g', '60']

async def main():
    html, audio, offset = sys.argv[1], sys.argv[2], float(sys.argv[3])
    cuts = [float(x) for x in sys.argv[4:]]
    os.makedirs('seg', exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS)
        pg = await b.new_page(viewport={'width': 1080, 'height': 1920})
        await pg.goto(pathlib.Path(html).resolve().as_uri() + '?render=1&msaa=2', timeout=180000)
        await pg.evaluate('window.ready')
        for k in range(len(cuts) - 1):
            out = f'seg/{k:02d}.mp4'
            if os.path.exists(out):
                continue
            a, z = round(cuts[k] * FPS), round(cuts[k + 1] * FPS)
            t0 = time.time()
            ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'mjpeg',
                                   '-i', '-', *ENC, f'seg/{k:02d}.tmp.mp4'], stdin=subprocess.PIPE)
            for i in range(a, z):
                u = await pg.evaluate(f'(()=>{{renderAt({i}/{FPS});return document.getElementById("c").toDataURL("image/jpeg",.93)}})()')
                ff.stdin.write(base64.b64decode(u.split(',', 1)[1]))
            ff.stdin.close()
            assert ff.wait() == 0
            os.rename(f'seg/{k:02d}.tmp.mp4', out)   # only finished segments get the real name
            print(f'segment {k}: {z - a} frames, {time.time() - t0:.0f}s', flush=True)
        await b.close()
    pathlib.Path('seg/list.txt').write_text(''.join(f"file '{k:02d}.mp4'\n" for k in range(len(cuts) - 1)))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'seg/list.txt', '-c', 'copy', 'seg/video.mp4'], check=True)
    ms = int(offset * 1000)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', 'seg/video.mp4', '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                    '-af', f'adelay={ms}|{ms},loudnorm=I=-14:TP=-1.5:LRA=11,apad', '-shortest', '-c:a', 'aac', '-b:a', '192k',
                    '-movflags', '+faststart', 'final.mp4'], check=True)
    print('final.mp4')

asyncio.run(main())
