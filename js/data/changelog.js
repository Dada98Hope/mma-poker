// Every release, newest first. The first entry is the version shown in the main menu.
// When releasing, add an entry here and set the same version in package.json (a test checks they match).
export const CHANGELOG = [
  {
    version: '1.1.1', date: '2026-12-30', title: 'Finishes',
    changes: ['Records now show finishes: knockouts, stoppages and submissions in one number.']
  },
  {
    version: '1.1.0', date: '2026-12-30', title: 'New faces, new names',
    changes: [
      'Thousands of new first names and surnames across all 28 countries.',
      'Almost four times as many nicknames.'
    ]
  },
  {
    version: '1.0.0', date: '2026-12-30', title: 'Into the cage',
    changes: [
      'An MMA career from sixteen-year-old amateur to UFC champion, one week at a time. Every fight is heads-up poker: your chips are your health.',
      'Three organizations to climb: your national league, the WFA and the UFC. Each has its own rankings, champion, contenders and history since it was founded.',
      'At least 24 fighters in every division. They are signed, promoted, released and retire, with or without you.',
      'Matchmaking with a reason: moving up, defending your place, contender fights and title fights.',
      'Three rounds, five for a title. Knockouts, referee stoppages and submissions, and strikers and grapplers who get them in different ways.',
      'Built on Poke-Box-Er 1.10, with its opponents, themes, cards, saves and history books.'
    ]
  }
];

export const VERSION = CHANGELOG[0].version;
