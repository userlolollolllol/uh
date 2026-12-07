# Shaders and day mode

## The look (v5): storybook cartoon on a CRT, still scary
Saturated cel colour, soft 3-stop gradient skies with a glowing horizon, warm highlights over cool *coloured* shadows (violet / teal / red, never grey), a soft rim light, hand-drawn "boiling" ink, glow, and CRT scanlines. All of it is driven per light preset (`LOOK` block in `engine.js`):
| Key | Effect |
|---|---|
| `mid`, `glow`, `glowK` | sky middle colour; glowing horizon band and its strength |
| `toneS`, `toneH` | split-tone multipliers for shadows / highlights |
| `vib`, `sat` | vibrance (lifts dull colours only) and overall saturation |
| `shCol`, `shAmt` | colour that shadows on 3D surfaces slide to |
| `rim`, `rimCol` | rim light that keeps shapes readable in the dark (red/violet = menace) |
| `vigCol`, `vig` | tint + strength of the darkened frame edge; it slowly breathes |
| `bloomCol`, `bloom` | glow tint + strength |
| `scan` | CRT scanline strength (pixel-exact 4 px period, applied after depth of field so it stays sharp) |
| `inkCol`, `ink` | outline colour + strength |
**Scary dial, per frame:** `postAt(f)` may return `dread` (0..1): vignette tightens and reddens, heartbeat pulse, stronger fringe, heavier scanlines + a flicker. `scan` overrides scanline strength for a moment. The heartbeat is a lub-dub. `tear` (glitch bands) uses a different band count every frame and splits the colours harder inside slipped bands. `flash` also adds chromatic fringe on the flash frame. Grain is luminance-weighted (calmer in crushed blacks and blown highlights); grain and vignette follow W x H, so 16:9 works without edits. Want it brighter and friendlier? Raise `hi`, `sat`, lower `vig`/`scan`. Want it nastier? Raise `dread`, `rim` with a red `rimCol`, and `scan`.
Surface shader additions (`shaders.js`): settled dust now lightens the surface's own hue (chalky, not grey), flecks are cleaner, and `patchWear` adds the coloured-shadow + rim finish to every toon material (`SH.U.uRimAmt/uRimCol/uShadowCol/uShadowAmt`).


All GLSL lives in `web/shaders.js` (standalone, imports only three). `engine.js` wires it. Read this before changing how surfaces, dust or light shafts look.

## What is a real shader now
| Thing | Where | What it does |
|---|---|---|
| **Wear** | `patchWear()`, applied to every `toon()` material automatically | World-space (no UVs needed): settled dust on up-facing surfaces and low walls, dark fly-specks, light plaster flecks, chipped flakes, water-run streaks from the ceiling, micro mottling, and **corner ambient occlusion** for every registered room. Fine detail fades with distance (no shimmer). |
| **Dust motes** | `makeDust()` / `updateDust()` | 1500 GPU points, world-anchored (real parallax when the camera moves), size varies, twinkle and glints, **brightness comes from the rig lights and sun shafts** so motes glow in light and vanish in shadow. |
| **Beams** | `beamMaterial()`, used by `dress.cone()` | Volumetric shaft: soft silhouette, drifting dust noise, slow light rays. `cone({..., dust:true})` also lights the motes inside it (use for sun shafts). |
| **Sky** | engine sky shader | Gradient plus sun glare and horizon haze (day). |
| **Your own** | `shaderMat({frag, uniforms, additive})` | Full ShaderMaterial with the noise library (`wHash wNoise wFbm wSpecks`), `uTime`, `uDay`, and varyings `vUv vWP vWN` ready. |

Per-material strength: `toon(color, map, { wear: 1 })` (default 1 with a texture, 0.5 for flat colour, `false` = off, any number scales it).
Per-preset strength (in `LIGHTS` in engine.js): `wear` (specks/streaks), `dustS` (settled dust), `ao` (corner occlusion), `dust` (mote opacity), `dAmb` (mote ambient).
Corner AO needs the room volume: `D.room()` registers itself; for a hand-built area call `SH.registerRoom(x0, x1, z0, z1, h)` (inner faces, max 6).

## Day mode
`MODE=day node render.mjs frames "0-1869"` (every tool honours `MODE`; also `index.html?mode=day`, or `window.setMode('day')` at runtime). The story code does not change: the engine maps presets `night->day`, `sick->dayIn`, `candle->dayIn`, `blackout->dayDim` (`dawn` stays). Practical-light `fx` (flicker, blackouts) still apply.
- Sun direction is `az/el` of the day presets. **az 25 = sun on the +z side** so it shines through the +z storefront and casts real shadow-mapped patches. If your windows face another way, change `az`.
- Things that must disappear by day: `rig.dayOff.add('id')` for neon/street lamps; wrap neon pools in `night(...)` (see world.js); things only seen by day go in `live.dayOnly` (sun shafts). `applyWorld` toggles them.
- Dark night-only colours (the hill band) must be switched in `applyWorld` (see `live.hillMat`).
- Daylight horror: use `dayIn`/`dayDim` for dread (flat, grey, too quiet). Keep the dust and specks, they read more in daylight.

## Adding a shader (recipe)
```js
import { SH, THREE } from './engine.js';
const m = SH.shaderMat({ additive: true, transparent: true, uniforms: { uPulse: { value: 0 } },
  frag: `uniform float uPulse; void main(){ float n = wFbm(vWP.xz*3. + uTime*.2); gl_FragColor = vec4(vec3(.6,.05,.05) * n * uPulse, n*uPulse); }` });
// mesh = new THREE.Mesh(geo, m); in applyWorld: m.uniforms.uPulse.value = w.pulse;
```
To change how ALL surfaces look, edit `wearColor()` in shaders.js (one function, `col` in / `col` out). Test with `node render.mjs stills/a "300,800"` in both modes; `SWIFTSHADER=1` if no GPU. Do not emit NaN/negative values from additive shaders (half-float buffer turns them into black dots).
