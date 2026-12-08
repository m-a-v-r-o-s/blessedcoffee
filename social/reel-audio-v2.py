# Soundtracks for the v2 reels (render-reels-v2.mjs). Same synth and level as reel-audio.py, new specs only:
# reel-audio.py and the approved tracks stay untouched. No whooshes (owner, 2026-10-29): moments are a note,
# a run, a chord or a wood knock.
#   python3 social/reel-audio-v2.py <out dir> <reel id>...
import importlib.util, sys
from pathlib import Path

spec = importlib.util.spec_from_file_location('reel_audio', Path(__file__).with_name('reel-audio.py'))
ra = importlib.util.module_from_spec(spec); spec.loader.exec_module(ra)

POPOUT = dict(gain_db=-1.8, drive=1.3, sec=9, bpm=96, prog='acoustic', groove='soft', chords='pluck', arp=('marimba', .3), start=2.0,
    cues=[('knock', 1.85, .3, 120), ('run', 2.1, .4, 'marimba', (72, 76, 79), .12), ('note', 3.2, .45, 'bell', 79)]
        + [('note', 4.4 + i * .22, .3, 'vibes', m) for i, m in enumerate((76, 79, 83))],
    what='A soft wood knock as the photo drops away, three marimba notes as the cup lifts out, a bell when 06:00 lands, '
         'a quick vibraphone rise as the price tape slides in, over a warm plucked-guitar groove in G, 96 BPM.')
V2 = {
    'v2-popout': POPOUT,
    'k-popout': POPOUT,
    'v2-zoom': dict(gain_db=-2.4, drive=1.3, sec=9, bpm=84, prog='morning', groove='brush', chords='organ', arp=None,
        cues=[('run', 0.4, .3, 'vibes', (63, 67, 70, 74, 75), 1.1), ('chord', 6.3, .32, 'piano', (63, 67, 70, 74)), ('note', 6.3, .3, 'bell', 82)],
        what='Warm organ in E flat, 84 BPM, with a soft shaker. A slow vibraphone line climbs one note at a time as the camera '
             'pulls back from the crema, then a piano chord and a bell when "Espresso 1.80€" appears.'),
    'v2-polaroids': dict(gain_db=-1.8, drive=1.3, sec=10, bpm=104, prog='bossa', groove='bossa', chords='pluck', arp=None,
        cues=[('knock', .5 + i * 1.05 + .45, .32, 105 + 10 * i) for i in range(6)] + [('note', 7.05, .4, 'bell', 81)],
        what='Easy bossa in A minor, 104 BPM, nylon guitar and shaker. A wood knock as each photo lands on the table, '
             'a little higher each time, and a bell when "Ρόδου 68" appears.'),
}
ra.REDO.update(V2)

if __name__ == '__main__':
    ra.main(sys.argv[1], sys.argv[2:])
