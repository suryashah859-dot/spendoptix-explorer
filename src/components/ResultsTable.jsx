import { METROS } from '../utils/estimates'
import { formatNumber } from '../utils/filtering'

export const METRO_COLORS = ['#2f6fd6', '#e8743b', '#18a57a', '#1c2e6b', '#d6578f', '#2e8b2e', '#5b3fa6', '#e5605a']

// Metro reach for one row: users in the Top 8 metros who match the audience filters
const metroReachOf = ({ property, share }) => Math.max(1000, Math.round(property.users * property.metroShare * share))

// How to read a sortable value out of a row
const SORT_VALUES = {
  name: (r) => r.property.name,
  reach: (r) => r.reach,
  users: (r) => r.property.users,
  metroShare: (r) => r.property.metroShare,
  cpm: (r) => r.property.cpm,
  floor: (r) => r.property.floorCpm,
  female: (r) => r.property.gender[1],
  match: (r) => r.share,
}

export function sortRows(rows, { key, dir }) {
  const get = SORT_VALUES[key]
  return [...rows].sort((a, b) => {
    const x = get(a)
    const y = get(b)
    const result = typeof x === 'string' ? x.localeCompare(y) : x - y
    return dir * result
  })
}

function flagTag(p) {
  const problems = p.flags.filter((f) => f !== 'merged')
  if (problems.length > 0) return <span className="tag warn">flagged</span>
  if (p.flags.includes('merged')) return <span className="tag">merged</span>
  return null
}

function languageSummary(languages) {
  return languages.length > 2 ? `${languages.slice(0, 2).join(', ')} +${languages.length - 2}` : languages.join(', ')
}

function ResultsTable({ rows, sort, setSort, onSelect }) {
  const maxMetro = Math.max(...rows.map(metroReachOf))

  const sortBy = (key) => setSort(sort.key === key ? { key, dir: -sort.dir } : { key, dir: -1 })
  const arrow = (key) => (sort.key === key ? (sort.dir < 0 ? ' ↓' : ' ↑') : '')

  const Header = ({ id, children, numeric }) => (
    <th className={numeric ? 'num' : ''} onClick={() => sortBy(id)}>
      {children}
      {arrow(id)}
    </th>
  )

  return (
    <div className="card tblw">
      <div className="legend">
        {METROS.map((m, i) => (
          <span key={m}>
            <b style={{ background: METRO_COLORS[i] }} />
            {m}
          </span>
        ))}
      </div>
      <table>
        <thead>
          <tr>
            <Header id="name">Property</Header>
            <th>Environment</th>
            <th>Media</th>
            <Header id="reach" numeric>Reach in filters</Header>
            <Header id="users" numeric>India MAU</Header>
            <Header id="metroShare" numeric>Top 8 metro %</Header>
            <Header id="cpm" numeric>CPM ₹</Header>
            <Header id="floor" numeric>Floor ₹</Header>
            <Header id="female" numeric>Female %</Header>
            <Header id="match" numeric>Target match %</Header>
            <th>Language</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const p = row.property
            const metroReach = metroReachOf(row)
            return (
              <tr key={p.id} onClick={() => onSelect(p.id)}>
                <td>
                  <b>{p.name}</b> {flagTag(p)}
                  <br />
                  <small className="mut">Audience estimated · {p.confidence}</small>
                </td>
                <td>{p.environment.join(', ')}</td>
                <td>{p.media.join(', ')}</td>
                <td className="num">
                  <b>{formatNumber(row.reach)}</b>
                  <div className="bar" title="Top 8 metro reach, split by city">
                    {p.metroWeights.map((w, i) => (
                      <i key={METROS[i]} style={{ width: `${(metroReach / maxMetro) * w * 100}%`, background: METRO_COLORS[i] }} />
                    ))}
                  </div>
                </td>
                <td className="num">{formatNumber(p.users)}</td>
                <td className="num">{Math.round(p.metroShare * 100)}%</td>
                <td className="num">{p.cpm}</td>
                <td className="num">{p.floorCpm}</td>
                <td className="num">{Math.round(p.gender[1] * 100)}%</td>
                <td className="num">{(row.share * 100).toFixed(1)}%</td>
                <td>{languageSummary(p.languages)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default ResultsTable