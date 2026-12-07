# Universal High-Detail Monster Prompt

## Purpose

This is a universal horror prompt system designed to work for **any monster, any race, any species, any anatomy, any material, any setting, any art tool, any game or animation engine, and any horror sub-genre**.

It does **not** force one specific monster, one specific room, one specific style, or one specific tool.  
It forces a consistent level of scary detail: dense surface texture, unsettling anatomy, readable silhouette, closeup-quality linework, creepy focal features, horror-grade shading, and (for scenes) a clear 2D/3D asset logic that works in any location.

Use it for:

- Humanoid monsters
- Animal monsters
- Insectoid monsters
- Aquatic monsters
- Plant monsters
- Mechanical monsters
- Spirit monsters
- Demons
- Aliens
- Undead creatures
- Mascot horror creatures
- Shapeless or abstract entities
- Any monster invented from scratch
- Any setting: school, hospital, office, motel, house, cabin, campsite, forest, street, mall, bunker, ship, cave, desert, swamp, city, underwater, space station, dreamscape, or a place with no name
- Any output: image generator, video generator, 3D engine, game engine, storyboard tool, or a human artist

## Universality Guarantee

Every prompt in this file must still work when any of the following is swapped. If a prompt breaks when one of these changes, it is not universal and must be fixed.

| Variable | Can be anything | Default if left blank |
|---|---|---|
| Monster | Any race, species, body plan, material, size, number of limbs, eyes, mouths, or none | AI invents one |
| Setting | Indoor, outdoor, underground, underwater, sky, space, abstract, no setting at all | No background (isolated monster) |
| Structure | Building, cabin, tent, cave, forest clearing, street, ship, vehicle, open field | Whatever defines the space counts as the "shell" |
| Art style | 2D animation, comic ink, storybook, painted, VHS, claymation look, pixel-free toon 3D, any stylized look | High-detail 2D animated horror |
| Tool | Any image AI, video AI, 3D engine, game engine, storyboard app, human artist | Not tool-specific |
| Horror type | Analog, psychological, creature, cosmic, found footage, rule-based, folk, body-horror-without-gore | Rule-based creature horror |
| Camera | Any shot, any lens, any angle, still or moving | Closeup for monsters, wide for scenes |
| Audience rating | Teen-safe no-gore through mature | No gore by default |

### Universal Rules

```prompt
These rules apply to every prompt in this system, no matter what is being generated:

1. Detail is universal. Dense, form-following surface detail is applied to whatever exists: skin, scales, fur, shell, bark, stone, metal, smoke, fabric, paper, glass, concrete, dirt, water. The material changes; the rule does not.

2. Anatomy is universal. Every rule written for "eyes", "mouth", "face", "cheeks" or "hands" transfers to whatever feature the monster actually has. No eyes: apply it to the main feature. No face: apply it to the surface where a face would be. No limbs: apply it to the body mass. No body: apply it to the shape of the entity.

3. Setting is universal. Every rule written for "the building" transfers to whatever defines the space. In a forest it is the ground, trunks the camera moves around, and the clearing edge. At a campsite it is the ground, the tent, the fire pit. On a ship it is the hull and decks. In a void it is the floor plane and the light. If there is no building, the terrain is the 3D shell.

4. Style is universal. The default is high-detail 2D animated horror, but swapping the style line must not break the detail rules. Painted, inked, toon-3D, storybook, VHS or any other stylized look must keep: dense form-following detail, hard readable shadows, controlled highlights, strong silhouette, uncanny proportion, and the no-blank-surface rule.

5. Tool is universal. No prompt depends on a feature only one tool has. Code blocks are reference implementations, not requirements. If the target is an image generator, use the prompt text only. If the target is a 3D or game engine, the prompt text becomes the art direction and the code is an optional starting point.

6. Scare logic is universal. Fear comes from texture, proportion, expression, wrongness, light, shadow, empty space, and decay. It never depends on gore, on one specific monster type, on one specific room, or on a character reacting.

7. Nothing is hard-coded. Any example object (school TV, clipboard, tent, lantern, chair) is a placeholder for "the object that plays that role here". Replace it freely.
```

### Universal Variables Block

Paste this above any prompt in the file and fill it in. Anything left blank falls back to the defaults in the table above.

```prompt
MONSTER: [any creature, race, species, body plan, or blank]
MATERIAL: [skin, scales, fur, shell, bone, metal, plant, stone, smoke, mixed, or blank]
SETTING: [any place, or NONE for isolated monster]
STRUCTURE: [what defines the space: building, cabin, tent, cave, forest, street, ship, field, void, or blank]
MAIN RULE OBJECT: [the thing that displays rules or triggers scares in this setting, or blank]
STYLE: [2D animated horror (default), inked comic, painted, storybook, toon-shaded 3D, VHS, other]
SHOT: [closeup, bust, full body, wide, medium, security cam, handheld, or blank]
HORROR TYPE: [rule-based, analog, psychological, cosmic, folk, creature, found footage, or blank]
GORE: [none (default), light, or allowed]
TOOL: [image AI, video AI, 3D engine, game engine, storyboard, human artist, or blank]
```

### Universality Checklist

Run this before using any prompt from this file:

| Check | Pass condition |
|---|---|
| Swap the monster for a fish, a chair-shaped thing, a cloud, a child's drawing come alive | Every detail rule still has something to attach to |
| Swap the setting for a forest, a boat, an empty desert, a white void | The 3D/2D asset logic still gives a clear answer for every object |
| Remove the building entirely | The "shell" rule still names what stays 3D |
| Swap the style line | Detail density, shadow depth, silhouette and asymmetry rules still hold |
| Remove every named example object | The prompt still makes sense |
| Give it to a different tool | Nothing in the prompt text asks for a feature that tool lacks |
| Turn gore off | The monster is still scary |

## Main Prompt

```prompt
Design a horror monster. Monster concept: [DESCRIBE ANY CREATURE, RACE, SPECIES, BODY PLAN, OR LEAVE BLANK AND LET THE AI INVENT IT].

This prompt does not define one specific monster. It defines the level of scary detail that must be applied to any monster, no matter what race, species, anatomy, surface type, or body plan it has. The monster may be humanoid, animal-like, insectoid, aquatic, reptilian, plant-like, fungal, mechanical, skeletal, spiritual, alien, formless, masked, armored, soft-bodied, hard-shelled, many-limbed, one-limbed, eyeless, faceless, winged, crawling, floating, or impossible. Whatever the monster is, it must be frightening because of surface detail, structure, proportion, expression, texture, and linework, not because of gore.

The monster must feel closeup-ready. Every part of the design should hold up when zoomed in. No smooth empty areas. No lazy flat shapes. No plain cartoon surfaces. Every surface must feel worked, aged, stressed, stretched, folded, cracked, swollen, compressed, or marked by use.

1. UNIVERSAL DESIGN GOAL

Create a monster that looks terrifying as a still image, even without motion, blood, background, weapons, victims, or story context.

The fear should come from:

Dense surface detail.
Unnatural proportions.
Unsettling asymmetry.
Heavy folds and wrinkles.
Bulging or compressed forms.
Deep-set focal features.
Wet highlights on raised areas.
Dark shadows inside every recess.
Thin contour lines that describe form.
A strong silhouette that reads instantly.
A face, head, body, or main feature that feels intelligent, aware, and wrong.

The monster should not look random. Every detail should feel attached to the anatomy. Wrinkles should follow the form. Cracks should follow stress points. Folds should gather where the surface bends. Shadows should sit inside real recesses. Highlights should appear on raised, stretched, wet, polished, or tense areas. Texture must support the creature’s structure.

2. SILHOUETTE AND BODY PLAN

The silhouette must be clear, memorable, and slightly wrong.

Start with a readable monster shape, then distort it in one or more unsettling ways:

A head too large for the body.
A neck too thin for the head.
A mouth too small for the face.
Eyes too deeply buried in the skull.
Cheeks or side masses swollen outward.
Shoulders too high or too low.
Limbs with mismatched lengths.
Hands, claws, feet, tendrils, fins, or appendages that look almost normal but not quite.
A torso that tapers in the wrong direction.
A back curved like it is carrying hidden weight.
A body that leans as if its internal structure is misaligned.
A face that is centered wrong, with features slightly shifted.
A creature whose soft parts bulge while hard parts feel buried underneath.

The monster may have any body plan, but it must have one strong focal area. This focal area can be a face, eye cluster, mouth, chest cavity, mask, head, shell opening, glowing organ, central wound-like shape without gore, symbol-like structure, or any feature that naturally pulls attention.

The body should feel like it has internal pressure. Somewhere on the monster, include swelling, tension, compression, sagging, or stretched material. This can be inflated cheeks, a bloated throat, a stretched abdomen, tight skin over ribs, sagging eyelids, compressed lips, cracked shell plates, warped metal plates, fungal growth pressing through skin, scales buckling over muscle, or fur clumping over hidden bone.

The outer silhouette should be clean and confident. Use a strong dark outline or clear edge design. The boundary of the creature should read immediately. Inside that silhouette, add dense detail.

3. SURFACE DETAIL RULE

This is the most important rule: no surface is allowed to be empty.

Every visible surface must include dense micro-detail appropriate to its material.

If the monster has skin:
Add wrinkles, folds, pores, bumps, dents, scars, sagging lines, stretched areas, loose areas, grooves, fine cracks, stretched shine, rough patches, subtle raised veins, eyelid creases, lip lines, cheek folds, neck bands, and pressure marks.

If the monster has scales:
Each scale must have shape, edge wear, chips, tiny cracks, layered shadows, raised rims, irregular sizes, and directionality. Scales should not be flat repeated stickers. They must wrap around the form and change size across the body.

If the monster has fur:
Show clumped strands, oily patches, missing tufts, directional flow, matted knots, dark roots, uneven density, and shadowed gaps between clumps. The fur should reveal the shape underneath.

If the monster has shell, bone, horn, claw, or armor:
Add scratches, grooves, chips, cracks, worn edges, layered plates, surface ridges, impact marks, stains, and subtle color variation. Hard surfaces should catch sharp highlights and have dark crevices.

If the monster is mechanical:
Add dents, seams, scratches, grime, stress cracks, panel gaps, corroded screws, exposed dark joints, worn edges, oil-like stains, warped metal, chipped paint, and tension lines where organic and mechanical parts meet.

If the monster is plant-like:
Add bark cracks, vein lines, raised roots, torn leaf edges, fungus spots, layered fibers, wet sap highlights, curled tendrils, dark splits, and growth rings.

If the monster is ghostly or formless:
Even soft or spiritual matter must have detail. Add smoke-like folds, translucent contour bands, ripple lines, distorted edges, internal shadow layers, stretched wisps, floating cracks, and areas of density where the form seems to compress.

If the monster has no skin, no eyes, no mouth, or no standard anatomy:
Apply the same detail logic to whatever features it does have. The main feature must carry the scary detail. An eyeless monster can have a terrifying mouth, mask, head shape, surface folds, sockets, holes, markings, cracks, or pressure lines. A faceless monster can have disturbing texture where the face should be. A formless monster can have layered surface motion and dense contour distortion.

Every line must wrap around the form. Lines should behave like topographic contour lines. They should describe volume, swelling, compression, and tension. Lines should not be random scratches placed on top. They should curve around bulges, sink into folds, gather in wrinkles, break over cracks, and stretch over tight areas.

4. WRINKLES, FOLDS, AND CONTOUR LINES

Use many thin, dark contour lines across the monster.

These lines should vary in thickness and spacing:

Tight line clusters in compressed areas.
Longer stretched lines over tense areas.
Deep dark lines inside folds.
Short broken lines over rough texture.
Curving lines around swollen forms.
Radial lines around eyes, holes, mouths, joints, sockets, scars, vents, or openings.
Parallel sagging lines under heavy soft areas.
Jagged lines across cracked hard surfaces.
Fine cross-lines in aged, dry, brittle, or leathery material.

Wrinkles must follow anatomy. If a cheek bulges outward, the lines curve around it. If the monster has a long neck, the neck lines wrap horizontally, sag vertically, or spiral depending on the shape. If the creature has plates, the lines follow the plate edges. If the body is rubbery, lines stretch and bend smoothly. If it is dry, lines break and crack.

Important:
Do not draw lines evenly everywhere like a pattern. Detail must respond to form. Some areas should be dense and dark. Some should have wider spacing. This contrast makes the detail feel intentional.

5. FACE OR FOCAL FEATURE

If the monster has a face, make the face the scariest and most detailed part.

The face should include:

Deep sockets or recessed focal areas.
Heavy lids, folds, brow shadows, or pressure ridges.
Tiny wrinkles radiating from the eyes or focal points.
Cheeks, jaw, snout, mandibles, plates, or facial masses with dense contour lines.
A mouth or mouth-like area with lip creases, puckering, cracks, ridges, folds, or stretched edges.
Asymmetry between the left and right side.
A stare, expression, or feature arrangement that feels aware and predatory.
A sense that the monster is looking at the viewer, even if it has no human eyes.

If it has eyes:
Make the eyes deep-set and disturbing. Use dark sockets, heavy lids, small sharp pupils, wet highlights, iris rings, red or sickly reflections if appropriate, uneven eye sizes, and tiny wrinkles around the corners. The eyes should feel locked onto the viewer.

If it has many eyes:
Each eye should not be identical. Vary size, openness, direction, lid tension, wetness, and surrounding folds. The cluster should feel organic and unsettling, not decorative.

If it has no eyes:
Give the main feature the same intensity as eyes. This could be a mouth, hole, mask, blank face, antennae cluster, glowing seam, breathing slit, spiral marking, or central ridge. The feature should feel like it is aware.

If it has a mouth:
Avoid random teeth everywhere unless the concept truly needs them. The mouth should have structure: stretched lips, folds, puckering, ridged edges, saliva-like highlights if not gory, shadow inside, and tension around the corners. A tiny puckered mouth can be scarier than a huge open one if it is detailed and wrong.

If it has teeth:
Make teeth irregular but purposeful. Add chips, shadows between teeth, gum-like ridges without gore, worn enamel, cracks, and uneven spacing. Teeth should support the design, not be the whole design.

6. MATERIAL-SPECIFIC DETAIL

The monster can be made of anything, but the material must be obvious through detail.

Rubbery skin:
Smooth-looking at first glance but full of tiny stretched wrinkles, wet shine, rounded swelling, compressed folds, and dents where the surface is under pressure.

Leathery skin:
Dry folds, crosshatching, cracked ridges, rough pores, dark crease shadows, worn raised areas, and deep age lines.

Slimy skin:
Wet highlights on raised areas, sagging folds, reflective streaks, translucent color shifts, sticky-looking crease shadows, but no gore.

Scaly skin:
Layered scales that change size over the form, chipped edges, tiny cracks, dark spaces between scales, raised ridges, and asymmetrical placement.

Chitin:
Segmented armor, scratches, shell ridges, glossy worn highlights, cracks near joints, dark grooves, and overlapping plates.

Fur:
Matted clumps, directional strands, shadowed roots, uneven length, greasy shine, missing patches, and body shape visible underneath.

Bone:
Fine cracks, porous dots, chips, worn edges, dirty shadows in grooves, subtle color changes, and polished high points.

Metal:
Scratches, dents, oxidized edges, grime, seams, warped panels, chipped coating, exposed dark gaps, and cold reflective highlights.

Wood, bark, or plant matter:
Growth rings, bark cracks, raised fibers, root-like wrinkles, sap shine, layered strips, knots, fungus dots, torn leaf edges.

Stone:
Chipped planes, sediment lines, cracks, dust, worn corners, dark crevices, weight, and rough texture.

Smoke, shadow, or spirit matter:
Layered wisps, contour bands, torn edges, inner darkness, translucent folds, drifting scars, and concentrated dark knots where form gathers.

7. SHADING AND LIGHTING

Use detailed 2D horror shading.

Style:
High-detail 2D animated horror frame.
Sharp linework.
Detailed cel shading.
At least three levels of tone: base color, mid shadow, deep shadow.
Soft highlights on raised or wet areas.
Very dark shadows inside sockets, folds, cracks, mouth interiors, joints, seams, holes, and overlapping forms.

The shading must describe form clearly. Shadows should not be random. They should sit under ridges, inside wrinkles, beneath lids, around swollen areas, under sagging tissue, between scales, inside shell gaps, and behind protrusions.

Use strong contrast around the focal feature. The viewer should immediately know where to look.

Highlights:
Add tiny highlights on wet surfaces, polished surfaces, eyes, shell ridges, metal edges, stretched skin, raised wrinkles, teeth, claws, horns, or any feature that catches light. Highlights should be small and controlled. Do not over-light the monster. Horror needs deep shadows.

Color:
Use unsettling but controlled colors. Pale gray, sickly blue, cold green, bruised purple, dead yellow, dark red, ashy brown, dirty beige, blackened teal, oxidized metal, bone white, fungal cream, or other unnatural tones are acceptable. The color should support the monster’s material and mood.

Avoid bright cute color palettes unless twisted into horror through detail, shadow, and expression.

8. ASYMMETRY AND WRONGNESS

The monster must not look perfectly balanced or polished.

Add asymmetry such as:

One eye lower than the other.
One cheek more swollen.
One horn cracked.
One side of the mouth pulled tighter.
One shoulder raised.
One arm longer.
One side more wrinkled.
One plate missing.
One cluster of details denser than the other.
One lid drooping more heavily.
One side of the body smoother because it is stretched, while the other is folded and sagging.

The asymmetry should be subtle enough to feel organic, but strong enough to make the viewer uncomfortable.

Do not make the monster messy for no reason. Wrongness should feel designed.

9. DETAIL HIERARCHY

The monster needs detail everywhere, but not all detail should be equal.

Use this hierarchy:

Most detail:
Face, focal feature, eyes, mouth, hands, claws, head, central body feature.

Medium detail:
Neck, shoulders, chest, upper limbs, silhouette-breaking forms, plates, horns, tendrils.

Lower but still visible detail:
Large body masses, background-facing surfaces, lower limbs, tail, underside, distant parts.

No surface should be blank, but the focal area should clearly have the highest density.

In closeup, show micro-detail:
Pores.
Fine wrinkles.
Tiny cracks.
Small dents.
Thin edge lines.
Tiny dark specks.
Wet highlights.
Raised bumps.
Iris rings.
Crease shadows.
Texture changes across forms.

In full-body view, preserve readability:
Do not let texture destroy silhouette.
Do not make the body a noisy mess.
Keep the outline clear and the inner detail controlled.

10. EXPRESSION AND PRESENCE

The monster must feel aware.

Even if it has no human face, it should seem like it knows the viewer is there.

Possible expressions:
Blank but watching.
Calm and intelligent.
Hungry but restrained.
Confused in an unnatural way.
Smiling without warmth.
Mouth puckered like it is about to whisper.
Eyes too open.
Eyes barely open but still focused.
Featureless face that still feels directed at the viewer.
Head tilted slightly wrong.
Body still, but surface detail suggests tension underneath.

Avoid:
Cute expression.
Silly expression.
Random screaming unless the concept needs it.
Overly exaggerated cartoon anger.
Generic monster roar pose.
Friendly mascot energy.

11. ISOLATION AND NO BACKGROUND

Show only the monster.

No environment.
No room.
No scenery.
No props.
No furniture.
No hallway.
No forest.
No lab.
No text.
No captions.
No logo.
No watermark.
No title.

Use a plain flat single-color backdrop or transparent-style clean presentation. The background should not compete with the design. The monster must be the entire subject.

The monster can be shown as:
Bust closeup.
Head closeup.
Half-body.
Full-body.
Creature sheet pose.
Three-quarter view.
Front-facing stare.
Slightly turned portrait.

If the goal is maximum detail, prefer a closeup or bust view. If the goal is design clarity, use full-body plus one closeup inset, but do not add environmental background.

12. WHAT TO AVOID

Avoid smooth plain skin.
Avoid blank surfaces.
Avoid flat single-tone shading.
Avoid low line density.
Avoid random scratches that do not follow form.
Avoid cute or friendly design.
Avoid clean mascot design unless corrupted by scary detail.
Avoid generic red eyes with no surrounding structure.
Avoid teeth-only horror.
Avoid gore as the main scare.
Avoid exposed organs.
Avoid excessive blood.
Avoid photo-realism.
Avoid realistic human portrait style.
Avoid noisy texture that ignores anatomy.
Avoid overcomplicated clutter that hides the silhouette.
Avoid random limbs without structure.
Avoid symmetrical perfect features.
Avoid soft toy-like proportions unless intentionally corrupted.
Avoid text, subtitles, labels, signatures, logos, and watermarks.

13. FINAL QUALITY CHECK

Before finishing, check the monster against these rules:

Can the silhouette be recognized instantly?
Does the monster work with any race, species, or body plan?
Does every surface have scary detail?
Do the contour lines follow the form?
Are there wrinkles, folds, grooves, cracks, pores, dents, or equivalent material marks?
Is the focal feature intense and unsettling?
Are the eyes or main feature deep, shadowed, and detailed?
Is there asymmetry?
Does the shading have at least three tone levels?
Are the darkest shadows inside the correct recesses?
Are highlights small and controlled?
Does the design avoid gore as the main scare?
Would the monster still look scary with no background?
Would the monster hold up at full zoom?

If any answer is no, add more structure-aware detail, deepen the shadows, increase contour line density, sharpen the focal feature, and make the proportions more uncanny.

FINAL OUTPUT STYLE

High-detail stylized 2D animated horror monster.
Sharp black linework.
Dense form-following texture lines.
Detailed cel shading.
Unsettling asymmetrical anatomy.
Closeup-readable surface detail.
Scary through texture, proportion, expression, and structure.
Isolated monster only.
Plain flat backdrop.
No background scene.
No text.
No gore required.
```

---

## Short Version

Use this when you want the same effect but faster.

```prompt
Design a horror monster. Monster concept: [ANY CREATURE, RACE, SPECIES, BODY PLAN, OR LEAVE BLANK].

Make it universal: the monster can be humanoid, animal, insectoid, aquatic, plant-like, mechanical, ghostly, alien, formless, or completely original.

Apply extreme scary detail to whatever anatomy it has. Every surface must have dense form-following contour lines, wrinkles, folds, grooves, cracks, pores, dents, bumps, scratches, sagging areas, stretched areas, and material-specific texture. No smooth blank areas. No flat surfaces.

The silhouette must be clear but unsettling, with slightly wrong proportions and subtle asymmetry. Add internal pressure somewhere: swollen forms, stretched skin, compressed folds, sagging mass, buckled plates, or tight surfaces pulled over hidden structure.

If it has eyes, make them deep-set, wet-shined, shadowed, intense, and surrounded by fine wrinkles. If it has no eyes, make its main feature carry the same intensity. If it has a mouth, add detailed lip folds, cracks, puckering, ridges, and deep interior shadow. Avoid relying only on teeth.

Use sharp black linework, high-detail 2D animated horror styling, detailed cel shading with at least three tone levels, soft highlights on raised areas, and deep shadows in every socket, crease, joint, fold, crack, seam, or opening.

Show only the monster on a plain flat backdrop. No environment, no props, no scenery, no text, no logo, no watermark.

Avoid smooth skin, low detail, cute expression, random gore, exposed organs, flat shading, photorealism, messy random scratches, and generic monster design.
```

---

## Ultra-Compact Version

```prompt
Universal horror monster design. Any race, species, anatomy, or body plan. Make the monster frightening through dense surface detail, not gore. Every surface must have form-following wrinkles, folds, grooves, cracks, pores, dents, scratches, sagging, stretched areas, or material-specific texture. No blank smooth areas. Strong readable silhouette, subtle asymmetry, wrong proportions, deep shadows, sharp linework, detailed cel shading, wet highlights on raised forms, intense focal feature or eyes. If no eyes, make the main feature equally disturbing. Isolated monster only, plain flat backdrop, no environment, no props, no text, no logo, no watermark.
```

---

## Optional Add-On: More Creature Variety

Add this to force new body plans every time.

```prompt
Vary the body plan each time. The monster may be humanoid, quadruped, insectoid, serpentine, aquatic, avian, plant-like, fungal, mechanical, skeletal, spirit-like, blob-like, many-limbed, faceless, eyeless, masked, armored, soft-bodied, hard-shelled, or abstract. Never repeat the same anatomy twice. Keep the same high level of scary surface detail no matter what body type appears.
```

---

## Optional Add-On: Clean Cutout For Plugin Use

```prompt
Present the monster as a clean isolated cutout suitable for inserting into a scene. Use a plain flat single-color backdrop or transparent-style presentation. Do not include environment, props, shadows from a room, scenery, text, labels, logos, or watermarks. The monster should be readable as a standalone asset.
```

---

## Optional Add-On: Closeup Detail Priority

```prompt
Prioritize closeup-readable detail. The monster should still look detailed when zoomed in on the face, head, torso, main feature, hands, claws, shell, mouth, or eye area. Add pores, fine contour lines, tiny cracks, wet highlights, crease shadows, edge wear, subtle dents, and dense micro-texture that follows the structure underneath.
```

---

## Optional Add-On: No Gore Horror

```prompt
Make the monster scary without gore. Do not use blood, exposed organs, open wounds, dismemberment, or graphic injury as the main source of fear. The horror must come from uncanny anatomy, surface texture, expression, detail density, shadow, asymmetry, and form.
```

---

## Optional Add-On: 2D Animated Style

```prompt
Use a stylized 2D animated horror look with sharp black linework, layered cel shading, controlled highlights, dense inner contour lines, and readable forms. Do not use photorealism. Do not make it look like a 3D render. Keep the design expressive, graphic, and animation-ready.
```

---

## Optional Add-On: Creature Sheet Format

```prompt
Show the monster as a design sheet: one full-body view, one closeup of the main feature or face, and two small expression or detail callouts. Keep the background plain and flat. Do not add environment, story text, labels, logos, or watermarks.
```

---

## Optional Add-On: Hybrid 2D Scene Assets, Props, and Room Recreation Rules

Use this section when the monster belongs inside a scene system where most decorative environment elements are **2D**, while the building structure and physically interactive objects remain **3D**.

The goal is a hybrid horror-animation style:

- The **building itself is 3D**.
- Anything the camera or character physically interacts with is **3D**.
- Furniture is usually **3D**.
- Most non-interactive decorative objects are **2D illustrated assets**.
- Sometimes the scene switches into a fully **2D recreated version of the same room** for stylized shots, flashbacks, rule reveals, monster hallucinations, VHS segments, or storybook-style horror moments.

This keeps scenes visually rich without forcing every background object to be modeled in 3D. It also lets the world match the same detailed 2D horror look as the monster.

---

### Core Rule

```prompt
Build the scene as a hybrid horror environment. The building architecture and interactive objects must be 3D, but non-interactive decorative scene elements should be 2D illustrated cutouts, painted planes, decals, cards, billboards, wall art, or layered parallax assets. The 2D assets must be detailed, scary, and style-matched to the monster: sharp linework, dense texture, cel shading, surface wear, cracks, dirt, scratches, and unsettling imperfections.

Only make objects 3D if the character, camera, physics, lighting, or story must physically interact with them. Otherwise, make them 2D.
```

---

### Universal Setting Rule

The hybrid 2D/3D logic must work in any location, including places with no building, no furniture, and no walls.

```prompt
Apply the hybrid rule to any setting by replacing "the building" with whatever defines the space.

Indoor settings (school, hospital, office, motel, house, mall, bunker, ship interior, station): the shell is the walls, floors, ceilings, doors, windows, stairs and corridors. Keep the shell 3D.

Outdoor built settings (street, parking lot, gas station, playground, porch, courtyard, rooftop): the shell is the ground plane, roads, curbs, fences, walls, poles, facades and any structure the camera moves around. Keep the shell 3D. Buildings seen only in the distance are 2D layers.

Natural settings (forest, campsite, field, beach, swamp, cave, mountain, desert): the shell is the ground, terrain slopes, rock masses, cave walls, water surface, and any trunk, boulder or bank the camera moves around or a character hides behind. Keep the shell 3D. All other vegetation, rocks, debris and scenery are 2D cutouts and layers.

Vehicle settings (car, bus, train, boat, plane, elevator): the shell is the vehicle interior and exterior body. Keep it 3D. Scenery passing the windows is 2D layers.

Water, sky, space or void settings: the shell is whatever surface the camera relates to (seabed, deck, platform, floor plane, the light itself). Keep that 3D. Everything floating, drifting or distant is 2D.

Abstract or dream settings: the shell is the one plane or structure the scene stands on. Keep that 3D. Everything else is 2D illustration.

In every case the same three questions decide 3D versus 2D: does it define the space, does something interact with it, does the camera get close and watch it change. Yes to any: 3D (toon-shaded). No to all: 2D.

The "main rule object" is universal too. Indoors it may be a TV, clipboard, monitor or chalkboard. Outdoors it may be a trail sign, a campsite notice board, a car radio, a ranger map, a lantern, a tent flap, a lifeguard board, a mailbox, a gravestone, a ship's log, a road sign, a bus timetable, a carved tree, or a voice on a walkie-talkie. Whatever displays or delivers the rules in this setting is the main rule object, and it follows the same 3D-when-important rule and the same decay rule.
```

### What Must Stay 3D

The following elements should stay 3D because they define space, collision, camera movement, lighting, or interaction.

```prompt
Keep the building itself 3D. This includes walls, floors, ceilings, stairs, hallways, door frames, windows, rooms, corners, structural beams, columns, roof pieces, exterior facades, porches, balconies, elevators, basements, attics, corridors, and any major architectural geometry that the camera moves through.

Keep interactive objects 3D. If the character can sit on it, open it, push it, hide behind it, collide with it, walk around it, grab it, knock it over, or use it to block a path, it should be 3D.

Keep furniture 3D by default. Chairs, desks, beds, couches, tables, cabinets, lockers, shelves, filing cabinets, hospital beds, exam tables, benches, reception counters, school desks, office cubicles, motel beds, bathroom sinks, toilets, bathtubs, kitchen counters, dining tables, wardrobes, cribs, toy chests, and large storage units should usually be 3D because they affect the usable space of the room.

Keep rule objects 3D if they are central to the scene. TVs, monitors, chalkboards, clipboards, printers, phones, intercoms, doors, mirrors, drawers, lockers, cabinets, radios, emergency signs, elevator panels, vending machines, security monitors, hospital monitors, and other objects that display rules or trigger scares should be 3D if the camera gets close, if the object changes over time, or if it is physically important.

Keep light sources 3D or scene-native. Lamps, fluorescent ceiling lights, exit signs, TV glow, monitor glow, emergency lights, swinging bulbs, car headlights, street lights, and flashlights should have 3D placement so they can affect shadows, mood, and depth.
```

---

### What Should Be 2D

These are non-interactive or decorative elements. They should be illustrated in 2D, placed inside the 3D scene as flat planes, decals, billboards, cards, wall layers, parallax layers, or painted surfaces.

```prompt
Make non-interactive decorative assets 2D. This includes trees, bushes, vines, weeds, grass clumps, wall grime, stains, posters, signs, flyers, wallpaper patterns, decals, graffiti, cracks, scratches, rug patterns, floor stains, dirt trails, dust piles, picture frames, warning labels, wall charts, background books, small trash pieces, scattered paper, old receipts, broken glass decals, spiderwebs, painted shadows, distant background crowds, far silhouettes, far trees, far buildings, background props, and small clutter that does not need collision.

A rug should be 2D unless someone physically rolls it up, hides under it, trips on it, drags it, or reveals something underneath. If it is only there for color, pattern, dirt, or atmosphere, make it a 2D floor decal.

A sign should be 2D unless it swings, falls, is grabbed, blocks the path, or becomes the main rule object. Wall signs, restroom signs, classroom signs, office labels, warning placards, store signs, hallway direction signs, hospital labels, and outdoor street signs can be 2D illustrated planes.

Trees and bushes should usually be 2D if they are scenery, seen through a window, outside a building, along a road, around a school, behind a fence, or part of a background layer. Make them detailed painted cutouts with bark lines, leaf clusters, branch silhouettes, thorns, dead leaves, hanging moss, broken twigs, and layered shading. Only make trees or bushes 3D if the camera walks around them closely, a character hides behind them, branches move in the scene, or they physically block a path.

Small clutter should almost always be 2D unless it affects gameplay or story. Papers, wrappers, chalk dust, labels, stickers, notes, old tape, wall cracks, scuff marks, stains, splinters, rust patches, dirt, puddle shine, floor scratches, and torn posters should be 2D detail layers.
```

---

### Simple Decision Rule

```prompt
Use this decision rule:

If it defines the room shape, keep it 3D.
If it blocks movement, keep it 3D.
If a character sits on it, opens it, grabs it, moves it, hides behind it, or bumps into it, keep it 3D.
If it is furniture, usually keep it 3D.
If it displays a rule and receives closeups, usually keep it 3D.
If it is decoration, texture, atmosphere, far background, wall detail, floor pattern, plant detail, signage, grime, clutter, or scenery, make it 2D.
If it only needs to look scary and not be touched, make it 2D.
```

---

### Hybrid Scene Composition Rules

The scene should feel like a 3D space filled with richly illustrated 2D horror detail.

```prompt
Create the environment as a 3D room or building shell with 2D detail layers placed on surfaces and in space. Use 3D walls, floor, ceiling, corners, door frames, major furniture, and interactive props. Add 2D illustrated assets for everything decorative: grime, posters, signs, rug patterns, trees outside windows, bushes, paper clutter, cracks, stains, floor scuffs, decals, shadow shapes, wall drawings, warning labels, and distant silhouettes.

The 2D assets should not look lazy or flat. They must be drawn with the same scary detail quality as the monster: dense linework, worn edges, stains, scratches, cracks, texture, dirt, shadow shapes, and small imperfections. A 2D sign should have chipped corners, dirty tape, uneven lettering, smudges, sun fading, edge wear, and tiny cracks. A 2D bush should have layered leaves, twisted branches, dead patches, thorn details, shadow pockets, and irregular silhouettes. A 2D rug should have thread texture, stains, frayed edges, warped pattern lines, dust, and darker worn spots where people walked.
```

---

### 2D Asset Detail Standard

Every 2D environmental asset should still feel crafted. Do not allow plain flat shapes.

```prompt
Any 2D scene asset must include form-readable detail, even if it is flat. Use sharp outlines, interior contour lines, layered cel shading, edge damage, surface texture, dirt, dust, scratches, cracks, stains, irregular shapes, and shadow pockets.

For trees:
Use twisted silhouettes, bark grooves, knots, broken branches, root shapes, lichen patches, scratch lines, dead leaves, asymmetrical crowns, dark holes, and layered branch depth.

For bushes:
Use uneven leaf clusters, shadow gaps, thorny stems, dead brown patches, holes in the foliage, curled leaves, layered silhouettes, and dark interior spaces.

For signs:
Use chipped paint, warped boards, rust spots, tape residue, dirty edges, crooked placement, faded lettering, cracks, stains, screw marks, sticker residue, and small scratches. If the sign has text, make the text look in-world, not like a clean overlay.

For posters and flyers:
Use curled corners, torn edges, tape strips, folds, smudges, faded ink, water damage, staple holes, thumbtack marks, and creepy partial imagery.

For rugs and floor decals:
Use woven texture, faded patterns, dirt, footprints, dust, frayed edges, warped geometry, stains, darker worn paths, and subtle shadows painted into the art.

For wall stains and grime:
Use layered dirty shapes, water trails, mold-like edges, uneven opacity, scratch marks, drip patterns, and darker accumulation in corners.

For cracks:
Use branching lines, pressure points, small secondary cracks, chipped edges, dust, shadow inside the crack, and directionality that follows the wall or floor material.

For distant silhouettes:
Use simple readable shapes but with scary edges: uneven limbs, tilted posture, broken outline, shadow merging into the background, and just enough detail to suggest something is wrong.
```

---

### 3D Object Detail Standard

The 3D parts should be simple enough to render well, but not clean or empty. Add 2D detail layers onto them where possible.

```prompt
3D objects should define real space and interaction, but their surfaces can be enriched with 2D overlays. A 3D wall can have 2D cracks, stains, posters, labels, and grime decals. A 3D floor can have 2D scuff marks, dust, water stains, rug patterns, and scratches. A 3D chair can have illustrated scratches, tape, dirt, and worn fabric texture. A 3D TV can have 2D static, cracks, fingerprints, screen burn, dust, labels, and reflection decals.

Keep the 3D geometry clean and readable. Let the 2D artwork carry much of the texture detail. The hybrid style should feel intentional: solid 3D structure plus richly drawn 2D horror surfaces.
```

---

### Furniture Rule

Furniture usually stays 3D.

```prompt
Furniture should usually be 3D because it changes how the scene is staged and how the camera reads the space. Chairs, tables, desks, beds, couches, counters, lockers, cabinets, wardrobes, shelves, carts, cribs, benches, school desks, office cubicles, medical beds, motel furniture, and waiting room seats should be 3D.

However, furniture can use 2D detail overlays. For example:

A 3D chair can have 2D scratches, dirt, ripped fabric, label stickers, shadow decals, and stains.
A 3D bed can have a 2D blanket pattern, wrinkles drawn as texture, stains, thread lines, and torn sheet edges.
A 3D desk can have 2D paper clutter, carved names, scuffs, tape marks, pen marks, and dust.
A 3D couch can have 2D fabric texture, tears, dark seams, stains, and sagging shadow details.

If the furniture is extremely far in the background and will never be approached, it may be simplified as a 2D card or painted background layer, but close or usable furniture should remain 3D.
```

---

### Interactive Object Rule

Objects that can be used or touched must stay 3D.

```prompt
If an object is touched, moved, sat on, opened, closed, pushed, thrown, broken, hidden behind, used as cover, used as a rule object, or used for a scare action, make it 3D.

Examples of 3D interactive objects:
Doors that open.
Chairs that can be sat on.
Drawers that open.
Lockers that slam shut.
Cabinets that swing open.
TVs that crack or turn on.
Phones that ring.
Printers that print rules.
Mirrors that reveal reflections.
Monitors that show rule text.
Hospital beds that move.
Wheelchairs that roll.
Elevator buttons that light up.
Intercom speakers that buzz.
Desks used for hiding.
Tables blocking a hallway.

Examples of 2D non-interactive objects:
A poster on the wall.
A rug pattern on the floor.
A tree outside the window.
A bush near the building.
A warning sign painted on a wall.
A decorative exit arrow that never changes.
A distant shadow on a wall.
A pile of paper used only as background clutter.
A stain under a sink.
A crack in the corner.
A wallpaper pattern.
```

---

### Switching Into Fully 2D Scene Mode

Sometimes the animation should leave the normal 3D scene and show a fully 2D recreation of the same room. This can be used for stylized horror moments, rule reveals, cursed storybook shots, VHS distortions, flashbacks, monster POV, hallucinations, or moments where the room feels like it has become a drawing.

```prompt
Sometimes switch into a fully 2D version of the same scene. When this happens, recreate the room as a 2D illustrated horror background instead of a 3D environment. The 2D scene must still match the original room layout: same doors, same windows, same furniture placement, same rule object, same walls, same major objects, same camera angle, and same lighting direction. It should feel like the room has been redrawn by the horror itself.

In full 2D scene mode, everything becomes illustrated: the architecture, furniture, props, signs, floor, ceiling, lighting, shadows, plants, decorations, and rule objects. However, the image must still preserve depth using perspective lines, parallax layers, foreground/midground/background separation, shadow gradients, and scale.

Use full 2D scene mode for:
A cursed rule appearing.
A monster hallucination.
A flashback.
A storybook-style warning.
A VHS or analog horror cutaway.
A security-camera corruption moment.
A nightmare version of the room.
A final-rule sequence where reality becomes illustrated.
A sudden freeze-frame where every object has drawn detail.
A moment where the scene looks like a hand-drawn warning image.

The 2D recreated room must not become a generic background. It must clearly be the same room as the 3D scene, translated into a detailed 2D horror illustration.
```

---

### 2D Room Recreation Detail

When the scene becomes fully 2D, it should become more detailed and more disturbing, not simpler.

```prompt
For a fully 2D room recreation, draw the room with strong perspective, sharp linework, dense environmental texture, and horror-level detail. Use the same layout as the 3D room but intensify the drawn qualities:

Walls should show cracks, grime, nail holes, stains, peeling paint, uneven panels, shadowed corners, and strange marks.
Floors should show scratches, dust, footprints, tile cracks, old stains, warped reflections, dirt trails, and worn paths.
Ceilings should show vents, water damage, flickering light halos, cracks, hanging wires, dust, and dark corners.
Doors should have chipped edges, finger marks near handles, dents, locks, peepholes, scuffs, dark gaps underneath, and warped panels.
Windows should have streaks, reflection lines, dust, cracks, fingerprints, taped corners, and distorted silhouettes outside.
Furniture should have scratches, sagging shadows, chipped corners, stains, fabric texture, dents, torn edges, and creepy negative space underneath.
Plants, trees, and bushes should have detailed leaves, twisted stems, dead pieces, dark holes, roots, bark texture, branch lines, and asymmetrical growth.
Signs and posters should have torn edges, faded print, stains, tape, crooked placement, and linework that makes them feel aged.
Rule objects should become the most detailed object in the shot, with cracks, glow, static, ink smear, chalk dust, screen burn, handwritten distortion, or warped reflections.

The 2D room should feel like the same room, but more cursed, more expressive, and more controlled by the horror style.
```

---

### Hybrid Shot Types

Use different asset treatment depending on the shot.

```prompt
Wide shot:
Use 3D architecture for depth and scale. Use 2D plants, signs, wall grime, posters, rugs, distant objects, trees outside windows, background silhouettes, floor marks, and far clutter. Keep furniture as simplified 3D shapes with 2D detail overlays.

Medium shot:
Use 3D furniture and rule objects. Add 2D decals for scratches, labels, dust, grime, stains, signs, paper clutter, wall cracks, and object detail. Make the rule object readable.

Closeup:
The main object should be 3D if it changes, moves, or matters to the scene, but its surface detail can be 2D illustrated texture: cracks, screen pixels, fingerprints, ink smears, paper fibers, dust, scratches, dents, chalk marks, stains, label residue, and tiny shadows.

Monster shot:
The monster can be 2D, with dense detail, placed inside the 3D scene as a billboard, cutout, sprite, or fully illustrated layer. If the shot switches into 2D scene mode, the monster and room should share the same illustration style.

Transition shot:
Use a moment where the 3D room freezes, flickers, or glitches, then redraws itself as a fully 2D version. Keep the same composition so the audience recognizes the room.
```

---

### Scene Consistency Rule

The audience should never feel like the scene changed location by accident.

```prompt
When switching between 3D hybrid mode and full 2D scene mode, preserve the exact room identity. The audience must understand that this is the same place, not a new background.

Keep consistent:
Room layout.
Door positions.
Window positions.
Furniture arrangement.
Main rule object location.
Camera direction.
Lighting direction.
Color palette.
Major stains, cracks, posters, signs, plants, and props.
Monster or threat position if present.

Change only the rendering style, not the geography. In 3D mode, the room is spatial and interactive. In 2D mode, the room becomes an illustrated horror version of itself.
```

---

### Full Hybrid Environment Prompt

Use this as a direct add-on to the monster prompt.

```prompt
Create a hybrid horror animation scene for this monster.

The building itself must be 3D: walls, floor, ceiling, hallways, rooms, stairs, door frames, windows, structural pieces, and major architecture. Anything interactive must be 3D. Furniture stays 3D by default, including chairs, tables, desks, beds, couches, cabinets, lockers, shelves, counters, and large objects that shape the room. Rule objects, scare objects, doors, mirrors, TVs, monitors, printers, phones, and anything the story uses must be 3D if it is touched, opened, moved, broken, watched, or used for a closeup.

Everything decorative or non-interactive should be 2D illustrated: trees, bushes, grass, vines, signs, posters, flyers, wall cracks, grime, stains, rugs, floor patterns, wallpaper, decals, dust, clutter, papers, stickers, distant silhouettes, background objects, exterior scenery, far plants, warning labels, scratches, spiderwebs, and painted shadow shapes. These 2D assets must be detailed and horror-styled: sharp linework, cel shading, dirt, chips, torn edges, cracks, surface wear, dense texture, and unsettling imperfections.

Use 2D assets to enrich the 3D scene, not replace the whole space. Place them as wall decals, floor decals, painted planes, billboards, layered parallax cards, poster planes, window-view layers, surface textures, or background cutouts. The scene should feel like solid 3D architecture filled with detailed 2D horror illustration.

Only make an object 3D if it defines space, blocks movement, supports furniture interaction, displays a rule, triggers a scare, affects lighting, receives closeup camera focus, or physically matters to the scene. If it is just decoration, atmosphere, texture, far background, plant detail, signage, clutter, or surface detail, make it 2D.

Sometimes switch into a fully 2D recreated version of the same room. When this happens, redraw the exact same room layout as a detailed 2D horror illustration: same walls, same doors, same windows, same furniture placement, same rule object, same signs, same plants, same stains, same camera angle, same lighting direction. Use this for cursed-rule moments, flashbacks, monster hallucinations, VHS corruption, nightmare cuts, storybook warnings, or final-rule scenes. The full 2D version must feel like the same room translated into a more disturbing illustrated style, not a random new background.

In the fully 2D version, everything becomes illustrated, including architecture and furniture, but preserve perspective and depth. Add more drawn detail: wall cracks, dust, grime, warped signs, torn posters, rug fibers, scratched floors, chipped furniture, creepy plant silhouettes, dark corners, shadow pools, distorted reflections, and dense linework. The rule object should be the most detailed item in the shot.

Avoid making every small prop 3D. Avoid flat empty 2D props. Avoid switching to a 2D room that does not match the 3D room. Avoid clean generic backgrounds. Avoid text floating over the scene unless it is on an in-world object. Avoid random decorative clutter with no style. Every 2D asset should look intentionally drawn, dirty, worn, and scary.
```

---

### Ultra-Short Hybrid Rule

```prompt
Hybrid scene rule: 3D building, 3D furniture, 3D interactive objects, 3D rule objects when important. Everything decorative or non-interactive becomes detailed 2D: trees, bushes, signs, rugs, posters, grime, cracks, stains, plants, clutter, decals, far background, and surface detail. Sometimes switch into a fully 2D illustrated recreation of the same room, preserving the exact layout, camera angle, furniture placement, rule object, lighting direction, and major details.
```

## Optional Add-On: 3D Objects Rendered With 2D Cel-Shading (Toon-Shaded 3D)

There is a third asset type between "pure 3D" and "pure 2D": **a 3D model rendered to look like a 2D drawing**. This is the tent-and-lantern look in the reference frame: a real 3D tent with volume, correct perspective and a moving light inside it, but shaded with flat colour bands, hard-edged highlights, a dark outline and no smooth gradients, so it sits perfectly beside the hand-drawn 2D trees and bushes behind it.

DreadRules needs this whenever a 3D object would otherwise look like a clean computer render next to illustrated scenery. The rule is simple: **anything that must be 3D is still drawn in 2D style**. The object is 3D in geometry only. Its surface is 2D.

---

### Why This Mode Exists

```prompt
A plain realistic 3D object next to a 2D illustrated background breaks the picture, in any setting. A tent next to painted trees, a chair next to a painted poster, a boat hull next to a painted sea, a car next to painted buildings: whatever must be 3D so it can be walked around, opened, lit from inside, or filmed in a slow push-in must still look like it was drawn by the same hand that drew the 2D scenery. Render all 3D objects with 2D cel-shading: flat colour steps instead of smooth gradients, a hard terminator line between light and shadow, one or two bright hard-edged highlight shapes, a dark ink outline around the silhouette and along major creases, and drawn-on surface detail (seams, stitches, scratches, dirt, labels) as 2D texture layers.

This applies no matter what the object is or where the scene is. The tent and lantern are one example. The same treatment goes on a hospital bed, a school locker, a motel TV, a car, a boat, a well, a gravestone, a cave rock the character hides behind, a lifeguard chair, a bus seat, a mailbox, or the building shell itself.
```

### When To Use Toon-Shaded 3D

```prompt
Use toon-shaded 3D for anything in any setting that must be 3D:

Structures the camera moves around: tents, tarps, sheds, huts, cabins, porches, kiosks, booths, gazebos, bus shelters, walls, door frames, window frames, roofs, hull and decks, cave masses, large boulders, well heads, fences a character climbs.
Light sources with a visible body: lanterns, lamps, flashlights, candles in holders, fire pits, headlights, street lamps, screens, exit signs, glowing machines.
Furniture and fixtures that are close to camera or physically used: chairs, beds, desks, couches, lockers, cabinets, counters, exam tables, benches, picnic tables, bunks, pews, bus seats.
Rule objects in any setting: TVs, monitors, printers, clipboards, chalkboards, phones, intercoms, mirrors, doors, vending machines, notice boards, trail signs that matter, radios, mailboxes, gravestones, ship's logs, road signs that change.
Vehicles: cars, buses, trains, boats, carts, wheelchairs, gurneys, bikes.
Containers: coolers, crates, boxes, bins, barrels, chests, suitcases, lockers, coffins.
Large props a character hides behind, climbs, pushes, opens or knocks over.
The shell of the space itself (building, terrain mass, vehicle body, platform) when it shares the frame with 2D scenery.

Do not use toon-shaded 3D for:
Trees, bushes, grass, leaves, vines, reeds, coral, far rocks (keep them 2D cutouts).
Signs, posters, flyers, labels, rugs, floor patterns, wall grime, cracks, stains (keep them 2D decals).
Far background, skyline, distant buildings, distant hills, distant silhouettes (keep them 2D layers).
Tiny clutter that is never touched (keep it 2D).
```

### The Look, Defined Precisely

```prompt
Toon-shaded 3D objects must follow these rules:

Colour banding: use two to four flat tones per surface, a lit tone, a mid tone, a shadow tone, and optionally a deep core shadow. No smooth gradients across the form. The boundary between tones is a hard or very slightly softened edge.

Terminator line: the line where light turns into shadow must be clean and readable, and must bend around the real 3D form so the object still reads as a volume.

Highlights: one or two hard-edged highlight shapes on the brightest part of the surface, placed where the light source actually is. On a tent this is a long bright stripe down the sunlit face and a glow patch where the lantern is inside. On a lantern it is a sharp rim on the metal and a flat bright window on the glass.

Outline: a dark ink outline around the outer silhouette, and thinner interior lines along major creases, seams, panel edges, zippers, poles, hinges, frames and corners. Outline thickness should be slightly heavier on the outer edge and thinner inside, matching the 2D monster linework.

Drawn surface detail: stitches, seams, tape, scratches, dents, dirt, rust, labels, stickers, fabric weave, tent-pole sleeves, fingerprints, dust and water stains are 2D texture layers painted onto the 3D surface. They must follow the UVs so they bend with the form. They must match the horror detail standard: worn, dirty, chipped, uneven, never clean.

Light through surfaces: fabric, paper, frosted glass and thin plastic must glow from inside when a light is behind them. Render the glow as a flat bright shape with a soft but still banded falloff, not a photoreal subsurface effect. A lantern inside a tent produces a warm flat patch on the tent wall, with the silhouette of whatever is inside the tent visible as a dark shape.

Cast shadows: hard-edged, flat, single dark tone, slightly cooler than the surface shadow. A tent casts one clean shadow shape on the ground. Objects inside the tent cast silhouettes onto the fabric.

Rim light: optional thin bright line along the edge facing a secondary light (moonlight, TV glow). Keep it flat and hard, never a soft glow.

Specular: none, or a single tiny flat dot on glass, metal, wet plastic or eyes. Never a smooth broad shine.

Texture resolution: high enough that a closeup on a seam or a scratch still shows crisp drawn detail.
```

---

### Matching The 2D Assets

```prompt
The toon-shaded 3D objects and the 2D cutouts must look like one drawing.

Match line weight: the outline on the 3D tent must be the same thickness and darkness as the outline on the 2D trees beside it.
Match palette: the 3D object's lit, mid and shadow tones must come from the same colour family as the 2D background layers in that scene.
Match light direction: the hard terminator on the 3D objects and the painted shadow sides of the 2D cutouts must agree on where the light is.
Match detail density: a 3D chair with drawn scratches must have about the same amount of surface detail as the 2D poster above it.
Match edge quality: both 2D and 3D edges should be crisp with no anti-aliased blur or soft 3D depth-of-field unless the shot calls for it.
Match grain and post: the whole frame gets the same film grain, vignette, chromatic shift and VHS or static effects, so 2D and 3D pieces are tied together at the end.
```

---

### Horror Behaviour Of Toon-Shaded 3D Objects

```prompt
Because these objects are real 3D, they can do things 2D cutouts cannot. Use that for fear.

A tent can breathe: the fabric flexes slightly as if something inside is inhaling. The lantern glow inside shifts and a second silhouette appears on the wall beside the first.
A lantern can swing: its light sweeps across 2D trees and the hard shadows rotate with it.
A chair can turn: it rotates a few degrees between cuts, never seen moving.
A TV can crack: the crack decal grows across its 3D screen while the glow flickers through it.
A door can open: a few centimetres at a time with each rule.
A cooler can be opened: the lid lifts, the inside is pitch black, a flat dark shape where the contents should be.
A locker can slam: with a hard sound sting and a one-frame outline flash.

Keep the motion stiff and sparse. The cel-shading already makes objects feel like a drawing; small, rare, unexplained motion makes a drawing feel alive, which is the scare.
```

---

### Full Toon-Shaded 3D Prompt

```prompt
Render every 3D object in this scene with 2D cel-shading so it matches the hand-drawn 2D scenery and the 2D monster.

The object keeps its true 3D geometry, perspective, volume, cast shadows and ability to be walked around, opened, lit from inside, rotated or pushed. Its surface is drawn, not rendered: two to four flat colour bands, a clean terminator line between light and shadow that wraps the form, one or two hard-edged highlight shapes placed where the real light is, a dark ink outline around the silhouette, thinner ink lines along seams, creases, panels, poles, frames and edges, and no smooth gradients or broad soft shine.

All surface detail is painted 2D texture that follows the form: stitches, seams, tape, zippers, scratches, dents, rust, dirt, dust, stains, labels, stickers, fabric weave, fingerprints and wear. Detail must be worn, dirty and uneven, matching the monster's horror detail standard. Closeups must show crisp drawn detail.

Thin materials (tent fabric, paper, frosted glass, plastic) glow when lit from behind, as flat warm shapes with banded falloff, and show the silhouettes of whatever is behind them. Cast shadows are hard-edged flat single-tone shapes. Optional rim light is a thin hard line, not a glow.

Line weight, palette, light direction, detail density, edge crispness and final grain must match the 2D cutouts in the same frame so that 3D objects and 2D layers read as one drawing.

Apply this to tents, lanterns, lamps, furniture, rule objects, TVs, monitors, doors, lockers, cabinets, vehicles, containers, large props, and the building shell. Keep trees, bushes, signs, posters, rugs, grime, cracks, stains, far background and tiny clutter as 2D cutouts and decals.

Avoid: photoreal lighting, smooth gradients, soft specular shine, physically based materials, ambient occlusion blur, depth-of-field blur, glossy plastic look, clean untextured surfaces, outlines that are thicker or thinner than the 2D assets, and any 3D object that looks like it came from a different art style than the background.
```

---

### Ultra-Short Toon-Shaded 3D Rule

```prompt
Anything that has to be 3D is still drawn in 2D: flat colour bands, hard terminator, hard highlight shapes, dark ink outline, painted worn surface detail, flat hard cast shadows, flat inner glow through fabric or glass. Match line weight, palette and light direction to the 2D cutouts so the whole frame reads as one drawing.
```

---

### Plugin Implementation: Toon Material For DreadRules (React Three Fiber)

This is the material every interactive 3D object in DreadRules should use by default. It gives banded lighting, a hard highlight, an inner-glow uniform for fabric lit from inside, and takes a painted detail texture. Outlines come from a second inverted-hull pass so they match the 2D linework.

```tsx
// src/r3f/materials/ToonHorrorMaterial.tsx
import { extend } from '@react-three/fiber'
import { shaderMaterial } from '@react-three/drei'
import { Color, Texture, Vector3 } from 'three'

export const ToonHorrorMaterial = shaderMaterial(
  {
    uLit: new Color('#7fb8e8'),
    uMid: new Color('#3f6ea8'),
    uShadow: new Color('#1c2f52'),
    uCore: new Color('#0b1322'),
    uLightDir: new Vector3(0.4, 0.8, 0.3),
    uHighlightCut: 0.86,
    uGlow: new Color('#ffb15c'),
    uGlowPos: new Vector3(0, 0.6, 0),
    uGlowRadius: 1.4,
    uGlowStrength: 0.0,
    uDetail: null as Texture | null,
    uDetailStrength: 0.9,
    uFear: 0.0,
  },
  `varying vec3 vNormalW;
   varying vec3 vPosW;
   varying vec2 vUv;
   void main() {
     vUv = uv;
     vNormalW = normalize(mat3(modelMatrix) * normal);
     vPosW = (modelMatrix * vec4(position, 1.0)).xyz;
     gl_Position = projectionMatrix * viewMatrix * vec4(vPosW, 1.0);
   }`,
  `uniform vec3 uLit, uMid, uShadow, uCore, uLightDir, uGlow, uGlowPos;
   uniform float uHighlightCut, uGlowRadius, uGlowStrength, uDetailStrength, uFear;
   uniform sampler2D uDetail;
   varying vec3 vNormalW;
   varying vec3 vPosW;
   varying vec2 vUv;
   void main() {
     vec3 n = normalize(vNormalW);
     vec3 l = normalize(uLightDir);
     float ndl = dot(n, l) * 0.5 + 0.5;

     // flat colour bands, no gradients
     vec3 col = uCore;
     if (ndl > 0.30) col = uShadow;
     if (ndl > 0.52) col = uMid;
     if (ndl > 0.70) col = uLit;

     // one hard-edged highlight shape
     vec3 v = normalize(cameraPosition - vPosW);
     vec3 h = normalize(l + v);
     float spec = dot(n, h);
     if (spec > uHighlightCut) col = mix(col, vec3(1.0), 0.55);

     // inner glow through thin material (lantern inside a tent)
     float d = distance(vPosW, uGlowPos);
     float g = 1.0 - smoothstep(uGlowRadius * 0.55, uGlowRadius, d);
     g = floor(g * 3.0) / 3.0;              // banded falloff, stays drawn
     col = mix(col, uGlow, g * uGlowStrength);

     // painted 2D detail: seams, dirt, scratches (dark multiply + light lines)
     vec4 det = texture2D(uDetail, vUv);
     col = mix(col, col * det.rgb, det.a * uDetailStrength);

     // fear drains colour and deepens shadow
     float grey = dot(col, vec3(0.3, 0.59, 0.11));
     col = mix(col, vec3(grey) * 0.8, uFear * 0.45);

     gl_FragColor = vec4(col, 1.0);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`
)

export const ToonHorror = extend(ToonHorrorMaterial)
```

```tsx
// src/r3f/ToonObject.tsx
// Wrap any 3D mesh: cel-shaded surface + inverted-hull ink outline that matches 2D line weight.
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BackSide, Texture, Vector3 } from 'three'
import { ToonHorror, ToonHorrorMaterial } from './materials/ToonHorrorMaterial'

type Props = {
  geometry: React.ReactNode          // e.g. <boxGeometry args={[1.6, 1.1, 1.6]} />
  lit: string; mid: string; shadow: string; core: string
  detail?: Texture | null             // painted seams/dirt/scratches, alpha = strength
  glowPos?: [number, number, number]  // lantern position for inner glow
  glowStrength?: number               // 0 = off, 1 = full
  fear?: number                       // 0..1 from the scare director
  outline?: number                    // world-unit outline thickness, match 2D line weight
  breathe?: boolean                   // tent "something inside is inhaling"
  position?: [number, number, number]
}

export function ToonObject({
  geometry, lit, mid, shadow, core, detail = null,
  glowPos = [0, 0.6, 0], glowStrength = 0, fear = 0,
  outline = 0.035, breathe = false, position = [0, 0, 0],
}: Props) {
  const mat = useRef<InstanceType<typeof ToonHorrorMaterial>>(null)
  const grp = useRef<THREE.Group>(null)
  const glow = useRef(new Vector3(...glowPos))

  useFrame((state, delta) => {
    if (!mat.current) return
    mat.current.uFear = fear
    mat.current.uGlowStrength = glowStrength
    // lantern flicker: steps, not smooth, so it still reads as drawn
    if (glowStrength > 0) {
      const f = Math.floor((Math.sin(state.clock.elapsedTime * 9.0) * 0.5 + 0.5) * 3) / 3
      mat.current.uGlowRadius = 1.2 + f * 0.35 + fear * 0.3
      mat.current.uGlowPos = glow.current
    }
    // breathing: fabric flexes once every few seconds, bigger as fear rises
    if (breathe && grp.current) {
      const s = 1 + Math.max(0, Math.sin(state.clock.elapsedTime * 0.8)) * 0.012 * (1 + fear * 3)
      grp.current.scale.set(s, 1, s)
    }
  })

  return (
    <group ref={grp} position={position}>
      {/* ink outline: inverted hull, flat black, back faces only */}
      <mesh scale={1 + outline}>
        {geometry}
        <meshBasicMaterial color="#0a0a0f" side={BackSide} />
      </mesh>
      {/* cel-shaded surface */}
      <mesh>
        {geometry}
        <ToonHorror
          ref={mat}
          key={ToonHorrorMaterial.key}
          uLit={lit} uMid={mid} uShadow={shadow} uCore={core}
          uDetail={detail}
          uDetailStrength={detail ? 0.9 : 0}
        />
      </mesh>
    </group>
  )
}
```

```tsx
// src/examples/campsiteTent.tsx — the reference-frame setup: toon 3D tent + lantern, 2D tree cutouts behind
import { ToonObject } from '../r3f/ToonObject'
import { Billboard2D } from '../r3f/Billboard2D'   // flat plane with a painted 2D cutout, faces camera

export function CampsiteTent({ fear }: { fear: number }) {
  return (
    <>
      {/* 2D cutouts: trees and bushes, never 3D */}
      <Billboard2D src="/art/pine_tree_a.png" position={[-4, 0, -6]} height={6} />
      <Billboard2D src="/art/pine_tree_b.png" position={[3.5, 0, -7]} height={6.5} />
      <Billboard2D src="/art/bush_dead.png" position={[-2.2, 0, -3.5]} height={1.2} />

      {/* 3D tent, drawn as 2D: blue fabric with an orange lantern glow inside */}
      <ToonObject
        geometry={<sphereGeometry args={[1.5, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />}
        lit="#8fd0f5" mid="#3d86c8" shadow="#1d4a82" core="#0d2246"
        glowPos={[0.3, 0.5, 0.2]} glowStrength={0.9}
        fear={fear} breathe outline={0.04}
        position={[0, 0, 0]}
      />

      {/* 3D lantern on a crate, both toon-shaded, both can be picked up or knocked over */}
      <ToonObject
        geometry={<boxGeometry args={[0.6, 0.6, 0.6]} />}
        lit="#b8c8dc" mid="#6f86a6" shadow="#38506e" core="#1a2738"
        fear={fear} outline={0.03} position={[2.6, 0.3, 0.4]}
      />
      <ToonObject
        geometry={<cylinderGeometry args={[0.16, 0.2, 0.42, 12]} />}
        lit="#ffe9a8" mid="#f2b24c" shadow="#8a5a1c" core="#3a2408"
        fear={fear} outline={0.025} position={[2.6, 0.82, 0.4]}
      />
    </>
  )
}
```

How this maps to the rules above: the sphere-cap tent is real geometry, so the camera can orbit it and the scare director can make it breathe. Its surface is four flat bands plus a banded orange glow, so it reads as a drawing next to the painted trees. The inverted hull gives the same dark ink edge as the 2D cutouts. Swap `uDetail` for a painted seams-and-dirt texture to meet the horror detail standard in closeups.

A second asset type for the hybrid table in the scene section:

| Asset type | Geometry | Surface | Use for |
|---|---|---|---|
| Pure 2D cutout | Flat plane | Painted | Trees, bushes, signs, posters, rugs, grime, far background, clutter |
| Toon-shaded 3D | Real 3D mesh | Cel-shaded, ink outline, painted detail | Tents, lanterns, furniture, rule objects, doors, vehicles, containers, building shell |
| Full 2D room | Flat layered illustration | Painted | Cursed-rule moments, hallucinations, VHS cutaways, nightmare recreation of the same room |

## Negative Prompt

```prompt
smooth plain skin, blank surfaces, flat shading, low detail, low line density, cute, friendly, mascot-like, generic demon, generic zombie, generic alien, random teeth everywhere, gore, blood, exposed organs, dismemberment, photorealism, realistic photo, 3D render, blurry, messy random scratches, noisy texture that does not follow form, perfect symmetry, clean beauty portrait, soft toy design, background scene, room, hallway, forest, laboratory, props, furniture, captions, subtitles, text, logo, watermark, signature
```

---

## Recommended Full Stack Prompt

Use this final version when you want the strongest result.

```prompt
Design a horror monster. Monster concept: [ANY CREATURE, RACE, SPECIES, BODY PLAN, OR LEAVE BLANK].

The monster can be any anatomy or material: humanoid, animal, insectoid, aquatic, reptilian, plant-like, fungal, mechanical, skeletal, spiritual, alien, formless, masked, armored, soft-bodied, hard-shelled, many-limbed, eyeless, faceless, floating, crawling, or impossible.

Make it frightening through dense scary detail, not gore. Every visible surface must be covered in form-following detail: wrinkles, folds, grooves, cracks, pores, dents, scratches, bumps, sagging areas, stretched areas, compressed areas, edge wear, material marks, and tiny imperfections. No smooth blank areas. No flat single-tone surfaces.

All detail must follow the underlying structure. Lines curve around bulges, gather inside folds, stretch over tight surfaces, break across cracks, sink into sockets, and wrap around limbs, plates, shells, or masses. Do not add random scratches. Every line must describe form.

The silhouette must be readable and memorable, but slightly wrong. Use subtle asymmetry, strange proportions, swollen forms, compressed features, sagging weight, tense surfaces, or internal pressure. The monster should feel like a real structure that has been distorted.

If it has eyes, make them deep-set, wet-shined, shadowed, intense, and surrounded by fine wrinkles. If it has no eyes, make the main feature carry the same intensity. If it has a mouth, add folds, puckering, cracks, ridges, stretched edges, and deep interior shadow. Avoid relying only on teeth.

Use high-detail stylized 2D animated horror styling, sharp black linework, detailed cel shading with at least three tone levels, small wet highlights on raised areas, and deep shadow in every socket, fold, seam, joint, crack, hole, mouth, or recess.

Show only the monster. Plain flat backdrop. No environment, no scenery, no props, no text, no logo, no watermark.

Avoid gore, exposed organs, smooth skin, low detail, cute expression, photorealism, 3D render look, random teeth, generic monster design, perfect symmetry, messy texture, and background scenes.
```