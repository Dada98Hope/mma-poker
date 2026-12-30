// What a fighter grew up doing. Strikers and grapplers finish fights differently (engine/bout.js).
export const ARTS = [
  { id: 'box', name: 'Boxing', kind: 'strike', share: 10 },
  { id: 'kick', name: 'Kickboxing', kind: 'strike', share: 12 },
  { id: 'thai', name: 'Muay Thai', kind: 'strike', share: 12 },
  { id: 'karate', name: 'Karate', kind: 'strike', share: 5 },
  { id: 'tkd', name: 'Taekwondo', kind: 'strike', share: 3 },
  { id: 'wrestle', name: 'Wrestling', kind: 'grapple', share: 17 },
  { id: 'bjj', name: 'Jiu-jitsu', kind: 'grapple', share: 15 },
  { id: 'sambo', name: 'Sambo', kind: 'grapple', share: 6 },
  { id: 'judo', name: 'Judo', kind: 'grapple', share: 6 }
];
/** What each country is known for. */
export const HOME_ART = { US: 'wrestle', BR: 'bjj', TH: 'thai', JP: 'judo', KR: 'tkd', KZ: 'sambo', UA: 'sambo', CU: 'wrestle', MX: 'box', PR: 'box', GB: 'box', IE: 'box', PH: 'box', MA: 'kick', FR: 'judo', CZ: 'thai' };
export const artOf = id => ARTS.find(a => a.id === id);
export const KIND_NOTE = {
  strike: 'Striker: drops men with 35 damage in one hand instead of 40, and the referee steps in sooner once they’re down.',
  grapple: 'Grappler: beat a man with a straight or better and he taps with 30 health left or less. Against others it takes 15.'
};
