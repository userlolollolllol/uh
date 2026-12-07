// bestiary.js (v0.12): ready-made monsters. Use by name: beastActor('id', 'kraken', pos, {heading, t}). Copy one and change fields to make your own.
// Full field list: references/MONSTERS.md. Colours are hex. height = metres.
export const BESTIARY = {
  // ---- tentacle monsters
  kraken: { plan: 'tentacle', height: 2.6, skin: '#3f5f6a', belly: '#b8c8b0', accent: '#a83a52', pattern: 'mottled', eyes: { n: 2, col: '#ffe070', pupil: 'hslit' }, tentacles: { n: 9, len: 1.1, core: 'mass', stance: 'rise' } },
  eyebeast: { plan: 'tentacle', height: 2.2, skin: '#6a3a50', belly: '#c89aa0', accent: '#d8c040', pattern: 'veins', eyes: { n: 7, col: '#e8d860', pupil: 'slit' }, tentacles: { n: 7, len: 0.9, core: 'eye', stance: 'rise', tip: 'eye' } },
  maweater: { plan: 'tentacle', height: 2.0, skin: '#5a4a3a', belly: '#c0a078', accent: '#8a2a3a', pattern: 'warty', eyes: { n: 3, col: '#ff6a40', layout: 'row' }, tentacles: { n: 8, len: 0.9, core: 'maw', stance: 'sprawl', tip: 'maw' } },
  ceilingthing: { plan: 'tentacle', height: 2.8, skin: '#2e3a3a', belly: '#6a7a72', accent: '#b04a5a', pattern: 'slime', eyes: { n: 5, col: '#e8ffa0', layout: 'cluster' }, tentacles: { n: 10, len: 1.2, core: 'mass', stance: 'hang' } },
  tentacleface: { plan: 'biped', height: 2.3, skin: '#4a6a5a', belly: '#9ab08a', accent: '#7a3a5a', head: 'bulb', build: 'bulky', pattern: 'slime', wings: 'bat', wingCol: '#2e4038', eyes: { n: 3, col: '#ffd030', layout: 'three' }, tentacles: { n: 6, where: 'face', len: 0.3, suckers: false }, hands: 'claws', garb: 'rags' },
  shoggoth: { plan: 'blob', height: 2.2, skin: '#1e2a26', belly: '#3a4a40', accent: '#c04a60', pattern: 'slime', lumps: 9, eyes: { n: 9, col: '#d8ff70', pupil: 'round' }, tentacles: { n: 5, tip: 'maw' } },
  // ---- v0.13 skull-headed stalkers (long jaw, saw teeth, frayed rags, rim outline)
  jawman: { plan: 'biped', height: 2.4, build: 'gaunt', skin: '#cf9d8c', belly: '#e6bfae', dark: '#6a4040', head: 'wolfskull', headScale: 1.35, headTilt: 0, jawOpen: 0.85, headYaw: -0.55, eyes: { col: '#ff2418', pupil: 'round', size: 1.5, glow: true }, hands: 'strands', strandCol: '#6a5a58', garb: 'frayed', garbCol: '#1a2238', trophy: 'catskull', armLen: 1.4, footScale: 1.7, thick: 0.62, legStyle: 'plantigrade', rim: '#ffffff', extra: { ribs: true } },
  stagwalker: { plan: 'biped', height: 2.8, build: 'gaunt', skin: '#b8a898', belly: '#d8cabc', dark: '#4a3e3a', head: 'deerskull', headScale: 1.3, jawOpen: 0.5, eyes: { col: '#ffe040', pupil: 'hslit', size: 1.3, glow: true }, hands: 'strands', strandCol: '#3a302c', garb: 'frayed', garbCol: '#241c1c', horn: '#d8ccb0', armLen: 1.5, footScale: 1.5, thick: 0.6, rim: '#ffffff', extra: { ribs: true }, pose: 'loom' },
  gatorman: { plan: 'biped', height: 2.2, build: 'lean', skin: '#6a8a5a', belly: '#d0d0a0', head: 'gator', headScale: 1.25, jawOpen: 0.55, pattern: 'scales', eyes: { col: '#ffd020', pupil: 'slit', size: 1.2 }, hands: 'claws', garb: 'frayed', garbCol: '#3a2a20', tail: 'lizard', legStyle: 'digitigrade', rim: '#ffffff' },
  // ---- humanoid races
  orc: { plan: 'biped', height: 2.2, build: 'bulky', skin: '#5a7a42', head: 'orc', pattern: 'warty', eyes: { col: '#ff4a30', pupil: 'round', lid: 0.35 }, garb: 'armor', garbCol: '#4a4038', hands: 'claws' },
  goblin: { plan: 'biped', height: 1.1, build: 'lean', skin: '#7a8a3a', head: 'orc', headScale: 1.5, ears: 'long', eyes: { col: '#ffe040', lid: 0.3 }, garb: 'loincloth', garbCol: '#5a4030', pose: 'crouch' },
  lizardman: { plan: 'biped', height: 2.0, build: 'lean', skin: '#4a7a4a', belly: '#c8c880', head: 'croc', pattern: 'scales', legStyle: 'digitigrade', tail: 'lizard', eyes: { col: '#e8d020' }, garb: 'loincloth', garbCol: '#5a3a2a', spines: true },
  deepone: { plan: 'biped', height: 2.0, build: 'hunched', skin: '#4a6a7a', belly: '#b8c8a8', accent: '#8a4a6a', head: 'fish', pattern: 'slime', legStyle: 'plantigrade', hands: 'claws', eyes: { col: '#e8e8a0', pupil: 'round' }, tail: 'fish', spines: true, armLen: 1.2 },
  ghoul: { plan: 'biped', height: 1.85, build: 'lean', skin: '#8a9a88', head: 'ghoul', pattern: 'veins', eyes: { col: '#e0e8d0', pupil: 'void', glow: false }, extra: { ribs: true, sores: 3 }, hands: 'fingers', armLen: 1.25, pose: 'reach', garb: 'rags', garbCol: '#3a3238' },
  werewolf: { plan: 'biped', height: 2.2, build: 'hunched', skin: '#5a4a42', head: 'wolf', pattern: 'fur', legStyle: 'digitigrade', tail: 'lizard', eyes: { col: '#ffc030', pupil: 'slit' }, hands: 'claws', armLen: 1.2, garb: 'loincloth', garbCol: '#3a3034' },
  minotaur: { plan: 'biped', height: 2.5, build: 'bulky', skin: '#6a4a3a', head: 'bull', pattern: 'fur', legStyle: 'hoof', eyes: { col: '#ff5a30', pupil: 'round' }, garb: 'loincloth', garbCol: '#4a3a30', tail: 'whip' },
  demon: { plan: 'biped', height: 2.3, build: 'bulky', skin: '#8a2a2a', belly: '#c06a50', head: 'demon', pattern: 'cracks', legStyle: 'hoof', wings: 'bat', tail: 'whip', eyes: { col: '#ffe040' }, accent: '#ffa030', hands: 'claws' },
  imp: { plan: 'biped', height: 0.9, build: 'lean', skin: '#9a3a4a', head: 'demon', headScale: 1.6, horns: 'spikes', wings: 'bat', tail: 'whip', legStyle: 'digitigrade', eyes: { col: '#ffe040' } },
  mantis: { plan: 'biped', height: 2.3, build: 'lean', skin: '#6a8a3a', belly: '#c8d890', head: 'insect', pattern: 'chitin', arms: 4, hands: 'pincer', legStyle: 'digitigrade', wings: 'insect', eyes: { col: '#2a2a1a' }, armLen: 1.2, pose: 'reach' },
  cyclops: { plan: 'biped', height: 3.2, build: 'bloated', skin: '#8a7a68', head: 'cyclops', pattern: 'warty', eyes: { col: '#e8e0b0', pupil: 'round', glow: false }, garb: 'loincloth', garbCol: '#5a4a38', hands: 'fingers' },
  bonewalker: { plan: 'biped', height: 2.0, build: 'lean', skin: '#d0c8aa', head: 'skull', extra: { ribs: true }, eyes: { col: '#80ffb0' }, hands: 'fingers', garb: 'rags', garbCol: '#3a3a3a', armLen: 1.1, pose: 'reach' },
  mothman: { plan: 'biped', height: 2.2, build: 'lean', skin: '#5a5048', head: 'insect', pattern: 'fur', wings: 'moth', wingCol: '#6a5a4a', eyes: { col: '#ff3030' }, legStyle: 'digitigrade', accent: '#c8b090' },
  harpy: { plan: 'biped', height: 1.9, build: 'lean', skin: '#8a7a6a', head: 'bird', wings: 'bat', hands: 'claws', legStyle: 'digitigrade', pattern: 'scales', eyes: { col: '#ffd030', pupil: 'round' } },
  wendigo: { plan: 'biped', height: 2.8, build: 'lean', skin: '#3a2e2e', head: 'skull', horns: 'antlers', pattern: 'veins', extra: { ribs: true }, eyes: { col: '#ff6a40' }, hands: 'fingers', armLen: 1.5, pose: 'reach', legStyle: 'digitigrade' },
  stitched: { plan: 'biped', height: 2.1, build: 'bulky', skin: '#8a9a78', head: 'human', pattern: 'mottled', extra: { stitches: true, sores: 2 }, eyes: { col: '#e8e0c0', pupil: 'dot', glow: false }, hands: 'fingers', garb: 'rags', garbCol: '#3a3a44' },
  faceless: { plan: 'biped', height: 2.6, build: 'lean', skin: '#d8d4cc', head: 'bulb', armLen: 1.6, hands: 'fingers', garb: 'robe', garbCol: '#16161c', pose: 'loom', eyes: { n: 0 }, tentacles: { n: 4, len: 0.8, where: 'back' } },
  // ---- beasts
  hound: { plan: 'quad', height: 1.1, skin: '#2e2a2e', head: 'wolf', pattern: 'veins', tail: 'whip', eyes: { col: '#ff3a30' }, teeth: 'many', extra: { ribs: true } },
  boar: { plan: 'quad', height: 1.2, build: 'bulky', skin: '#5a4638', head: 'bull', horns: 'spikes', pattern: 'fur', tail: 'whip', legStyle: 'hoof', eyes: { col: '#ff5030', pupil: 'round' } },
  crawler: { plan: 'quad', height: 1.0, build: 'lean', skin: '#9aa090', head: 'ghoul', legStyle: 'plantigrade', length: 0.32, pattern: 'veins', hands: 'claws', eyes: { col: '#ffffff', pupil: 'void', glow: false } },
  spider: { plan: 'arachnid', height: 1.8, skin: '#2e2432', head: 'insect', pattern: 'stripes', accent: '#c02a3a', eyes: { n: 8, layout: 'spider', col: '#ff4040', pupil: 'round' } },
  scorpion: { plan: 'arachnid', height: 1.5, skin: '#8a6a3a', head: 'insect', pattern: 'chitin', legs: 6, eyes: { n: 2, col: '#201810', pupil: 'none', glow: false } },
  wyrm: { plan: 'serpent', height: 2.6, length: 1.1, skin: '#4a5a3a', belly: '#c8c090', head: 'croc', pattern: 'scales', eyes: { col: '#ffd020' }, thick: 1.3 },
  centipede: { plan: 'serpent', height: 1.4, length: 1.4, skin: '#7a3a2a', head: 'insect', pattern: 'chitin', legs: 20, eyes: { col: '#101010', pupil: 'none', glow: false } },
  leech: { plan: 'serpent', height: 1.6, length: 1.0, skin: '#3a3040', head: 'bulb', pattern: 'slime', mouth: 'none', eyes: { n: 0 }, thick: 1.4 },
  // ---- amorphous + spectral
  fleshheap: { plan: 'blob', height: 2.0, skin: '#a8706a', belly: '#d8a8a0', accent: '#702030', pattern: 'veins', lumps: 8, limbs: 6, eyes: { n: 6, col: '#f0e8d0', pupil: 'round', glow: false }, extra: { sores: 2 }, hands: 'fingers' },
  ooze: { plan: 'blob', height: 1.4, skin: '#4a8a4a', belly: '#9ad890', pattern: 'slime', lumps: 6, eyes: { n: 3, col: '#f0ffa0', pupil: 'dot' } },
  wraith: { plan: 'wraith', height: 2.3, garbCol: '#1a1822', skin: '#1a1822', belly: '#c8d0d8', eyes: { col: '#9affe0' }, pose: 'reach' },
  reaper: { plan: 'wraith', height: 2.8, garbCol: '#101014', skin: '#101014', belly: '#e0dccc', eyes: { col: '#ff4030' }, float: 0.2, wings: 'skeletal' },
};
