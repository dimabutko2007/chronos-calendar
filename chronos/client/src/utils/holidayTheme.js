export const HOLIDAY_THEMES = ['national', 'religious', 'seasonal', 'observance', 'default'];

export const HOLIDAY_THEME_LABELS = {
  national: 'State holiday',
  religious: 'Religious holiday',
  seasonal: 'Seasonal holiday',
  observance: 'Memorial / observance',
  default: 'Holiday',
};

function words(list) {
  return new RegExp(`\\b(?:${list.join('|')})\\b`, 'i');
}

function substrings(list) {
  return new RegExp(`(?:${list.join('|')})`, 'iu');
}

const RULES = [
  {
    theme: 'religious',
    icon: 'moon-star',
    patterns: [
      words(['eid', 'ramadan', 'ramazan', 'mawlid', 'mouloud', 'prophet', 'islamic', 'hijri', 'ashura', 'kurban', 'bayram', 'arafat', 'isra', 'feast of the sacrifice', 'lailat']),
      substrings(['рамадан', 'курбан']),
    ],
  },
  {
    theme: 'religious',
    icon: 'star',
    patterns: [
      words(['hanukkah', 'chanukah', 'passover', 'pesach', 'yom kippur', 'day of atonement', 'rosh hashanah', 'sukkot', 'tabernacles', 'shavuot', 'purim', 'simchat torah', 'shmini atzeret', 'tisha', 'mimouna', 'tamuz', 'tevet', 'tzom', 'sigd']),
      substrings(['ханука', 'песах']),
    ],
  },
  {
    theme: 'religious',
    icon: 'flame',
    patterns: [
      words(['diwali', 'deepavali', 'holi', 'navratri', 'dussehra', 'durga\\w*', 'ganesh\\w*', 'janmashtami', 'pongal', 'vesak', 'buddha\\w*', 'guru nanak', 'mahashivratri', 'raksha bandhan', 'onam', 'lantern']),
    ],
  },
  {
    theme: 'religious',
    icon: 'church',
    patterns: [
      words(['easter', 'christmas', 'xmas', 'nativity', 'trinity', 'pentecost', 'whit\\w*', 'ascension', 'assumption', 'epiphany', 'theophany', 'good friday', 'holy', 'maundy', 'ash wednesday', 'palm sunday', 'corpus christi', 'all saints', 'all souls', 'saint', 'st', 'advent', 'lent', 'shrove', 'transfiguration', 'annunciation', 'immaculate', 'baptism', 'reformation', 'orthodox', 'candlemas', 'carnival', 'mardi gras', 'totensonntag', 'repentance', 'boxing day', 'ostern', 'weihnacht\\w*', 'pfingst\\w*', 'wielkanoc', 'navidad', 'pascua', 'pasqua', 'natale']),
      substrings(['boże narodzenie', 'noël', 'великдень', 'пасха', 'різдво', 'рождество', 'трійця', 'троица', 'вознесіння', 'вознесение', 'хрещення', 'крещение', 'покрова', 'святвечір']),
    ],
  },
  {
    theme: 'observance',
    icon: 'medal',
    patterns: [
      words(['memorial', 'remembrance', 'commemorat\\w*', 'holocaust', 'uprising', 'martyr\\w*', 'fallen', 'victims', 'veteran\\w*', 'defender\\w*', 'hero\\w*', 'victory', 'armistice', 'anzac', 'soldier\\w*', 'armed forces', 'army', 'navy', 'anniversary', 'mourning']),
      substrings(['захисник', "пам'ят", 'памят', 'перемог', 'победы', 'героїв']),
    ],
  },
  {
    theme: 'observance',
    icon: 'hammer',
    patterns: [words(['labour', 'labor', 'workers?', 'may day', 'solidarity']), substrings(['праці', 'труда'])],
  },
  {
    theme: 'national',
    icon: 'flag',
    patterns: [
      words(['independen\\w*', 'constitution\\w*', 'republic\\w*', 'national', 'nation', 'unity', 'unification', 'statehood', 'state day', 'flag', 'liberation', 'sovereignty', 'freedom', 'democracy', 'revolution\\w*', 'restoration', 'king\\w*', 'queen\\w*', 'monarch\\w*', 'emperor\\w*', 'royal', 'jubilee', 'founding', 'foundation', 'federation', 'australia day', 'canada day', 'bastille', 'juneteenth', 'president\\w*', 'washington\\w*', 'columbus', 'jayanti']),
      substrings(['незалежн', 'конституц', 'державн', 'соборн', 'прапор', 'независим', 'республик']),
    ],
  },
  {
    theme: 'seasonal',
    icon: 'party',
    patterns: [
      words(['new year\\w*', 'hogmanay', 'nowruz', 'norouz', 'lunar', 'spring festival', 'tet', 'songkran', 'losar', 'silvester', 'sylwester']),
      substrings(['новий рік', 'новый год', 'новорічн']),
    ],
  },
  {
    theme: 'seasonal',
    icon: 'sun',
    patterns: [words(['solstice', 'midsummer', 'summer', 'equinox', 'kupala']), substrings(['купал'])],
  },
  {
    theme: 'seasonal',
    icon: 'snowflake',
    patterns: [words(['winter'])],
  },
  {
    theme: 'seasonal',
    icon: 'sprout',
    patterns: [
      words(['spring', 'harvest', 'thanksgiving', 'earth day', 'arbor', 'autumn', 'tu bishvat', 'halloween', 'chuseok', 'mid-autumn', 'seollal']),
      substrings(['весн', 'жнив', 'урожа']),
    ],
  },
  {
    theme: 'observance',
    icon: 'heart',
    patterns: [
      words(['women\\w*', 'woman', 'mother\\w*', 'father\\w*', 'children\\w*', 'child', 'youth', 'family', 'valentine\\w*', 'grandmother\\w*', 'grandfather\\w*', "men(?:'|’)?s", 'boy\\w*', 'girl\\w*', 'teacher\\w*', 'love']),
      substrings(['жін', 'матер', 'батьк', 'дітей', 'дитин']),
    ],
  },
];

export function classifyHoliday(holiday = {}) {
  const name = String(holiday.title || holiday.name || '').trim();

  if (name) {
    const rule = RULES.find((r) => r.patterns.some((pattern) => pattern.test(name)));
    if (rule) {
      return { theme: rule.theme, icon: rule.icon, label: HOLIDAY_THEME_LABELS[rule.theme] };
    }
  }

  return { theme: 'default', icon: 'sparkles', label: HOLIDAY_THEME_LABELS.default };
}

const THEME_PRIORITY = ['national', 'religious', 'seasonal', 'observance', 'default'];

export function classifyHolidayDay(holidays = []) {
  if (!holidays.length) return null;
  return holidays
    .map((h) => classifyHoliday(h))
    .reduce((best, current) =>
      THEME_PRIORITY.indexOf(current.theme) < THEME_PRIORITY.indexOf(best.theme) ? current : best
    );
}

export function dedupeHolidays(list = []) {
  const seen = new Set();
  return list.filter((h) => {
    const key = h.id || `${h.date}|${String(h.title || '').toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
