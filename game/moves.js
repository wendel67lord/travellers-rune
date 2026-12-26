// Every weapon's moves: [wind-up pose, strike pose, how the cut looks]. Rules and drawing both read this.
// wide: flat arc (direction, tilt), thrust: straight ahead, down: from overhead, spin: all the way round
const H = { in: .8 };
export const POSES = {
  slashR: [{ twist: -1.25, arm: -2.35, in: .3, bend: .3, tool: -.95, yaw: -.4, off: -.35, lean: -.02 }, { twist: 1.15, arm: -1.05, in: .4, tool: .4, yaw: .45, off: .25, lean: .28, crouch: .09 }, ['wide', 1, -.45]],
  slashL: [{ twist: 1.2, arm: -.8, in: .5, bend: .5, tool: .4, yaw: .5, off: .2, lean: .16, crouch: .1 }, { twist: -1.1, arm: -2.15, in: .1, tool: -.5, yaw: -.5, off: -.3, lean: .04 }, ['wide', -1, .45]],
  cross: [{ twist: -1.6, arm: -1.5, in: .15, bend: .15, tool: 0, yaw: -.9, off: -.5, lean: .06, crouch: .06 }, { twist: 1.45, arm: -1.5, in: .4, tool: .03, yaw: .8, off: .35, lean: .16, crouch: .12 }, ['wide', 1, 0]],
  crossL: [{ twist: 1.45, arm: -1.5, in: .5, bend: .3, tool: 0, yaw: .8, off: .3, lean: .08 }, { twist: -1.4, arm: -1.5, in: .1, tool: .03, yaw: -.8, off: -.35, lean: .16, crouch: .1 }, ['wide', -1, 0]],
  stab: [{ twist: -.8, arm: -.5, bend: .9, in: .25, tool: .02, off: -.5, lean: -.04 }, { twist: .55, arm: -1.55, in: .55, tool: .02, off: .4, lean: .42, crouch: .08 }, ['thrust']],
  jab: [{ twist: -.45, arm: -.75, bend: 1.05, in: .35, tool: 0, off: -.6, obend: .8, lean: .1 }, { twist: .4, arm: -1.55, in: .5, tool: .02, off: -.4, obend: .8, lean: .24 }, ['thrust']],
  double: [{ twist: -1, arm: -2.3, off: -2.1, in: -.1, oin: -.1, bend: .4, obend: .4, tool: -.7, lean: -.08 }, { twist: .3, arm: -1.05, off: -1.05, in: .85, oin: .85, tool: .3, yaw: .5, lean: .4, crouch: .12 }, ['double']],
  over: [{ arm: -2.9, in: .3, bend: .35, tool: -2.2, off: -.5, lean: -.22, hx: -.1 }, { arm: -.95, in: .3, tool: .55, off: .2, lean: .48, crouch: .14 }, ['down']],
  high: [{ twist: -.7, arm: -1.15, bend: .9, in: .25, tool: -.18, lean: -.08 }, { twist: .5, arm: -1.85, in: .55, tool: -.02, lean: .3 }, ['thrust', .35]],
  low: [{ twist: -.7, arm: -.35, bend: .8, in: .25, tool: .2, lean: .1, crouch: .1 }, { twist: .5, arm: -1.2, in: .55, tool: .28, lean: .46, crouch: .2 }, ['thrust', -.35]],
  sweepR: [{ twist: -1.45, arm: -1.75, ...H, tool: -.45, yaw: -.7, lean: -.04 }, { twist: 1.35, arm: -1.3, in: .85, tool: .12, yaw: .55, lean: .3, crouch: .12 }, ['wide', 1, -.2]],
  sweepL: [{ twist: 1.35, arm: -1.2, ...H, tool: .1, yaw: .6, lean: .14, crouch: .1 }, { twist: -1.35, arm: -1.7, ...H, tool: -.2, yaw: -.6, lean: .12, crouch: .06 }, ['wide', -1, .25]],
  chop: [{ twist: -.3, arm: -2.95, ...H, bend: .3, tool: -2.1, lean: -.26, hx: -.1 }, { twist: .2, arm: -1, ...H, tool: .5, lean: .54, crouch: .2 }, ['down']],
  chopR: [{ twist: -1.05, arm: -2.5, in: .75, tool: -1.6, yaw: -.4, lean: -.14 }, { twist: .9, arm: -1, ...H, tool: .45, yaw: .3, lean: .46, crouch: .14 }, ['wide', 1, -.85]],
  chopL: [{ twist: 1.05, arm: -2.5, in: .75, tool: -1.6, yaw: .4, lean: -.1 }, { twist: -.9, arm: -1, ...H, tool: .45, yaw: -.3, lean: .46, crouch: .14 }, ['wide', -1, -.85]],
  butt: [{ twist: 1, arm: -1.1, ...H, bend: .4, tool: .9, yaw: .9, lean: -.05 }, { twist: -.8, arm: -1.5, ...H, tool: 1.5, yaw: -.4, lean: .34, crouch: .08 }, ['thrust', -.1]],
  haul: [{ twist: -.6, arm: -1.6, ...H, tool: -.1, lean: .5, crouch: .1 }, { twist: .35, arm: -.55, in: .7, bend: .9, tool: -.15, lean: -.28, crouch: .16 }, ['wide', 1, -.1]],
  spin: [{ twist: -1.1, arm: -1.45, ...H, tool: .05, yaw: -.6, lean: .12, crouch: .12 }, { twist: -.3, arm: -1.5, ...H, tool: .05, yaw: -.3, lean: .14, crouch: .16 }, ['spin']],
  sheathe: [{ twist: .55, arm: -.35, in: .75, bend: .7, tool: 2.3, off: -.55, oin: .45, obend: .5, lean: .24, crouch: .2, hx: .2 }, { twist: .5, arm: -.35, in: .75, bend: .7, tool: 2.4, off: -.55, oin: .45, obend: .5, lean: .1, crouch: .1 }, ['none']],
  scoop: [{ twist: -.4, arm: -.5, in: .5, tool: 1, lean: .5, crouch: .22 }, { twist: .35, arm: -2, in: .5, tool: -.9, lean: -.15 }, ['none']],
  jabL: [{ twist: -.5, arm: -1.15, off: -.95, bend: .7, obend: 1, in: .25, oin: .25, lean: .1 }, { twist: .7, arm: -1.05, off: -1.55, bend: .9, in: .25, oin: .5, lean: .24 }, ['none']],
  crossR: [{ twist: .75, arm: -.9, off: -1.2, bend: 1, obend: .7, in: .2, oin: .3, lean: .06 }, { twist: -1, arm: -1.57, off: -.95, obend: .9, in: .55, oin: .25, lean: .36, crouch: .06 }, ['none']],
  upperL: [{ twist: -.6, arm: -1.1, off: -.1, bend: .9, obend: 1.2, in: .25, oin: .35, lean: .38, crouch: .26 }, { twist: .7, arm: -.8, off: -2.5, bend: .9, obend: .45, in: .25, oin: .45, lean: -.16 }, ['none']],
  gutR: [{ twist: .8, arm: -.25, off: -1.1, bend: 1.1, obend: .9, in: .2, oin: .3, lean: .3, crouch: .24 }, { twist: -.75, arm: -1.12, off: -.9, bend: .1, obend: .9, in: .5, oin: .25, lean: .5, crouch: .28 }, ['none']],
  hookL: [{ twist: -1, arm: -1.1, off: -1.3, bend: .9, obend: .7, in: .25, oin: -.55, lean: .08 }, { twist: 1.15, arm: -.9, off: -1.5, bend: .9, obend: .55, in: .25, oin: 1, lean: .2, crouch: .08 }, ['none']],
  headR: [{ twist: 1.25, arm: -.7, off: -1.35, bend: 1.25, obend: .3, in: -.1, oin: .35, lean: -.22, crouch: .14 }, { twist: -1.25, arm: -1.72, off: -.4, obend: .6, in: .6, lean: .56, crouch: .1 }, ['none']],
  bash: [{ twist: -.1, arm: -.3, bend: .6, off: -1.2, oin: .5, obend: 1, tool: -.4, lean: .1, crouch: .14 }, { twist: -.75, arm: .2, bend: .5, off: -1.6, oin: .35, tool: -.3, lean: .4, crouch: .1 }, ['none']],
};
// One move. wind: when it lands, chain: earliest follow-up, end: free again, arc: half-width of the hit, step: speed forward
export const mv = (pose, wind, chain, end, dmg, reach, arc, step, o) => ({ pose, wind, chain, end, dmg, reach, arc, step, ...o });
const S = { strong: true }, same = (n, m) => Array(n).fill(m), flip = (n, a, b) => Array.from({ length: n }, (_, i) => i % 2 ? b : a);
const quick = (pose, wind, end, dmg, reach, arc, step) => mv(pose, wind, end, end, dmg, reach, arc, step, { track: true, push: .7, stop: .02 }); // part of a flurry: stays on its target
export const SWINGS = {
  fist: [mv('jabL', .05, .13, .23, 5, 1.5, .75, 1.6, { stop: .025 }), mv('crossR', .055, .14, .25, 5, 1.65, .7, 2.4, { stop: .025 }), mv('upperL', .07, .16, .28, 7, 1.5, .7, 2, { stop: .03 }), mv('gutR', .07, .16, .28, 7, 1.5, .7, 2.2, { stun: .01, stop: .03 }), mv('hookL', .06, .16, .28, 7, 1.5, 1, 2, { stop: .03 }), mv('headR', .13, .3, .44, 14, 1.75, .7, 3.4, { ...S, stun: .4, push: 6.5 })],
  sword: [mv('slashR', .06, .2, .28, 12, 2.1, 1.1, 2.4), mv('slashL', .06, .2, .28, 12, 2.1, 1.1, 2.4), mv('cross', .07, .22, .3, 13, 2.2, 1.45, 2.4), mv('stab', .09, .3, .4, 18, 2.5, .55, 4, S)],
  dagger: [mv('jab', .04, .15, .21, 8, 1.55, .6, 2), mv('slashL', .04, .15, .21, 8, 1.5, .95, 2), mv('jab', .04, .15, .21, 8, 1.55, .6, 2), mv('double', .06, .21, .3, 14, 1.7, 1, 3)],
  katana: [mv('slashL', .05, .19, .27, 13, 2.8, 1.1, 2.6), mv('slashR', .05, .19, .27, 13, 2.8, 1.1, 2.6), mv('cross', .09, .3, .4, 21, 3.1, 1.5, 4, S)],
  spear: [mv('high', .12, .33, .41, 15, 3.4, .22, 1.4), mv('low', .12, .33, .41, 15, 3.4, .22, 1.4), mv('sweepR', .16, .4, .52, 19, 2.9, 1.3, 1, S)],
  spade: [mv('sweepR', .12, .34, .42, 11, 2.1, 1, 2.4), mv('sweepL', .12, .34, .42, 11, 2.1, 1, 2.4), mv('chop', .18, .42, .54, 16, 2.1, .6, 2.4, S)],
  axe: [mv('chopR', .27, .64, .72, 27, 2, .75, 2.2, S), mv('chopL', .27, .64, .72, 27, 2, .75, 2.2, S), mv('chop', .33, .76, .9, 36, 2.1, .5, 2.4, S)],
  mace: [mv('slashR', .23, .53, .61, 21, 1.9, .9, 2, S), mv('slashL', .23, .53, .61, 21, 1.9, .9, 2, S), mv('over', .32, .7, .84, 30, 2, .7, 3.4, S)],
  claymore: [mv('sweepR', .3, .7, .8, 31, 2.9, 1.35, 1.8, S), mv('sweepL', .3, .7, .8, 31, 2.9, 1.35, 1.8, S), mv('chop', .36, .8, .95, 40, 3, .6, 2, S)],
  halberd: [mv('sweepR', .25, .6, .7, 22, 3.2, 1.05, 1.4, S), mv('butt', .13, .36, .46, 15, 2.2, .6, 2), mv('chop', .3, .7, .84, 29, 3.3, .5, 1.6, S)],
};
// Heavy attacks. hits: how many normal blows it is worth. wait: seconds before that weapon can do another
export const HEAVY = {
  fist: { name: 'Haymaker', hits: 6, stamina: 35, wait: 4.5, moves: [...[['jabL', 5], ['crossR', 5], ['upperL', 7], ['gutR', 7], ['hookL', 7]].map(([q, d], i) => ({ ...quick(q, i ? .05 : .14, i ? .125 : .22, d, 1.75, .9, 4), full: true })), mv('headR', .26, .62, .62, 28, 2, .9, 6, { strong: true, track: true, full: true, stun: 1, push: 13 })] },
  sword: { name: 'Flurry rush', hits: 5, stamina: 30, wait: 3, moves: [...flip(4, 'slashR', 'slashL').map((q, i) => quick(q, i ? .05 : .16, i ? .14 : .25, 12, 2.4, 1.2, 5)), mv('cross', .07, .4, .4, 12, 2.6, 1.5, 5, { ...S, track: true })] },
  dagger: { name: 'Shadow step', hits: 7, stamina: 30, wait: 3, moves: [...same(6, 0).map((_, i) => ({ ...quick(i % 2 ? 'slashL' : 'jab', i ? .035 : .14, i ? .1 : .2, 8, 1.8, 1, 1.5), ...(i ? {} : { blink: 5.5 }) })), mv('double', .08, .4, .4, 8, 1.9, 1.1, 3, { ...S, track: true })] },
  katana: { name: 'Drawn moon', hits: 5, stamina: 30, wait: 3, moves: [mv('cross', .1, .34, .34, 0, 0, 0, 0, { dash: 19, quiet: true }), mv('sheathe', .42, .7, .7, 13, 0, 0, 0, { marks: 5, strong: true })] },
  spear: { name: 'Hail of points', hits: 4, stamina: 30, wait: 3, moves: [quick('high', .15, .24, 15, 3.4, .35, 2), quick('low', .06, .16, 15, 3.4, .35, 2), quick('high', .06, .16, 15, 3.4, .35, 2), mv('stab', .22, .55, .55, 15, 3.9, .35, 13, S)] },
  spade: { name: 'Grave dirt', hits: 3, stamina: 30, wait: 3, moves: [mv('scoop', .3, .46, .46, 11, 2.4, .9, 0, { dirt: 4.6, dirtArc: .6, blind: 3, push: .5 }), mv('chop', .2, .5, .5, 22, 2.4, .8, 4, S)] },
  axe: { name: 'Woodsplitter', hits: 4, stamina: 45, wait: 6, moves: [mv('chop', .52, 1, 1, 108, 2.7, 1, 0, { ...S, leap: 6.6, glide: 4.6, quake: true, crack: true })] },
  mace: { name: 'Bell toll', hits: 5, stamina: 45, wait: 6, moves: [mv('over', .6, 1.05, 1.05, 105, 3.6, 3.2, 0, { ...S, quake: true, ring: true, stun: 1.8 })] },
  claymore: { name: 'Whirling gale', hits: 4, stamina: 45, wait: 6, moves: [...same(3, 0).map((_, i) => mv('spin', i ? .12 : .34, i ? .3 : .52, i ? .3 : .52, 31, 3, 3.2, 1.6, { spin: 1, push: 1.4 })), mv('chop', .2, .6, .6, 31, 3.2, 1, 3, { ...S, quake: true })] },
  halberd: { name: 'Reaper', hits: 5, stamina: 45, wait: 6, moves: [mv('haul', .34, .6, .6, 22, 4.6, 1, 0, { pull: 1.7 }), mv('chop', .3, .75, .75, 88, 3.4, .8, 1, { ...S, quake: true })] },
};
export const BASH = mv('bash', .08, .34, .4, 7, 1.7, .9, 6, { strong: true, push: 9, stamina: 15 });
