# Music + SFX stems for "The Night Desk". Writes music.wav and sfx.wav (48 kHz stereo). Run from the project folder: python3 audio/audio.py
# Horror sound plan: ONE low bed under everything, silence as an instrument, hits only on story beats, duck BEFORE a scare.
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, pan, place, fades, write_wav, read_wav, make_ir, convolve_st, smooth_noise
import instruments as I
import horror_sounds as H

try:
    V, _ = read_wav('voice48.wav'); N = V.shape[1]
except Exception:                                   # no voice yet: size the stems to the story (62.3 s)
    N = int(62.33 * SR)
DUR = N / SR
F = lambda f: f / 30.0                              # frame -> seconds
R = rng(13)
m2f = I.m2f
SCARE = 1548                                         # the flash / hit frame (story.js)
RINGS = [694, 880, 1345]

def at(buf, x, fr, p=0.0, g=1.0):
    if x.ndim == 1: x = pan(x, p)
    place(buf, x, F(fr), g)

# =============================== MUSIC ===============================
mus = np.zeros((2, N))
# the bed: a low drone the whole way, darker after the first ring, almost gone while the narrator reads the rules
at(mus, H.drone(R, F(694), 55, 0.30, 320), 0)
at(mus, H.drone(R, F(1548) - F(694) + 1.0, 49, 0.42, 420, beat=0.45), 694)
# sparse unsettling notes: a detuned music box high above, on the rule reveals
for fr, m in [(232, 79), (352, 76), (491, 73), (1190, 70), (1693, 67)]:
    at(mus, I.musicbox(m2f(m), 0.22, R, dur=3.0), fr, 0.25)
    at(mus, I.musicbox(m2f(m) + 0.43, 0.14, R, dur=3.2), fr + 2, -0.25)     # a quarter-tone out of tune: wrong on purpose
# slow minor-second cluster that swells from the third ring into the scare
at(mus, H.cluster(R, [m2f(45), m2f(46), m2f(52), m2f(58)], 4.5, 0.32, att=2.0, bright=900), 1180)
at(mus, H.cluster(R, [m2f(44), m2f(45), m2f(51), m2f(57)], 3.5, 0.30, att=1.5, bright=900), 1345)
# the scare: music is cut to nothing 14 frames before the hit (see the duck below), then the stinger
at(mus, H.heartbeat(R, F(SCARE - 880), 62, 128, 0.45), 880)
at(mus, H.riser(R, F(SCARE - 1490), 0.32), 1490)
at(mus, H.drone(R, F(1818) - F(1560), 40, 0.25, 260), 1560)
at(mus, H.tinnitus(F(1650) - F(1552), 0.045), 1552)
# duck every musical element into silence just before the hit; it comes back after
g = np.ones(N); a, b = ns(F(SCARE - 14)), ns(F(SCARE - 1))
g[a:b] = 0.0
g = lp(g, 60, 1)
mus = mus * g[None, :]
at(mus, H.stinger(R, 0.95), SCARE)                  # added AFTER the duck so its attack is not softened
# end: lights die, everything sinks, one last bell, then nothing
mus[:, ns(F(1818)):] *= np.linspace(1, 0.0, N - ns(F(1818))) ** 1.5
mus[:, ns(DUR - 0.35):] = 0
ir = make_ir(1.4, 7)
mus = convolve_st(mus, ir)[:, :N] * 0.35 + mus * 0.85

# cold-open scare right after the hook line (frames 139-147): music cut 8 frames before, short nasty hit, then the story starts
g0 = np.ones(N); g0[ns(F(131)):ns(F(139))] = 0.0; mus = mus * lp(g0, 60, 1)[None, :]
at(mus, H.cold_open_hit(R, 0.8), 139)

# =============================== SFX ===============================
sfx = np.zeros((2, N))
# A: rain, a far wind, the buzz of the neon sign
at(sfx, H.rain(R, F(160), 0.16), 0); at(sfx, H.wind(R, F(160), 0.1), 0)
at(sfx, H.hum(R, F(160), 100, 0.07, 0.8, dropouts=[(1.2, 1.3), (2.9, 3.0)]), 0)
# inside: the room tone and the fluorescent hum with its stutters (matches lightFor() flicker around each ring)
at(sfx, H.room_tone(R, DUR - F(145), 0.07), 145)
drop = [(F(r - 4 - 145), F(r + 3 - 145)) for r in RINGS] + [(F(SCARE - 145), F(SCARE + 8 - 145))]
drop = [(max(0, a), max(0.05, b)) for a, b in drop]
at(sfx, H.hum(R, DUR - F(145), 120, 0.11, 0.5, dropouts=drop), 145)
at(sfx, H.static(R, F(500), 0.025), 145)                                # the TV in the corner, always on, low
# the rule card, the note, the keys
at(sfx, H.step(R, 0.25), 150, 0.3); at(sfx, H.step(R, 0.22, True), 158, 0.3)
for fr in (232, 352, 491, 1190, 1693): at(sfx, H.rule_hit(R, 0.6), fr, 0.0)              # the thump that lands WITH each rule card + camera shake
for fr in (934, 1390, 1812): at(sfx, H.glitch(R, 0.25, 0.3), fr)                          # broken rule: digital tear
for i in range(11): at(sfx, I.glock(m2f(96 + (i % 3)), 0.14, R, dur=0.4), 940 + i * 3, -0.4 + 0.08 * i)   # keys, counted
at(sfx, H.scrape(R, 0.7, 0.18), 1048, -0.3)                             # tape peeling off under the desk
# the bell rings (each one slightly closer / louder), and she answers
for k, fr in enumerate(RINGS): at(sfx, H.bell(R, 0.55 + 0.15 * k, 2350 + 40 * k), fr, -0.45 + 0.2 * k)
at(sfx, H.sub_hit(R, 0.4, 60, 1.2), 694)
at(sfx, H.creak(R, 1.2, 0.22), 905, 0.3)                                # the bell dragged toward the desk
at(sfx, H.creak(R, 1.4, 0.28, 90, 150), 1500, 0.4)                      # something shifts behind the chair
# the scare + after
at(sfx, H.whisper(R, 3.0, 0.2), 1562)
at(sfx, H.step(R, 0.3), 1580, 0.4)
# the end: the bell lands on the right side, last ring, lights out
at(sfx, H.bell(R, 0.8, 2300), 1801, 0.3)
at(sfx, H.door_slam(R, 0.5), 1858)
for X in (mus, sfx):                                  # stems must not clip; mix.py sets the final loudness
    pk = np.abs(X).max()
    if pk > 0.95: X *= 0.95 / pk
write_wav('music.wav', mus); write_wav('sfx.wav', sfx)
print('music.wav', mus.shape, 'sfx.wav', sfx.shape, f'{DUR:.1f}s')
