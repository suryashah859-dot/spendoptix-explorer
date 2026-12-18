import { useEffect } from 'react'
import { AGE_BANDS, INCOME_BANDS, METROS, splitCounts, toPercents } from '../utils/estimates'
import { GENDERS, calcReach, formatNumber } from '../utils/filtering'
import { METRO_COLORS } from './ResultsTable'

const METHOD_LABELS = {
  platform: 'Platform, environment, media',
  languages: 'Languages',
  categories: 'Content categories',
  floor: 'Floor CPM',
  gender: 'Gender',
  age: 'Age',
  income: 'Household income',
  metro: 'Top 8 metro share',
  affinities: 'Affinities',
}

// One split block: label, bar, user count and percentage for each value
function Split({ title, labels, shares, total, confidence, colors }) {
  const percents = toPercents(shares)
  const counts = splitCounts(total, shares)

  return (
    <section>
      <h3>
        {title} · estimated · {confidence}
      </h3>
      {labels.map((label, i) => (
        <div className="sp" key={label}>
          <span>{label}</span>
          <div className="track">
            <i style={{ width: `${percents[i]}%`, background: colors ? colors[i] : undefined }} />
          </div>
          <span>
            {formatNumber(counts[i])} <b>{percents[i]}%</b>
          </span>
        </div>
      ))}
    </section>
  )
}

function Tag({ children, warn }) {
  return <span className={'tag' + (warn ? ' warn' : '')}>{children}</span>
}

function DetailDrawer({ property: p, filters, onClose }) {
  // Close the drawer when the Escape key is pressed
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const { reach, base } = calcReach(p, filters)
  const metrosOnly = filters.geography.includes('Top 8 metros') && !filters.geography.includes('National')
  const metroUsers = Math.round(p.users * p.metroShare)
  const cpmAdjusted = p.cpm !== p.cpmListed

  return (
    <aside className="drawer" role="dialog" aria-label={`${p.name} details`}>
      <button className="close" onClick={onClose}>Close</button>
      <h2>{p.name}</h2>
      <div className="mut">
        {p.environment.join(', ')} · {p.media.join(' + ')} · {p.languages.length} languages
      </div>

      <div className="tags">
        {p.flags.map((f) => (
          <Tag key={f} warn={f !== 'merged'}>{f}</Tag>
        ))}
      </div>
      {p.note && <p className="note">{p.note}</p>}

      <div className="row stats">
        <div className="card">
          <small className="mut">Reach in current filters</small>
          <br />
          <b className="big">{formatNumber(reach)}</b>
        </div>
        <div className="card">
          <small className="mut">Max reach (India MAU)</small>
          <br />
          <b className="big">{formatNumber(p.users)}</b>
        </div>
      </div>

      <p className="mut">
        <small>
          Splits below are of {formatNumber(base)} users in the selected geography (
          {metrosOnly ? 'Top 8 metros' : 'all India'}).
        </small>
      </p>

      <Split title="Gender" labels={GENDERS} shares={p.gender} total={base} confidence={p.methods.gender.conf} />
      <Split title="Age" labels={AGE_BANDS} shares={p.age} total={base} confidence={p.methods.age.conf} />
      <Split title="Household income (monthly)" labels={INCOME_BANDS} shares={p.income} total={base} confidence={p.methods.income.conf} />
      <Split
        title={`Top 8 metros (${Math.round(p.metroShare * 100)}% of MAU)`}
        labels={METROS}
        shares={p.metroWeights}
        total={metroUsers}
        confidence={p.methods.metro.conf}
        colors={METRO_COLORS}
      />

      <h3>Affinities</h3>
      <div className="tags">
        {p.affinities.map((a) => (
          <Tag key={a}>{a}</Tag>
        ))}
      </div>

      <h3>Languages</h3>
      <p>{p.languages.join(', ')}</p>

      <h3>Content categories</h3>
      <p>{p.categories.join(', ')}</p>

      <h3>How each value was estimated</h3>
      <ul className="methods">
        <li>
          <b>Name, type, monthly users:</b> taken from the CSV{p.flags.includes('merged') ? ', after merging duplicate listings' : ''} <Tag>Known</Tag>
        </li>
        <li>
          <b>CPM:</b> ₹{p.cpm}
          {cpmAdjusted ? ` (listed ₹${p.cpmListed}, capped at 1.3× the median of its type)` : ' (as listed)'}{' '}
          <Tag>{cpmAdjusted ? 'Estimated · Medium' : 'Known'}</Tag>
        </li>
        <li>
          <b>{METHOD_LABELS.floor}:</b> ₹{p.floorCpm}. {p.methods.floor.how} <Tag>Estimated · {p.methods.floor.conf}</Tag>
        </li>
        {Object.entries(p.methods)
          .filter(([key]) => key !== 'floor')
          .map(([key, m]) => (
            <li key={key}>
              <b>{METHOD_LABELS[key]}:</b> {m.how} <Tag>Estimated · {m.conf}</Tag>
            </li>
          ))}
        <li>
          <b>Reach in filters:</b> users × metro share (if metros only) × gender × age × income shares. The attributes are assumed to be independent, with a minimum of 1K. <Tag>Estimated · Low</Tag>
        </li>
      </ul>
    </aside>
  )
}

export default DetailDrawer