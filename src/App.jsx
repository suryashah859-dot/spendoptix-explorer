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
import { downloadCsv, rowsToCsv } from './utils/exportCsv'
import Filters from './components/Filters'
import ResultsTable, { sortRows } from './components/ResultsTable'
import DetailDrawer from './components/DetailDrawer'
import DataNotes from './components/DataNotes'

const allProperties = raw.map(enrich)
const properties = allProperties.filter((p) => p.status === 'live')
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
  const [selectedId, setSelectedId] = useState(null)
  const [budget, setBudget] = useState(500000)

  const selected = properties.find((p) => p.id === selectedId)
  const result = useMemo(() => runSearch(properties, applied), [applied])
  const sortedRows = useMemo(() => sortRows(result.rows, sort), [result.rows, sort])

  // Impressions = budget / CPM x 1000, using the average CPM of the current results
  const impressions = result.avgCpm > 0 ? Math.round((Number(budget) / result.avgCpm) * 1000) : 0

  const apply = () => setApplied(draft)
  const clear = () => {
    setDraft(EMPTY_FILTERS)
    setApplied(EMPTY_FILTERS)
  }
  const loadTestBrief = () => {
    setDraft(TEST_BRIEF)
    setApplied(TEST_BRIEF)
  }
  const exportCsv = () => downloadCsv('spendoptix-inventory.csv', rowsToCsv(sortedRows))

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

        <div className="card row summary">
          <b>
            {result.rows.length} properties match · Avg CPM ₹{result.avgCpm} · Combined reach{' '}
            {formatNumber(result.combinedReach)} (may overlap)
          </b>
          <span className="spacer" />
          <label>
            Budget ₹{' '}
            <input
              type="number"
              min="0"
              className="wide"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            />
          </label>
          <span className="mut">
            {impressions > 0 ? `≈ ${formatNumber(impressions)} impressions at ₹${result.avgCpm} CPM` : ''}
          </span>
          <button onClick={exportCsv} disabled={result.rows.length === 0}>
            Export CSV
          </button>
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
          <ResultsTable rows={sortedRows} sort={sort} setSort={setSort} onSelect={setSelectedId} />
        )}

        <DataNotes all={allProperties} />
      </main>

      {selected && (
        <DetailDrawer property={selected} filters={applied} onClose={() => setSelectedId(null)} />
      )}
    </>
  )
}

export default App