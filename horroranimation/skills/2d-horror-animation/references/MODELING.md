# Modeling: how to build 3D objects that look like objects

A prop reads as a real thing when it has **the right silhouette, rounded edges, 2-3 materials, and one telling detail**. A stack of unrounded boxes reads as a crate no matter how many you stack. Use `web/model.js` (shapes) + `web/paint2.js` (textures); `web/props2.js` has 35 finished models to copy.

```js
import { model, rbox, lathe, extrude, tube, limb, cloth, blob, torus, dome, frustum, spike, capsule, ring, row, mirrorX, fit, ground, sizeOf } from './model.js';
```

## 1. The 5-step recipe (do this for every new prop)
1. **Real size first.** Write the real-world dimensions in metres before any code (armchair 0.85 w x 0.9 h x 0.85 d; door 0.9 x 2.05; desk top at 0.74; counter 0.9-1.0; chair seat 0.45; mug 0.09 tall; phone 0.07 tall). Wrong scale is the #1 reason sets look fake. `spec.height` auto-fits a finished model to a real height.
2. **Silhouette from 3-6 big forms**, not 30 small ones. Name them (seat, back, arm, leg, hood, dial).
3. **Pick the shape that matches each form:**

| form | use |
|---|---|
| cushion, appliance body, book, case, cabinet | `rbox` (r = 0.01 hard goods, 0.03-0.08 soft goods) |
| anything round and turned: lamp, vase, bottle, bell, newel post, wheel, pot, bowl | `lathe` with a profile `[[r,y],...]` |
| any flat outline made solid: chair side, key, gravestone, sign, bracket, coffin, tabletop with a hole | `extrude` (axis 'z' upright, 'y' lying flat, `holes` for cut-outs, `bevel` for rounded edges) |
| pipe, cable, rope, banister, handrail, tail, vine | `tube` through points |
| leg, arm, bone, strut, branch, brace between two points | `limb(a, b, r0, r1)` (tapers; `cap:true` rounds the ends) |
| curtain, sheet, tarp, tablecloth, banner | `cloth` (folds, amp, pinch, sag) |
| sack, boulder, rubbish bag, bush, creature mass | `blob` (rough, sx/sy/sz stretch) |
| tapered base (lamp base, hopper, sloped hood) | `frustum` |
| rings, handles, rims, hoops | `torus` (arc < 2π for a handle) |
4. **Materials: 2-3 per object**, from `surface()` kinds (see list) or `C('#hex')`. Different material per different thing (leather seat, wood legs, brass screws). String shorthand in specs: `'leather#4a2a22'`, `'wood'`, `'#3a3f44'`, `{glow:'#ffd890'}` (unlit emissive), `{s:'plaid', color:'#6a2a2a', accent:'#2a3a2a'}`.
5. **The telling detail + wear.** One object-specific detail (clock pendulum, drawer pulls, label tag, hose) and one wear detail (a decal, a stain, a lean, a missing knob, a door ajar). Then `contact` shadow (the spec does it for you) and look at it in the gallery.

## 2. Declarative spec (fastest way to write a model)
```js
model({ kind:'stool', p:[x,0,z], ry:0.3, contact:[0.7,0.7], parts:[
  { t:'cyl', rt:0.17, rb:0.17, h:0.05, m:'leather#3a1a14', at:[0,0.62,0] },          // seat
  { t:'ring', n:3, radius:0.12, at:[0,0,0], part:{ t:'limb', a:[0,0.6,0], b:[0.12,0,0], r0:0.02, r1:0.014, m:'#2a2e32' } },   // 3 legs
  { t:'torus', R:0.11, r:0.01, m:'#2a2e32', at:[0,0.25,0], rot:[Math.PI/2,0,0] },    // foot ring
]});
```
Part fields: `t` type, `at:[x,y,z]`, `rot:[rx,ry,rz]` (radians), `scale`, `m` material, `mirror:'x'|'z'` (builds a left and right copy: write only the right side). Types: `box rbox frustum cyl cone sph capsule torus lathe dome extrude tube limb cloth blob plane glow group repeat ring`. `group{children}` nests parts; `repeat{n,step,part}` makes rows (slats, drawers, piano keys); `ring{n,radius,part}` makes circles (chair legs, candles, fan blades). Light: `light:{id,at:[x,y,z],color,dist,i}` registers a rig light (max 8 real lights per set, count them).

Conventions: the object **stands on y=0 and faces +z** (front = +z). `p` is where it stands, `ry` yaw. Mirror halves around x=0. Put the long axis along x.

## 3. Level-of-detail rules (how much is enough)
- Hero props (in a close-up or insert): 8-20 parts, rounded edges, a texture on every big face, a label/handle/hardware detail. Props in wides: 4-8 parts is fine.
- Round everything the hand touches. Sharp 90-degree box edges are the "computer-made" look.
- Break symmetry: a lean (`rot`), one drawer open, one cushion dented (`rbox` with a `rot`), a missing leg, a door ajar. Perfect symmetry feels safe, which is the opposite of horror.
- Give big flat faces a **texture or decal**, never a bare colour: a cabinet front with `decal('stain')`, a fridge with a note, a desk with `deskJunk`.
- Cheap detail that reads: seams (thin dark boxes), handles (`rbox` 0.03), screws (tiny `sph`), labels (`decal('label')`), feet (4 small cylinders), hinges, rim bevels.
- Keep each prop under ~6,000 triangles (the test in `tools` prints triangle counts; props2 averages 2,000). Many identical objects (books, rubble, bottles): build one group and `bake(group)`; **never bake hero props** (scene_audit counts meshes).

## 4. Textures: pick by what the thing is made of
**Original surfaces:** wall wallpaper carpet lino tile ceiling concrete asphalt brick metal fabric wood planks stone grass laminate.
**New surfaces (paint2.js):**
| group | kinds |
|---|---|
| floors | `parquet` `floortile` `rug` `carpet` `diamondplate` `gravel` `dirt` `sand` `snow` `roadmark{kind:'yellow2'|'cross'|'line'}` |
| walls | `institutional` (hospital/school green dado) `cinderblock` `panelling` (70s wood) `stripes{color,accent,w}` `nursery` `subway` `decayed` (peeling plaster) `mould` `bloodwall` `chalkboard` |
| ceilings | `popcorn` `attic` |
| materials | `leather` `plaid{color,accent}` `burlap` `cardboard` `corrugated{rust}` `wiremesh` `tarp` `bark` `moss` `organic` (wet tissue for creature set pieces) `inkpool` (black liquid) |
All accept `{color, seed}`; some take `accent`, `grout`, `rust`. Use two different seeds on neighbouring walls so the tiling never matches.
**New decals (use `decal(kind,{pos,face,size,seed,spin,op})`):** `blood` `handprint` `claw` `puddle` `cobweb` `mold` `rust` `burn` `chalk` `graffiti{text,col}` `sticker{text}` `missing` `crayon` `condensation` plus object faces `bookspines` `polaroid` `warning{text,bg,fg}` `floorplan` `newspaper{text}` `chart` `exitsign` `label{text}`. Originals: stain crack scuffs peel tape footprints smudge grime scrawl paper art.
**Layer, don't swap:** base `surface()` + `dirtyWall/dirtyFloor` + 2 story decals. A wall with only one flat texture still fails the audit.
**Setting palettes:** hospital = `institutional` + `floortile` + `subway` + `hospitalBed/gurney/ivStand/wheelchair`; school = `cinderblock` + `lino` + `chalkboard` + `schoolDesk/lockers`; house = `wallpaper`/`stripes` + `parquet`/`carpet` + `armchair/grandfatherClock/radiator/curtainSet`; nursery = `nursery` + `rug` + `crib/teddy/doll/rockingHorse/toyBlocks`; basement = `cinderblock`/`concrete` + `dirt` + `panelling` + `cardboard` + `moss`/`mould`; cemetery = `grass`/`dirt` + `bark` + `moss` + `gravestone/coffin/candleStub`; office = `carpet` + `popcorn` + `officeDesk/filingCabinet`; ruin = `decayed` + `rubbleHeap` + `tarp` + `corrugated`.

## 5. Pitfalls
- A texture's repeat is per metre of UV: pass `tile` to `rbox`/`extrude` (metres per repeat) so wood grain is not 3 m wide.
- `lathe` profiles must have radius > 0 and are drawn bottom-to-top automatically; for a closed bottom start the profile at a tiny radius.
- `cloth` hangs from its TOP edge: `at.y` is the BOTTOM edge, the rod is at `at.y + h`. It is two-sided and lit, so keep `amp` small (0.03-0.07).
- `extrude` outlines must not self-intersect; keep points in order (clockwise or counter-clockwise).
- Parts with `mirror` are built twice, so keep one mirrored part per side, never inside another mirrored group.
- Models are lit by the rig: a model deep in darkness shows nothing. Put a pool or practical light near any hero prop.
- Check proportions numerically: `sizeOf(obj)` returns w/h/d in metres (`node work/probe.mjs "..."`).

## 6. Look at it before you use it
`node work/gallery.mjs stills/gallery armchair,crib` renders named props on a plain stage (props_0.jpg...), and `surfaces.jpg` shows every new texture. Add your own to `MINE` in `web/gallery.js`. Fix proportions here, not inside a finished shot.

## 7. v9: texture pack 3 + Scene Kit
**41 new surfaces (paint3.js):** floors `herringbone checker hextile terrazzo marble flagstone cobble pavers mud rubber epoxy deck hay`; walls `shiplap beadboard floral damask stucco siding castlewall mosaic paintedbrick padded drywall lockermetal steel cork foam chainlink frosted`; ceilings `acoustic tin`; materials `velvet quilt`; horror `ivy roots bone flesh ice charred ooze`. Use `surface(kind,{color,accent,seed})`.
**22 new decals:** `bloodsmear bloodpool drips waterline bulletholes eyes tally sigil hole mudprints ivydecal leaves debris glass paperpile ash wax salt mirrorcrack slimetrail boardx painthands`.
**Scene Kit (`web/scenekit.js`):** `themedRoom({theme, x0,x1,z0,z1, mood, seed, sides})` builds shell + surfaces + dirt + furniture (no overlaps, doorways kept clear). 20 themes (`K.themeNames()`: hospital school house bedroom nursery attic basement crypt church office motel diner bathroom kitchen asylum morgue library barn factory cabin). Moods (string or array): clean worn abandoned bloody flooded haunted ruined occult. `dressRoom({theme,bounds,...})` dresses a room you built yourself. `ground({biome,x0,x1,z0,z1})` outdoors: forest graveyard street yard snow farm swamp. `K.addTheme(name, spec)` adds your own. Always follow with your own story props. Rooms are size-checked by kind (`web/roomsize.js`, `references/ROOM-LAYOUT.md`): `K.suggestBounds`, `K.planFloor` + `K.buildFloor` for whole floors, `node work/floor.mjs` to preview a plan. Themes now include `hallway`, `closet`, `lobby`.
**Preview:** `SHEETS=new,newdecals node work/gallery.mjs stills/g sheets` (labelled texture sheets); `NOSHEETS=1 ROOMS=all MOOD=abandoned node work/gallery.mjs stills/g -`; `NOSHEETS=1 BIOMES=all node work/gallery.mjs stills/g -`.
