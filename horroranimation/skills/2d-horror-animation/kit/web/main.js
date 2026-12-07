// Wiring only. Edit world.js (the set), story.js (the shots) and cast.js (the people).
import { connect, setDrawers, setUI, rig } from './engine.js';
import { drawChar, drawFx } from './cast.js';
import { drawSprite } from './sprites.js';
import './beast.js';   // v0.12: procedural monsters (any body plan)
// ?story=dread (env STORY=dread) = DreadRules scene-only mode (dreadstory.js + dreadset.js, driven by web/plan.js). Default = the Night Desk example.
const DREAD = new URLSearchParams(location.search).get('story') === 'dread';
const ST = await import(DREAD ? './dreadstory.js' : './story.js'), WORLD = await import(DREAD ? './dreadset.js' : './world.js');
import { drawUI } from './ui.js';

setDrawers({ drawChar, drawFx, drawSprite });
setUI(drawUI);
WORLD.build();
rig.finalize();
connect({ story: ST, applyWorld: WORLD.applyWorld });
window.ready = true;
window.SHOTS = ST.SHOTS; window.N = ST.N;   // read by tools/scene_audit.mjs
import { SKIN_NAMES } from './ui.js'; window.SKINS = SKIN_NAMES;
