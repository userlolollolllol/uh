# Scene detail standard (3D sets)

Thin sets are the failure mode: five boxes, a flat floor, one lamp. The fix is a process plus a measurement.

## 1. What "detailed" means here
A frame is detailed when you can look anywhere in it and find a reason: a worn edge, a stain, a object that tells you who was here. Not noise: purposeful density. Horror needs **negative space too** (a dark doorway, an empty corridor) but it must sit inside a dressed room, never replace one.

## 2. The Scene Bible (write it before coding each location)
List every layer, with counts. If a layer is empty, the set is not done.
1. **Structure**: room shell at the right SIZE for its kind (ROOM-LAYOUT.md: never under the minimum unless the kind is small by nature or the story says so), wall openings (doors, windows, passages), ceiling, floor level changes, roof/canopy outside.
2. **Surfaces**: a different painted `surface()` on each major plane (wall upper/lower, floor, ceiling, outside). Two-tone walls (wainscot) beat one flat colour.
3. **Trim**: baseboards, crown, door frames, window sills, handles, hinges, switch plates, vents, pipes, conduits.
4. **Furniture** (6+ per room): things people sit, stand, store, wait or work at.
5. **Clutter** (10+ small objects): papers, mugs, pens, keys, boxes, cans, cables, coats. `deskJunk`, `scatter`, `papers`.
6. **Story props**: the objects the narration names (card, bell, key board, door numbers, photo). Make them readable and large enough for a close-up; give each a purpose in a shot.
7. **Decay and wear** (auto): `dirtyWall` on every wall face, `dirtyFloor`, `dirtyCeiling`, `edgeGrime` at wall/floor and wall/ceiling joints, plus hand-placed decals: notices, tape, scrawls, footprints, peeling paint, a leak stain under a pipe.
8. **Light**: 2-4 visible practical sources per room (`ceilingLight`, `lamp`, TV, neon, exit sign, window spill), each with a light pool; one of them unreliable (flicker). Colour contrast: sickly green fluorescent vs warm lamp vs neon red through the glass.
9. **Atmosphere**: dust (preset `dust`), fog (preset `fogN/fogF`), `cone()` beams from windows/streetlamps, rain cards, moths, steam.

## 3. Minimums enforced by `tools/scene_audit.mjs` (per shot tier)
| tier | visible meshes | distinct prop kinds | decals | materials | lights | flat share | near-black share |
|---|---|---|---|---|---|---|---|
| wide | 150 | 14 | 14 | 14 | 3 | ≤20% | ≤50% |
| mid | 90 | 9 | 8 | 10 | 2 | ≤24% | ≤55% |
| close | 50 | 6 | 4 | 8 | 1 | ≤28% | ≤60% |
| insert | 30 | 4 | 2 | 6 | 1 | ≤33% | ≤62% |
Counts are what the CAMERA sees (frustum), measured without characters. "Flat" = lit areas with almost no variation (a bare wall, a bare counter). "Near-black" = very dark blocks.
Fixing a failure: build more of what the camera sees (never lower a threshold); put a different `surface()` and decals on the flat plane; add a light source in view; put clutter on the empty counter/floor.

## 4. Builders cheat sheet
- Structure: `room({x0,x1,z0,z1,h,floorMat,wallIn,wallOut,sides:{n,s,w,e:{openings:[{at,w,h,y}]}}})`, `wall({from,to,openings,mats})`, `floor`, `ceiling`, `door({kind:'plain|motel|glass|steel',number,open,leak})`, `windowUnit({blinds,curtain})`.
- Surfaces: `surface(kind,{color,seed,...})` kinds wall wallpaper carpet lino tile ceiling concrete asphalt brick metal fabric wood planks stone grass laminate, plus 32 more from paint2.js: parquet floortile subway corrugated diamondplate wiremesh cardboard leather plaid rug dirt gravel snow sand bark moss institutional cinderblock panelling stripes nursery popcorn attic decayed mould bloodwall chalkboard tarp burlap organic inkpool roadmark (`surfaceKinds()` lists them all).
- Wear: `decal(kind,{pos,face,size})` kinds stain crack scuffs peel tape footprints smudge grime scrawl paper art, plus blood handprint claw puddle cobweb mold rust burn chalk graffiti sticker missing crayon condensation bookspines polaroid warning floorplan newspaper chart exitsign label; `dirtyWall/dirtyFloor/dirtyCeiling/edgeGrime`.
- Light: `ceilingLight({id,kind:'panel|tube|bulb'})`, `lamp({id})`, `pool`, `cone`, `rig.add`.
- Furniture/props (props.js): reception desk chair sofa table bed nightstand lamp shelf keyCabinet vending iceMachine tv plant bin extinguisher exitSign wallClock switchPlate vent pipes corkboard framedPrint mirror brochureRack bellProp phone crtMonitor ledger mug papers boxes cart ruleCardProp deskJunk signStand wetFloorSign umbrellaStand doorMat bench; exterior car streetLamp signPole fence pine deadTree dumpster bollard wheelStop.
- props2.js (modelled, rounded, textured): armchair wardrobe grandfatherClock floorLamp chandelier candelabra fridge stove toilet sink bathtub radiator crib pianoUpright teddy doll rockingHorse toyBlocks schoolDesk lockers hospitalBed ivStand wheelchair gurney filingCabinet officeDesk gravestone coffin candleStub rubbleHeap trashBag suitcase payphone jerrycan curtainSet ceilingFan.
- Add new props with `model.js` (see MODELING.md); the old way still works: small boxes/cylinders, `surface()` or `C(hex)` materials, `userData.kind` via `tag()`/`G()`, a contact shadow, 2-3 details (handle, seam, label).

## 5. Light and mood
- Presets: `night` (blue exterior), `sick` (green fluorescent interior), `candle`, `blackout`, `dawn`; blend with `to` + `mix`. Characters are tinted by the lights around them (`lightAt`), so they sit in the scene.
- Flicker with `flick(f, seed, p, lo)` on rig fx; sync stutters to ring/scare frames; kill the lights for the scare, then bring them back wrong.
- Silhouette threat: `shadow:true` card, never lit; place it where the eye is not looking (behind, in a doorway, reflected), reveal by light change or rack focus.

## 6. Framing for 9:16
Horizontal field is 56% of the vertical. A 1.5 m object needs ~3.4 m at fov 40 to fit. Stage in depth. Camera must not sit behind a counter ledge or wall: bell/card/notes go where the lens can see them (the example puts them on the raised ledge on the visitor side).

## 7. Anti-patterns
A bedroom or office the size of a cupboard (grow the room, dress it more) · two rooms sharing one wall plane · a door with an opening in only one wall · Empty floor in front of the lens · every wall the same colour · lights with no visible source · a prop mentioned in the story that is too small to read · all clutter in one corner · detail only in the wide shot while inserts show bare planes · fixing the audit by changing tiers.
