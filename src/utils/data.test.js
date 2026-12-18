import { describe, it, expect } from 'vitest'
import raw from '../data/properties.json'
import { enrich, toPercents, splitCounts } from './estimates'
import { EMPTY_FILTERS, runSearch, looseningHints } from './filtering'
import { sortRows } from '../components/ResultsTable'

const all = raw.map(enrich)
const live = all.filter((p) => p.status === 'live')
const search = (over = {}) => runSearch(live, { ...EMPTY_FILTERS, ...over })
const names = (r) => r.rows.map((x) => x.property.name)
const sum = (a) => a.reduce((x, y) => x + y, 0)

const ALLOWED_LANGUAGES = ['Hindi', 'English', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Bengali', 'Marathi', 'Gujarati', 'Punjabi', 'Odia']

describe('data cleaning', () => {
  it('has 26 cleaned rows: 25 live and 1 excluded', () => {
    expect(all.length).toBe(26)
    expect(live.length).toBe(25)
    expect(all.filter((p) => p.status === 'excluded').map((p) => p.name)).toEqual(['Plex'])
  })

  it('shows merged duplicates only once', () => {
    for (const n of ['JioHotstar', 'ZEE5', 'JioTV+', 'Aaj Tak']) {
      expect(live.filter((p) => p.name === n).length).toBe(1)
    }
    expect(live.some((p) => p.name.includes('Live TV App'))).toBe(false)
  })

  it('handles the CPM outlier and keeps the listed value', () => {
    const s = live.find((p) => p.name === 'Samsung TV Plus')
    expect(s.cpmListed).toBe(330)
    expect(s.cpm).toBe(286)
  })

  it('never shows the excluded property in results', () => {
    expect(names(search())).not.toContain('Plex')
  })
})

describe('consistency of every live property', () => {
  it.each(live.map((p) => [p.name, p]))('%s: splits add up, floor <= CPM', (_n, p) => {
    expect(sum(toPercents(p.gender))).toBe(100)
    expect(sum(toPercents(p.age))).toBe(100)
    expect(sum(toPercents(p.income))).toBe(100)
    expect(sum(splitCounts(p.users, p.gender))).toBe(p.users)
    expect(sum(splitCounts(p.users, p.age))).toBe(p.users)
    expect(sum(splitCounts(p.users, p.income))).toBe(p.users)
    expect(p.floorCpm).toBeGreaterThan(0)
    expect(p.floorCpm).toBeLessThanOrEqual(p.cpm)
    expect(Math.abs(sum(p.metroWeights) - 1)).toBeLessThan(1e-9)
    p.languages.forEach((l) => expect(ALLOWED_LANGUAGES).toContain(l))
    expect(['High', 'Medium', 'Low']).toContain(p.methods.gender.conf)
  })

  it('has no identical age splits across properties', () => {
    const keys = live.map((p) => toPercents(p.age).join('/'))
    expect(new Set(keys).size).toBe(live.length)
  })

  it('has no identical gender + age + income profile across properties', () => {
    const keys = live.map((p) => [p.gender, p.age, p.income].map((s) => toPercents(s).join('/')).join('|'))
    expect(new Set(keys).size).toBe(live.length)
  })
})

describe('filters: OR inside a filter, AND across filters', () => {
  it('starts with 25 properties, avg CPM 146 and about 933M combined reach', () => {
    const r = search()
    expect(r.rows.length).toBe(25)
    expect(r.avgCpm).toBe(146)
    expect(Math.round(r.combinedReach / 1e6)).toBe(933)
  })

  it('shows JioHotstar for Tamil and Telugu, not only Hindi/English', () => {
    expect(names(search({ language: ['Telugu'] }))).toEqual(expect.arrayContaining(['JioHotstar', 'ZEE5', 'Sun NXT', 'eenadu.net']))
    expect(search({ language: ['Telugu'] }).rows.length).toBe(8)
    expect(names(search({ language: ['Tamil'] }))).toContain('JioHotstar')
    expect(names(search({ language: ['Tamil'] }))).not.toContain('eenadu.net')
    expect(search({ language: ['Tamil'] }).rows.length).toBe(7)
  })

  it('uses OR inside one filter', () => {
    expect(search({ language: ['Tamil', 'Telugu'] }).rows.length).toBe(8)
  })

  it('filters by environment', () => {
    expect(search({ environment: ['OTT'] }).rows.length).toBe(9)
    expect(search({ environment: ['App'] }).rows.length).toBe(9)
    expect(search({ environment: ['CTV'] }).rows.length).toBe(10)
    expect(search({ environment: ['Web/mWeb'] }).rows.length).toBe(10)
  })

  it('filters by platform', () => {
    expect(search({ platform: ['Android'] }).rows.length).toBe(9)
    expect(search({ platform: ['iOS'] }).rows.length).toBe(9)
    expect(search({ platform: ['Web'] }).rows.length).toBe(10)
    expect(search({ platform: ['CTV/Smart TV'] }).rows.length).toBe(10)
  })

  it('filters by media type', () => {
    expect(search({ media: ['Video'] }).rows.length).toBe(19)
    expect(search({ media: ['Display'] }).rows.length).toBe(11)
  })

  it('filters by content category', () => {
    expect(search({ category: ['Kids'] }).rows.length).toBe(5)
    expect(search({ category: ['Sports'] }).rows.length).toBe(4)
    expect(names(search({ category: ['Finance'] }))).toEqual(['moneycontrol.com'])
    expect(names(search({ category: ['Education'] }))).toEqual(['learncbse.in'])
  })

  it('filters by floor CPM range', () => {
    expect(names(search({ floorMin: '200' }))).toEqual(['Samsung TV Plus'])
    expect(search({ floorMax: '100' }).rows.length).toBe(11)
  })

  it('uses AND across filters and explains an empty result', () => {
    const f = { ...EMPTY_FILTERS, category: ['Kids'], environment: ['Web/mWeb'] }
    expect(runSearch(live, f).rows.length).toBe(0)
    const hints = looseningHints(live, f)
    expect(hints).toContain('category')
    expect(hints).toContain('environment')
  })

  it('lists a merged property once even when several of its sources match', () => {
    expect(names(search({ language: ['Hindi'] })).filter((n) => n === 'Aaj Tak').length).toBe(1)
  })
})

describe('reach', () => {
  const combos = [
    {},
    { geography: ['Top 8 metros'] },
    { gender: ['Female'], age: ['25–34'] },
    { geography: ['Top 8 metros'], gender: ['Unknown'], age: ['55+'], income: ['Premium (₹1L+)'] },
  ]

  it('is never zero and never above total users', () => {
    for (const c of combos) {
      for (const r of search(c).rows) {
        expect(r.reach).toBeGreaterThanOrEqual(1000)
        expect(r.reach).toBeLessThanOrEqual(r.property.users)
      }
    }
  })

  it('applies the metro share only when metros alone are selected', () => {
    const metros = search({ geography: ['Top 8 metros'] }).rows.find((r) => r.property.name === 'JioHotstar')
    expect(metros.reach).toBe(105000000)
    const both = search({ geography: ['Top 8 metros', 'National'] }).rows.find((r) => r.property.name === 'JioHotstar')
    expect(both.reach).toBe(350000000)
  })

  it('shrinks reach for audience filters without removing properties', () => {
    const r = search({ gender: ['Female'], age: ['25–34'] })
    expect(r.rows.length).toBe(25)
    r.rows.forEach((x) => expect(x.reach).toBeLessThan(x.property.users))
  })
})

describe('test brief: women 25-34 in metros, Hindi and English, premium video, under 250', () => {
  const brief = search({
    media: ['Video'],
    environment: ['OTT', 'CTV'],
    geography: ['Top 8 metros'],
    language: ['Hindi', 'English'],
    gender: ['Female'],
    age: ['25–34'],
    floorMax: '250',
  })

  it('returns 16 properties with avg CPM 187', () => {
    expect(brief.rows.length).toBe(16)
    expect(brief.avgCpm).toBe(187)
  })

  it('returns only matching properties', () => {
    brief.rows.forEach(({ property: p }) => {
      expect(p.media).toContain('Video')
      expect(p.floorCpm).toBeLessThanOrEqual(250)
      expect(p.languages.some((l) => l === 'Hindi' || l === 'English')).toBe(true)
      expect(p.environment.some((e) => e === 'OTT' || e === 'CTV')).toBe(true)
    })
    expect(names(brief)).toContain('JioHotstar')
    expect(names(brief)).not.toContain('cricbuzz.com')
  })
})

describe('sorting', () => {
  const rows = search().rows
  it('sorts numeric columns both ways', () => {
    for (const key of ['reach', 'users', 'metroShare', 'cpm', 'floor', 'female', 'match']) {
      const desc = sortRows(rows, { key, dir: -1 })
      const asc = sortRows(rows, { key, dir: 1 })
      expect(desc.length).toBe(25)
      expect(desc[0]).not.toBe(undefined)
      expect(asc[0].property.id).not.toBe(undefined)
    }
    const cpm = sortRows(rows, { key: 'cpm', dir: -1 }).map((r) => r.property.cpm)
    expect(cpm).toEqual([...cpm].sort((a, b) => b - a))
  })
  it('sorts names A to Z', () => {
    const n = sortRows(rows, { key: 'name', dir: 1 }).map((r) => r.property.name)
    expect(n).toEqual([...n].sort((a, b) => a.localeCompare(b)))
  })
})