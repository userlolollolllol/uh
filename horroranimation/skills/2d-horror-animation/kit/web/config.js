// Format + frame rate. 9:16 Short by default. For 16:9 long-form set W = 1920, H = 1080.
// render.mjs, the audit, thumbnails and the engine all read this file.
export const W = 1080, H = 1920, FPS = 30;
// Time of day. 'night' (default) or 'day'. Pick per run:  MODE=day node render.mjs frames "0-1869"   (every tool honours MODE)
// or in the browser:  index.html?mode=day   or at runtime:  window.setMode('day').  The story code does not change: the engine maps
// each light preset to its daylight twin (night->day, sick->dayIn, candle->dayIn, blackout->dayDim). See references/SHADERS.md.
const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
export const MODE = (q && q.get('mode')) || (typeof process !== 'undefined' && process.env && process.env.MODE) || 'night';
