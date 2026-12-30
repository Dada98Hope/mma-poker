# MMA-Poker

An MMA career where the fights are heads-up poker. Your chips are your health. Built on Poke-Box-Er.

    npm run dev       # http://localhost:3200
    npm test
    npm run balance   # how fights end, by weight and length
    npm run careers   # whole careers, simulated: when the calls come, titles, defences

No dependencies; needs Node only for the server and tests. The career is saved in the browser.

**The way up.** Amateur at 16, your country's national league from 18, the WFA when they call, then one trial fight in the UFC. Impress and you stay. Three defeats in a row and you're sent down a step.

- `public/js/engine/` the poker: `bout.js` holds the fight rules and their numbers (hands per round, knockdowns, stoppages, submissions), `bot.js` the opponents
- `public/js/career/world.js` the three organizations: rosters, rankings, matchmaking, who is signed, called up, released and retired. Its past is simulated from 1993. Sizes are in `ORGS`
- `public/js/career/career.js` your side of it: weeks, offers, calls, the trial, titles
- `public/js/career/legacy.js` the history books: records, yearbooks and the GOAT formula, all added up from a log of every professional fight
- `public/js/career/greats.js` the fighters you have retired, kept after their careers are gone
- `public/js/data/` weight classes, fighting backgrounds, the national leagues, and names, towns and halls for 28 countries
- `public/js/data/changelog.js` the version and What's new; add an entry and set the same version in `package.json` for every release
- `public/js/transfer.js` moving a career to another device as a file or a code
- `public/js/ui/` the gym and the octagon
- `public/js/prefs.js` the settings and their allowed values; themes are in `css/themes.css`, card faces and backs in `css/cards.css` and `cards/`
