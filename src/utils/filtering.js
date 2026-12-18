import { AGE_BANDS, INCOME_BANDS } from './estimates'

export const GENDERS = ['Male', 'Female', 'Unknown']

export const FILTER_OPTIONS = {
  platform: ['Android', 'iOS', 'Web', 'CTV/Smart TV'],
  media: ['Display', 'Video'],
  environment: ['App', 'OTT', 'CTV', 'Web/mWeb'],
  geography: ['National', 'Top 8 metros'],
  category: ['Sports', 'News', 'Kids', 'Entertainment', 'Music', 'Regional', 'Finance', 'Education', 'Utilities'],
  language: ['Hindi', 'English', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Bengali', 'Marathi', 'Gujarati', 'Punjabi', 'Odia'],
  gender: GENDERS,
  age: AGE_BANDS,
  income: INCOME_BANDS,
}

export const FILTER_LABELS = {
  platform: 'Platform',
  media: 'Media type',
  environment: 'Environment',
  geography: 'Geography',
  category: 'Content category',
  language: 'Language',
  affinity: 'Affinity',
  gender: 'Gender',
  age: 'Age',
  income: 'Household income',
  floor: 'Floor CPM',
}

export const EMPTY_FILTERS = {
  platform: [],
  media: [],
  environment: [],
  geography: [],
  category: [],
  language: [],
  affinity: [],
  gender: [],
  age: [],
  income: [],
  floorMin: '',
  floorMax: '',
}

// OR inside one filter: nothing selected means "no restriction",
// otherwise at least one selected value must be present in the property's values.
const anyOf = (selected, values) => selected.length === 0 || selected.some((v) => values.includes(v))

// Every property is national, so it can serve both geography options.
const GEOGRAPHY_SERVED = ['National', 'Top 8 metros']

// AND across filters. `skip` lets us ignore one filter (used for the empty-state hints).
export function matches(p, f, skip) {
  return (
    (skip === 'platform' || anyOf(f.platform, p.platform)) &&
    (skip === 'media' || anyOf(f.media, p.media)) &&
    (skip === 'environment' || anyOf(f.environment, p.environment)) &&
    (skip === 'geography' || anyOf(f.geography, GEOGRAPHY_SERVED)) &&
    (skip === 'category' || anyOf(f.category, p.categories)) &&
    (skip === 'language' || anyOf(f.language, p.languages)) &&
    (skip === 'affinity' || anyOf(f.affinity, p.affinities)) &&
    (skip === 'floor' ||
      ((f.floorMin === '' || p.floorCpm >= Number(f.floorMin)) &&
        (f.floorMax === '' || p.floorCpm <= Number(f.floorMax))))
  )
}

// Share of the audience that matches the selected values of one audience filter.
// Nothing selected means 100%.
function shareOf(selected, shares, options) {
  if (selected.length === 0) return 1
  return selected.reduce((sum, v) => sum + shares[options.indexOf(v)], 0)
}

// Reach inside the current filters.
// Audience filters (gender, age, income) scale the reach; they do not remove properties.
export function calcReach(p, f) {
  const metrosOnly = f.geography.includes('Top 8 metros') && !f.geography.includes('National')
  const geoShare = metrosOnly ? p.metroShare : 1
  const share =
    shareOf(f.gender, p.gender, GENDERS) *
    shareOf(f.age, p.age, AGE_BANDS) *
    shareOf(f.income, p.income, INCOME_BANDS)
  // A live property never shows zero reach
  const reach = Math.max(1000, Math.round(p.users * geoShare * share))
    return { reach, share, base: Math.round(p.users * geoShare) }
}

export function runSearch(properties, f) {
  const rows = properties
    .filter((p) => matches(p, f))
    .map((p) => ({ property: p, ...calcReach(p, f) }))
  const avgCpm = rows.length ? Math.round(rows.reduce((s, r) => s + r.property.cpm, 0) / rows.length) : 0
  const combinedReach = rows.reduce((s, r) => s + r.reach, 0)
  return { rows, avgCpm, combinedReach }
}

// Empty state: which single filter, if removed, would bring results back?
export function looseningHints(properties, f) {
  const keys = ['platform', 'media', 'environment', 'category', 'language', 'affinity', 'floor']
  return keys.filter((k) => properties.some((p) => matches(p, f, k)))
}

export function formatNumber(n) {
  if (n >= 1e7) return Math.round(n / 1e6) + 'M'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1e3) return Math.round(n / 1e3) + 'K'
  return String(n)
}