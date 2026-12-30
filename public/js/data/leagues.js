// The three organizations a professional climbs through. Every country has a national league of its own; all of those are made up.
const LEAGUES = {
  US: ['American Fight League', 'AFL'], CA: ['Maple Cage Championship', 'MCC'], MX: ['Liga Mexicana de MMA', 'LMM'], PR: ['Isla Fight League', 'IFL'], CU: ['Liga Cubana de MMA', 'LCM'],
  BR: ['Liga Brasil de Luta', 'LBL'], AR: ['Liga Argentina de MMA', 'LAM'], CO: ['Combate Andino', 'CAN'], GB: ['British Cage League', 'BCL'], IE: ['Emerald Cage League', 'ECL'],
  DE: ['Deutsche Käfig Liga', 'DKL'], FR: ['Ligue Française de MMA', 'LFM'], IT: ['Lega Italiana MMA', 'LIM'], ES: ['Liga Ibérica de MMA', 'LIB'], PL: ['Polska Liga Klatki', 'PLK'], UA: ['Ukrainian Cage League', 'UCL'],
  KZ: ['Steppe Fighting League', 'SFL'], JP: ['Nippon Cage', 'NPC'], PH: ['Pilipinas Cage League', 'PCL'], TH: ['Siam Fight League', 'SIF'], AU: ['Southern Cross MMA', 'SCM'], KR: ['Hanguk Fighting League', 'HFL'],
  GH: ['Gold Coast MMA', 'GCM'], NG: ['Naija Cage League', 'NCL'], ZA: ['Protea Fighting Championship', 'PFC'], MA: ['Atlas Fight League', 'ATL'], CZ: ['Czech Cage League', 'CCL'], SK: ['Tatra Cage League', 'TCL']
};
export const leagueOf = country => { const [name, short] = LEAGUES[country]; return { name, short }; };
