// ---------- स्थिर सूचियाँ (constants) ----------
export const AGE_BANDS = ['18–24', '25–34', '35–44', '45–54', '55+']

export const INCOME_BANDS = [
  'Premium (₹1L+)',
  'Upper-Middle (₹60–99k)',
  'Middle (₹30–59k)',
  'Lower-Middle (₹15–29k)',
  'Value (<₹15k)',
]

export const METROS = ['Mumbai', 'Delhi', 'Bengaluru', 'Hyderabad', 'Chennai', 'Pune', 'Kolkata', 'Ahmedabad']

// हर शहर का शुरुआती वज़न (भाषा देखने से पहले)
const METRO_BASE = [20, 22, 14, 10, 10, 7, 10, 7]

// भाषा के हिसाब से शहरों को कितना अतिरिक्त वज़न मिले
// क्रम वही है: Mumbai, Delhi, Bengaluru, Hyderabad, Chennai, Pune, Kolkata, Ahmedabad
const LANG_BOOST = {
  Hindi:     [3, 8, 0, 0, 0, 2, 0, 0],
  English:   [3, 2, 3, 0, 0, 0, 0, 0],
  Tamil:     [0, 0, 0, 0, 14, 0, 0, 0],
  Telugu:    [0, 0, 0, 14, 0, 0, 0, 0],
  Kannada:   [0, 0, 14, 0, 0, 0, 0, 0],
  Malayalam: [0, 0, 3, 0, 2, 0, 0, 0],
  Bengali:   [0, 0, 0, 0, 0, 0, 16, 0],
  Marathi:   [6, 0, 0, 0, 0, 10, 0, 0],
  Gujarati:  [3, 0, 0, 0, 0, 0, 0, 14],
  Punjabi:   [0, 4, 0, 0, 0, 0, 0, 0],
  Odia:      [0, 0, 0, 0, 0, 0, 2, 0],
}

// ---------- छोटे सहायक functions ----------

// संख्याओं की list को ऐसे बदलो कि जोड़ 1 हो जाए
export function normalize(arr) {
  const total = arr.reduce((a, b) => a + b, 0)
  return arr.map((v) => v / total)
}

// "Largest remainder" तरीका: total (जैसे 100) को ऐसे बाँटो कि पूर्ण संख्याओं का जोड़
// ठीक total आए। इसी से "splits add to 100" की शर्त पूरी होती है।
export function splitCounts(total, shares) {
  const t = Math.round(total)
  const counts = shares.map((s) => Math.floor(t * s))
  let left = t - counts.reduce((a, b) => a + b, 0)
  shares
    .map((s, i) => [t * s - counts[i], i])
    .sort((a, b) => b[0] - a[0])
    .slice(0, left)
    .forEach(([, i]) => counts[i]++)
  return counts
}

export const toPercents = (shares) => splitCounts(100, shares)

// ---------- मुख्य नियम ----------

// Environment: CSV का type देखकर
export function getEnvironment(p) {
  const env = p.sources.flatMap((s) =>
    s === 'OTT' ? ['OTT', 'App'] : s === 'CTV' ? ['CTV'] : ['Web/mWeb']
  )
  return [...new Set(env)]
}

// Platform: type देखकर
export function getPlatform(p) {
  const pl = p.sources.flatMap((s) =>
    s === 'OTT' ? ['Android', 'iOS'] : s === 'CTV' ? ['CTV/Smart TV'] : ['Web']
  )
  return [...new Set(pl)]
}

// Floor CPM = CPM × factor, ₹5 तक round, और कभी CPM से ऊपर नहीं
export function getFloorCpm(p) {
  const onlyCTV = p.sources.length === 1 && p.sources[0] === 'CTV'
  const onlyWeb = p.sources.length === 1 && p.sources[0] === 'Web'
  const factor = onlyCTV ? 0.8 : onlyWeb ? 0.7 : 0.75
  return Math.min(p.cpm, Math.round((p.cpm * factor) / 5) * 5)
}

// Gender: malePct से, और "Unknown" का हिस्सा device के हिसाब से
export function getGender(p) {
  const hasWeb = p.sources.includes('Web')
  const onlyWeb = hasWeb && p.sources.length === 1
  const onlyCTV = p.sources.length === 1 && p.sources[0] === 'CTV'
  const unknown = onlyWeb ? 0.1 : hasWeb || onlyCTV ? 0.06 : 0.03
  const male = (1 - unknown) * (p.malePct / 100)
  const female = 1 - unknown - male
  return [male, female, unknown] // क्रम: Male, Female, Unknown
}

// Age: एक आधार-वक्र को youthIdx से जवान या बड़ी उम्र की ओर झुकाओ
export function getAge(p) {
  const base = [24, 34, 22, 12, 8]
  return normalize(base.map((b, k) => b * Math.exp(-0.25 * p.youthIdx * (k - 1.5))))
}

// Income: आधार-वक्र को (incomeIdx + metro का असर) से अमीर या कम आय की ओर झुकाओ
export function getIncome(p) {
  const base = [8, 18, 32, 26, 16]
  const idx = p.incomeIdx + (p.metroShare * 100 - 25) / 12
  return normalize(base.map((b, k) => b * Math.exp(0.3 * idx * (2 - k))))
}

// Metro-wise बँटवारा: भाषाओं के हिसाब से शहरों का वज़न
export function getMetroWeights(p) {
  const n = p.languages.length
  return normalize(
    METRO_BASE.map((b, k) => {
      const boost = p.languages.reduce((s, l) => s + (LANG_BOOST[l]?.[k] || 0), 0)
      return b + (boost * 1.5) / n
    })
  )
}

// ---------- सब कुछ एक साथ जोड़ना ----------
export function enrich(p) {
  const low = p.confidence === 'Low'
  return {
    ...p,
    environment: getEnvironment(p),
    platform: getPlatform(p),
    floorCpm: getFloorCpm(p),
    gender: getGender(p),
    age: getAge(p),
    income: getIncome(p),
    metroWeights: getMetroWeights(p),
    // हर अनुमान का तरीका और भरोसा (Detail drawer में दिखेगा)
    methods: {
      platform: { how: 'CSV के type से नियम: OTT = Android+iOS ऐप, CTV = Smart TV, Web = वेब', conf: 'High' },
      languages: { how: 'ऐप-स्टोर / साइट की भाषा-सूची', conf: low ? 'Low' : 'High' },
      categories: { how: 'ऐप-स्टोर / साइट की category, तय सूची में मैप की गई', conf: low ? 'Low' : 'Medium' },
      floor: { how: 'CPM × 0.70 (web), 0.75 (OTT), 0.80 (CTV), ₹5 तक round; CPM से ऊपर कभी नहीं', conf: 'High' },
      gender: { how: 'category benchmark + property के हिसाब से बदलाव; Unknown = 3% app, 6% CTV, 10% web', conf: p.confidence },
      age: { how: `आधार-वक्र 24/34/22/12/8, youth index (${p.youthIdx}) से झुकाया`, conf: p.confidence },
      income: { how: `आधार-वक्र, income index (${p.incomeIdx}) और metro-share से झुकाया`, conf: 'Low' },
      metro: { how: 'भाषा के हिसाब से शहरों का वज़न (Tamil→Chennai, Telugu→Hyderabad, Hindi→Delhi आदि)', conf: 'Low' },
      affinities: { how: 'category और content से मैप किए', conf: 'Low' },
    },
  }
}