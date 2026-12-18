 import { useMemo, useState } from 'react'
import raw from './data/properties.json'
import { enrich } from './utils/estimates'
import {
  EMPTY_FILTERS,
  FILTER_LABELS,
  formatNumber,
  looseningHints,
  runSearch,
} from './utils/filtering'
import Filters from './components/Filters'

const properties = raw.filter((p) => p.status === 'live').map(enrich)
const affinityOptions = [...new Set(properties.flatMap((p) => p.affinities))].sort()

const TEST_BRIEF = {
  ...EMPTY_FILTERS,
  media: ['Video'],
  environment: ['OTT', 'CTV'],
  geography: ['Top 8 metros'],
  language: ['Hindi', 'English'],
  gender: ['Female'],
  age: ['25–34'],
  floorMax: '250',
}

function App() {
  const [draft, setDraft] = useState(EMPTY_FILTERS)
  const [applied, setApplied] = useState(EMPTY_FILTERS)

  const result = useMemo(() => runSearch(properties, applied), [applied])

  const apply = () => setApplied(draft)
  const clear = () => {
    setDraft(EMPTY_FILTERS)
    setApplied(EMPTY_FILTERS)
  }
  const loadTestBrief = () => {
    setDraft(TEST_BRIEF)
    setApplied(TEST_BRIEF)
  }

  return (
    <>
      <header>
        <h1>SpendOptix · Inventory Explorer</h1>
        <div className="mut">Every audience value is estimated from documented rules.</div>
      </header>
      <main>
        <Filters
          draft={draft}
          setDraft={setDraft}
          affinityOptions={affinityOptions}
          onApply={apply}
          onClear={clear}
          onTestBrief={loadTestBrief}
        />

        <div className="card">
          <b>
            {result.rows.length} properties match · Avg CPM ₹{result.avgCpm} · Combined reach{' '}
            {formatNumber(result.combinedReach)} (may overlap)
          </b>

          {result.rows.length === 0 ? (
            <p>
              No properties match. Try loosening:{' '}
              {looseningHints(properties, applied)
                .map((k) => FILTER_LABELS[k])
                .join(', ') || 'any filter'}
              .
            </p>
          ) : (
            <ul>
              {result.rows.map(({ property, reach }) => (
                <li key={property.id}>
                  {property.name} — reach {formatNumber(reach)}
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </>
  )
}

export default App