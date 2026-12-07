# Room sizes and floor layouts (read before you place a single wall)

Failure mode this file exists to stop: **rooms the size of cupboards.** A 2 x 2 m "bedroom" has no space for a bed plus a person plus the threat, nowhere to put a 9:16 camera, and nothing to look at. Rooms are **normal-sized by default**. A room is only allowed to be small when it is *supposed* to be small (a closet, a lift, a bathroom, a cell) or the story says so.

Three things enforce this, and you cannot skip any of them:
1. `web/roomsize.js`: the table below, in code. `D.room({kind})` and `K.themedRoom` grow any too-small room to its minimum and print `ROOM TOO SMALL`.
2. `node tools/rules_check.mjs web`: FAILS a room rect or `room()` call that is under its minimum, has no kind, or uses `small:` without a real reason (STRICT-RULES 39-41).
3. `node work/floor.mjs '<json>' stills/floor`: draws the floor plan from above and down the corridor so you can look at it.

## 1. Every room has a kind; every kind has a minimum

Sizes are metres between wall centrelines (what `x0..x1`, `z0..z1` are). **min** = shortest side x longest side a room of that kind may have. **ideal** = a good default width (x) x depth (z). Use `K.suggestBounds(kind, {x0, z0, seed})` to get one.

| kind | min | ideal | also accepted as |
|---|---|---|---|
| `livingroom` | 3.8 x 4.6 | 4.6 x 6 | living room, lounge, sitting room, parlour, den, house |
| `bedroom` | 3.4 x 4 | 4 x 4.6 | motel / hotel / guest room, dorm |
| `nursery` | 3.2 x 3.6 | 3.6 x 4 | kids room, playroom |
| `kitchen` | 3 x 3.8 | 3.6 x 4.6 | |
| `dining` | 3.4 x 4 | 4 x 5 | dining room |
| `cabin` | 4 x 5 | 4.5 x 6 | hut, shack, cottage |
| `attic` | 4 x 6 | 4.5 x 8 | loft |
| `basement` | 4.5 x 6 | 5 x 8 | cellar |
| `garage` | 3.2 x 5.5 | 3.8 x 6 | |
| `lobby` | 4.8 x 6 | 6.5 x 9 | reception, foyer, waiting room, front desk |
| `office` | 3.2 x 3.8 | 4 x 5 | study, back office |
| `openoffice` | 6 x 8 | 7 x 10 | cubicles, call centre |
| `classroom` | 6 x 7.5 | 7 x 9 | school, lecture hall, detention |
| `diner` | 6 x 8 | 7 x 10 | cafe, restaurant, canteen, shop, store, gas station |
| `library` | 6 x 8 | 7 x 10 | |
| `church` | 7 x 12 | 8 x 14 | chapel, sanctuary |
| `crypt` | 4.5 x 6 | 5 x 7.5 | tomb, catacomb |
| `barn` | 8 x 12 | 10 x 16 | stable |
| `factory` | 8 x 12 | 10 x 16 | warehouse, workshop |
| `ward` | 5 x 7 | 6 x 9 | hospital, asylum, clinic, infirmary, dentist |
| `patientroom` | 3.4 x 4.2 | 3.8 x 4.8 | exam room, therapy room, doctor's office |
| `morgue` | 5 x 6.5 | 6 x 8 | autopsy, mortuary |
| `hallway` | 1.5 x 4.5 | 2 x 10 | corridor, passage, hall, landing |

**Small by nature** (these, and only these, may be tight, and still have a floor): `bathroom` 2 x 2.6, `toilet` 1.1 x 1.8, `closet` 0.9 x 1.4, `utility` (laundry, boiler room, supply closet, storeroom) 1.8 x 2.4, `stairwell` 2.2 x 3.2, `elevator` 1.5 x 1.5, `booth` (phone booth, confessional, guard post) 0.9 x 0.9, `cell` (padded cell, jail cell, panic room, interrogation room) 2 x 2.8, `crawlspace` (vent, duct, tunnel) 1.1 x 3.

Nothing is ever under 0.9 m on a side. Not knowing what a room is does not make it small: an unknown kind is checked as a normal 3 x 3.4 m room.

## 2. When a room may be smaller than its minimum

Only with `small: '<reason>'`, and the reason must be a **story** reason, in a full sentence:

- the narration says it ("a room the size of a wardrobe", "barely fit", "a cupboard under the stairs")
- the squeeze *is* the scare (a hiding place, a trapped character, a coffin-sized cell)
- it is small in real life (a bathroom, a lift, a confessional)

NOT reasons (the check rejects them): "to make it easier", "saves time", "for the camera", "cozy", "compact", "to fit". A room that is small without a reason is bigger than you think it needs to be: make it bigger.

Even with a valid reason the room cannot go below 65% of the minimum (and never under 1.8 m on the short side for a normal kind). A small room needs a **cutaway** so the camera can see in: `sides: { s: { skip: true } }` leaves the camera-side wall out (cameras stay out of walls, STRICT-RULES 4). Shoot a small room as an *insert* or *close*, never as a wide.

```js
// small on purpose, with a reason the checker accepts
K.themedRoom({ theme: 'bedroom', kind: 'nursery', x0: 0, x1: 2.4, z0: 0, z1: 2.6, name: 'cot room',
  small: 'the narrator calls it a room the size of a wardrobe with a cot jammed in',
  sides: { s: { skip: true } } });
```

## 3. Why the minimums are what they are (so you can judge a room the table does not list)

A 9:16 shot needs a lot of floor (STRICT-RULES 2 and 4): camera at least 0.8 m from the wall behind it, a person 2.2 m in front of the camera, then space *behind* the person for the threat. A mid shot with a silhouette behind the subject needs **about 6 m of depth along the camera axis**; a close shot needs about 3.4 m. So:

- Any room that holds a *wide or mid shot* is at least 5 x 6 m. (The example lobby is 9 x 6.5.)
- A room that only ever appears in a doorway glimpse or an insert can be the minimum.
- Furniture should fill 30-40% of the floor at most, with 0.9 m walkways. If `themedRoom` prints `room too crowded: N props did not fit`, the room is too small for its theme: grow the room, do not delete the furniture.
- A room more than 2.6x its ideal area looks empty. Dress it harder or shrink it.
- Aspect ratio 1.2:1 to 1.7:1 reads as a room. Beyond 2:1 is a corridor: say so with kind `hallway`.

## 4. Layout rules (what "a good layout" means)

1. **Plan on paper first.** In the Scene Bible, sketch each location as a rectangle with coordinates, doors and windows, *then* build. Write the kind and size next to every room.
2. **Walls do not share a plane.** Two rooms side by side leave a gap equal to the wall thickness (`t`, 0.16 m): `B.x0 = A.x1 + 0.16`. Walls on the same plane draw on top of each other and flicker. `K.planFloor` does this for you.
3. **A door is two openings.** A door between two rooms needs an opening in BOTH walls at the same world position, one door object in the middle of the double wall (`t: 0.32`). `at` is measured along the wall from its start: n: from x0 going +x; s: from x1 going -x; w: from z1 going -z; e: from z0 going +z. `planFloor` computes these.
4. **Doors:** 0.95 m wide, 2.05 m tall, at least 0.4 m from a corner (keeps wall for furniture), 1.2 m apart on one wall. One or two per room. Furniture never blocks a door (`themedRoom` keeps the doorway clear).
5. **Windows** only in outside walls.
6. **Corridors:** 1.5-2.4 m wide (hospital 2.2+), at least 2.5x longer than wide, doors at least 2.5 m apart, an end that goes somewhere (exit door, stair, window). Narrow is the point; too short is not.
7. **Every room is reachable** and every room except a dead-end has two ways to read: a way in and a sightline out. Align a doorway with the camera axis for the "dark doorway behind the subject" scare, with 1.5 m of dark room beyond it.
8. **Depth axis.** Make the long side of a story room the camera axis. Subject 2.5-3 m from the lens, threat 3-4 m behind them.
9. **One clean wall.** Each story room keeps one wall at least 2.4 m wide that the subject can stand against (dressed, not empty).
10. **Vary rooms.** Same kind twice (two bedrooms) must differ: size by a few tenths (`suggestBounds` varies by seed), furniture, wall colour, one story detail.
11. More than 6 rooms on one floor: only the first 6 get corner shadows (`SH.registerRoom` limit). Keep the story rooms among the first 6 you build.

## 5. The tools

```js
import * as K from './scenekit.js';

// a) one room: size it, then build it
const b = K.suggestBounds('kitchen', { x0: 10, z0: -4, seed: 3 });          // -> {x0,x1,z0,z1}, a normal kitchen
K.themedRoom({ theme: 'kitchen', ...b, mood: 'abandoned', seed: 3, name: 'kitchen' });

// b) a whole floor: rooms either side of a corridor, doors in both walls, all dressed
const plan = K.planFloor({
  origin: [0, 0], seed: 4,
  corridor: { kind: 'hallway', width: 2 },
  rooms: [{ id: 'lobby', kind: 'lobby', end: 'w' },          // end:'w'|'e' = at the end of the corridor
          { id: 'r1', kind: 'bedroom' }, { id: 'r2', kind: 'bedroom' },
          { id: 'bath', kind: 'bathroom' }, { id: 'office', kind: 'office' },
          { id: 'closet', kind: 'closet', side: 's' }],     // side:'n'|'s' picks the side, otherwise balanced
});
K.buildFloor(plan, { mood: 'abandoned', seed: 4, themes: { r2: 'motel' } });   // themes override the kind's default theme
// plan.rooms[i].bounds / .sides / plan.doors are plain data: use them for camera targets, light positions, actor paths.

// c) check any layout you wrote by hand
K.assessLayout([{ id: 'a', kind: 'bedroom', bounds: {x0,x1,z0,z1}, sides: {...} }, ...]);  // overlaps, shared planes, unreachable rooms, narrow doors
console.log(K.describeSizes());                              // the whole table
```

Look at the plan before writing story code:
`node work/floor.mjs '{"rooms":[{"id":"lobby","kind":"lobby","end":"w"},{"id":"r1","kind":"bedroom"},{"id":"bath","kind":"bathroom"}],"seed":4}' stills/floor` writes `plan.jpg` (from above, every room labelled with its size) and `walk.jpg` (a 9:16 view down the corridor), and prints every `ROOM TOO SMALL`, `LAYOUT` and `room too crowded` line. Fix those lines, not the checker.

`D.room({ kind, name, small, ...})` (hand-built shells) takes the same `kind` / `small` / `name` and the same `sides.X.skip`. A hand-built shell made from `D.wall` calls is invisible to the checker: give such a room a `const ROOM = { x0, x1, z0, z1 }` with a `// kind: hallway` comment so the lint can read it, as the example does for its corridor.

## 6. Checklist for every room in the Scene Bible

- [ ] kind: ______  size: ___ x ___ m  (>= min for the kind, or `small:` with a story reason + a cutaway wall)
- [ ] which shots use it, and at what tier (wide/mid shots only in rooms of 5 x 6 m or more)
- [ ] doors (both openings on shared walls), windows (outside walls only), where the camera stands
- [ ] furniture <= 40% of the floor, 0.9 m walkways, one clean wall
- [ ] it differs from the other rooms of the same kind
