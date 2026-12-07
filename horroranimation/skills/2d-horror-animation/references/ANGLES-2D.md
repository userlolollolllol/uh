# 2D Angle Prompt for DreadRules

Single paste-ready prompt (about 1,000 words). It tells any AI, engine or artist how to produce the full angle set for 2D characters, monsters and assets that live inside DreadRules 3D scenes. Fill the variables, then paste the whole block.

```prompt
SUBJECT: [character, monster, or asset name, or leave blank to invent one]
TYPE: [character / monster / asset]
STYLE: [high-detail 2D animated horror by default]
SETTING: [any, or NONE]

Produce a complete multi-angle 2D sheet for this subject so it can be placed inside a 3D scene with a moving camera and never look like a flat card turning. This prompt is universal: it works for any body plan (humanoid, quadruped, insect, blob, floating head, tree, machine, formless), any material, any setting and any art tool. Replace every example with whatever this subject actually has.

PART 1: BUILD THE MASTER FIRST

Before drawing any angle, reduce the subject to four to eight simple volumes: spheres, boxes, cylinders, cones, wedges. Fix the landmarks that must agree across every view: a vertical centerline, an eye line or focal-feature line, a mouth line, shoulder line, hip line and base line, plus the position of every asymmetric mass (a swollen cheek, a heavy shoulder, a cracked horn, a missing eye). Draw these as horizontal guides across the whole sheet. Every angle sits on the same guides at the same scale. Rotate the volumes, not the drawing, then hang the surface detail back onto the rotated volumes so wrinkles, folds, scales, bark, seams and scratches wrap around the new form. Light direction stays fixed in the world, not on the page: the lit side is the side facing the scene light, so it moves across the subject as the subject turns.

PART 2: THE ANGLE SET FOR CHARACTERS AND MONSTERS

Draw eight yaw directions at eye level: front (0), front three-quarter right (45), side right (90), back three-quarter right (135), back (180), back three-quarter left (225), side left (270), front three-quarter left (315). Add three pitch tiers for the front and front three-quarter views: low angle with the camera 30 degrees below the eye line, eye level, and high angle with the camera 30 degrees above. Add a separate head-only closeup set at higher resolution for front, front three-quarter, side and low-angle front. Total baseline: 24 body views plus 4 closeup heads. Minimum if budget is tight: front, front three-quarter, side, back three-quarter and back at eye level, plus a low-angle front for the monster.

Only mirror the left-side views from the right-side views if the subject is flip-safe. It is flip-unsafe if it has any one-sided mark, text, a held object or an asymmetric mass. Most horror subjects are flip-unsafe by design, so draw all eight yaws for the main monster and only mirror extras that stay on screen under one second.

PART 3: HOW TO MAKE EACH ANGLE

Front: centerline straight. Both focal features equal distance from center but slightly different in size and lid tension. Highest line density on the face: wrinkles radiate from the eyes, long cheek contour arcs, mouth folds, neck bands. Feet or base points splayed slightly. Never a perfectly mirrored face.

Front three-quarter: centerline curves toward the far side. Near eye larger and lower, far eye partly hidden behind the nose, snout or central ridge. Near cheek bulge breaks the silhouette. Near shoulder lower and closer, far arm mostly hidden. Near-side contour lines are long and wrap around the edge; far-side lines compress into tight short arcs. This is the most-used angle, so give it the most care.

Side: true profile, one eye set back from the face edge, no far eye peeking. Profile line reads clearly from forehead to throat. Spine curve visible, near arm over the torso, near leg in front. Cheek wrinkles become vertical stacks, neck bands fully horizontal, back of the head fully textured.

Back three-quarter: no eyes, at most the edge of a socket. Ear or ear-equivalent is the main landmark, jaw a small hook. Spine and shoulder blades define the torso. The back of the skull, shell, hood or cowl gets as much texture as the face.

Back: spine centerline straight, no face, heels visible, asymmetric masses appear on the mirrored side. Use the back as a horror opportunity: a seam, a hole, a wrong patch, a second feature.

Low angle: eye line moves up the head, undersides of jaw, chin, belly, hands and feet visible and textured with throat folds, palm creases and underside plates. Feet large, head small, brow overhang shadows the eyes. This is the looming shot; make it the highest-resolution asset.

High angle: eye line moves down, top of skull and shoulder tops visible and textured, head large, feet small, spine foreshortened, shadows pool under brow, nose and chin.

Closeup heads: pore-level detail, iris rings, lid creases, wet highlights, every fold shadowed.

PART 4: ASSETS

Assets need fewer views. Far trees, bushes, grass, smoke and far silhouettes: one billboard view that always faces the camera, never closer than five meters. Near trees and bushes a character passes or hides behind: either two crossed cards at 90 degrees or four drawn yaws. Posters, signs on walls, rugs, grime, cracks, stains, decals: one fixed-plane view locked to the surface, plus a near top-down version for anything on the floor. Free-standing signs and standing props: front and back, side optional. Rule objects that receive closeups: front at three sizes (wide, medium, closeup) and one decay state per rule stage, so damage carries forward. Every asset view keeps the horror detail standard: chipped edges, dirt, torn corners, worn paint, dense linework, no blank shapes.

PART 5: CONSISTENCY AND OUTPUT

Every view uses the same palette, line weight, volumes, landmarks, scale and light logic. Name each file as subject_yaw_pitch_state, for example monster_Y045_P-30_fear7. Plain flat single-color backdrop on every view, no environment, no props, no text, no logo, no watermark. Each view must hold up at full zoom and must read instantly in silhouette.

Avoid: the same drawing scaled or flipped and called a new angle, blank backs of heads, both eyes visible in a true side view, level shoulders in three-quarter view, perfect symmetry, smooth untextured surfaces, undersides left empty in low angle, far eye not pushed behind the nose, light that stays on the same side of the page in every view, and any view that changes the subject's proportions or palette.
```