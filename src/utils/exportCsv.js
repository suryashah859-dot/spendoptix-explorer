// Wrap a value in quotes and escape any quotes inside it, so commas never break a column
const cell = (value) => `"${String(value).replace(/"/g, '""')}"`

const HEADERS = [
  'Property',
  'Environment',
  'Media',
  'Platform',
  'Categories',
  'Languages',
  'Reach in filters',
  'India MAU',
  'Top 8 metro share %',
  'CPM',
  'Floor CPM',
  'Female %',
  'Target match %',
  'Confidence',
  'Flags',
]

export function rowsToCsv(rows) {
  const lines = rows.map(({ property: p, reach, share }) => [
    p.name,
    p.environment.join(' / '),
    p.media.join(' / '),
    p.platform.join(' / '),
    p.categories.join(' / '),
    p.languages.join(' / '),
    reach,
    p.users,
    Math.round(p.metroShare * 100),
    p.cpm,
    p.floorCpm,
    Math.round(p.gender[1] * 100),
    (share * 100).toFixed(1),
    p.confidence,
    p.flags.join(' / '),
  ])
  return [HEADERS, ...lines].map((line) => line.map(cell).join(',')).join('\n')
}

export function downloadCsv(filename, text) {
  // The BOM at the start makes Excel read the file as UTF-8, so characters like ₹ and – display correctly
  const blob = new Blob(['\uFEFF' + text], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}