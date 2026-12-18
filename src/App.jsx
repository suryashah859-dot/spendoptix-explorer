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
import ResultsTable, { sortRows } from './components/ResultsTable'
// CHANGE 1: import the drawer
import DetailDrawer from './components/DetailDrawer'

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
  const [sort, setSort] = useState({ key: 'reach', dir: -1 })

  // CHANGE 2: which property is open in the drawer
  const [selectedId, setSelectedId] = useState(null)
  const selected = properties.find((p) => p.id === selectedId)

  const result = useMemo(() => runSearch(properties, applied), [applied])
  const sortedRows = useMemo(() => sortRows(result.rows, sort), [result.rows, sort])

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
        </div>

        {result.rows.length === 0 ? (
          <div className="card">
            <b>No properties match.</b>
            <p>
              Try loosening:{' '}
              {looseningHints(properties, applied)
                .map((k) => FILTER_LABELS[k])
                .join(', ') || 'any filter'}
              .
            </p>
          </div>
        ) : (
          // CHANGE 3: pass onSelect so a row click opens the drawer
          <ResultsTable rows={sortedRows} sort={sort} setSort={setSort} onSelect={setSelectedId} />
        )}
      </main>

      {/* CHANGE 4: show the drawer only when a property is selected */}
      {selected && (
        <DetailDrawer property={selected} filters={applied} onClose={() => setSelectedId(null)} />
      )}
    </>
  )
}

export default App