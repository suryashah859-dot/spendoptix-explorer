 // ---------- Constants ----------
export const AGE_BANDS = ['18–24', '25–34', '35–44', '45–54', '55+']

export const INCOME_BANDS = [
  'Premium (₹1L+)',
  'Upper-Middle (₹60–99k)',
  'Middle (₹30–59k)',
  'Lower-Middle (₹15–29k)',
  'Value (<₹15k)',
]

export const METROS = ['Mumbai', 'Delhi', 'Bengaluru', 'Hyderabad', 'Chennai', 'Pune', 'Kolkata', 'Ahmedabad']

// Starting weight of each metro, before looking at languages
const METRO_BASE = [20, 22, 14, 10, 10, 7, 10, 7]

// Extra weight a language adds to each metro.
// Order matches METROS: Mumbai, Delhi, Bengaluru, Hyderabad, Chennai, Pune, Kolkata, Ahmedabad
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

// ---------- Helpers ----------

// Scale a list of numbers so that they add up to 1
export function normalize(arr) {
  const total = arr.reduce((a, b) => a + b, 0)
  return arr.map((v) => v / total)
}

// Largest-remainder method: split `total` into whole numbers that add up exactly to `total`.
// This guarantees "splits add to 100" and "user counts add to the reach".
export function splitCounts(total, shares) {
  const t = Math.round(total)
  const counts = shares.map((s) => Math.floor(t * s))
  const left = t - counts.reduce((a, b) => a + b, 0)
  shares
    .map((s, i) => [t * s - counts[i], i])
    .sort((a, b) => b[0] - a[0])
    .slice(0, left)
    .forEach(([, i]) => counts[i]++)
  return counts
}

export const toPercents = (shares) => splitCounts(100, shares)

// ---------- Estimation rules ----------

// Environment comes from the CSV type
export function getEnvironment(p) {
  const env = p.sources.flatMap((s) =>
    s === 'OTT' ? ['OTT', 'App'] : s === 'CTV' ? ['CTV'] : ['Web/mWeb']
  )
  return [...new Set(env)]
}

// Platform comes from the CSV type
export function getPlatform(p) {
  const pl = p.sources.flatMap((s) =>
    s === 'OTT' ? ['Android', 'iOS'] : s === 'CTV' ? ['CTV/Smart TV'] : ['Web']
  )
  return [...new Set(pl)]
}

// Floor CPM = CPM x factor, rounded to the nearest Rs 5, never above CPM
export function getFloorCpm(p) {
  const onlyCTV = p.sources.length === 1 && p.sources[0] === 'CTV'
  const onlyWeb = p.sources.length === 1 && p.sources[0] === 'Web'
  const factor = onlyCTV ? 0.8 : onlyWeb ? 0.7 : 0.75
  return Math.min(p.cpm, Math.round((p.cpm * factor) / 5) * 5)
}

// Gender: male share comes from malePct; the Unknown share depends on the device
export function getGender(p) {
  const hasWeb = p.sources.includes('Web')
  const onlyWeb = hasWeb && p.sources.length === 1
  const onlyCTV = p.sources.length === 1 && p.sources[0] === 'CTV'
  const unknown = onlyWeb ? 0.1 : hasWeb || onlyCTV ? 0.06 : 0.03
  const male = (1 - unknown) * (p.malePct / 100)
  const female = 1 - unknown - male
  return [male, female, unknown] // order: Male, Female, Unknown
}

// Age: tilt a base curve towards younger or older using youthIdx
export function getAge(p) {
  const base = [24, 34, 22, 12, 8]
  return normalize(base.map((b, k) => b * Math.exp(-0.25 * p.youthIdx * (k - 1.5))))
}

// Income: tilt a base curve using incomeIdx plus the metro effect
export function getIncome(p) {
  const base = [8, 18, 32, 26, 16]
  const idx = p.incomeIdx + (p.metroShare * 100 - 25) / 12
  return normalize(base.map((b, k) => b * Math.exp(0.3 * idx * (2 - k))))
}

// Metro split: language-based weights for the 8 metros
export function getMetroWeights(p) {
  const n = p.languages.length
  return normalize(
    METRO_BASE.map((b, k) => {
      const boost = p.languages.reduce((s, l) => s + (LANG_BOOST[l]?.[k] || 0), 0)
      return b + (boost * 1.5) / n
    })
  )
}

// ---------- Put everything together ----------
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
    // Method and confidence for every estimate (shown in the detail drawer)
    methods: {
      platform: { how: 'Rule from CSV type: OTT = Android + iOS app, CTV = Smart TV, Web = web', conf: 'High' },
      languages: { how: 'App-store / site language listing', conf: low ? 'Low' : 'High' },
      categories: { how: 'App-store / site category, mapped to a fixed list', conf: low ? 'Low' : 'Medium' },
      floor: { how: 'CPM x 0.70 (web), 0.75 (OTT), 0.80 (CTV), rounded to Rs 5; never above CPM', conf: 'High' },
      gender: { how: 'Category benchmark adjusted per property; Unknown = 3% app, 6% CTV, 10% web', conf: p.confidence },
      age: { how: `Base curve 24/34/22/12/8 tilted by youth index (${p.youthIdx})`, conf: p.confidence },
      income: { how: `Base curve tilted by income index (${p.incomeIdx}) and metro share`, conf: 'Low' },
      metro: { how: 'Language-based city weights (Tamil to Chennai, Telugu to Hyderabad, Hindi to Delhi, etc.)', conf: 'Low' },
      affinities: { how: 'Mapped from category and content', conf: 'Low' },
    },
  }
}