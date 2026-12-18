import { FILTER_OPTIONS, FILTER_LABELS } from '../utils/filtering'

function MultiSelect({ label, options, selected, onChange }) {
  const toggle = (option) =>
    onChange(selected.includes(option) ? selected.filter((x) => x !== option) : [...selected, option])

  return (
    <details className={'dd' + (selected.length ? ' on' : '')}>
      <summary>
        {label}
        {selected.length > 0 && ` (${selected.length})`}
      </summary>
      <div className="menu">
        {options.map((option) => (
          <label key={option}>
            <input type="checkbox" checked={selected.includes(option)} onChange={() => toggle(option)} /> {option}
          </label>
        ))}
      </div>
    </details>
  )
}

function Filters({ draft, setDraft, affinityOptions, onApply, onClear, onTestBrief }) {
  const set = (key) => (value) => setDraft({ ...draft, [key]: value })

  const inventory = ['platform', 'media', 'environment', 'geography', 'category', 'language']
  const audience = ['gender', 'age', 'income']

  return (
    <div className="card">
      <div className="row">
        <b>Inventory</b>
        {inventory.map((key) => (
          <MultiSelect
            key={key}
            label={FILTER_LABELS[key]}
            options={FILTER_OPTIONS[key]}
            selected={draft[key]}
            onChange={set(key)}
          />
        ))}
        <span>
          Floor CPM ₹{' '}
          <input
            type="number"
            placeholder="min"
            value={draft.floorMin}
            onChange={(e) => set('floorMin')(e.target.value)}
          />{' '}
          –{' '}
          <input
            type="number"
            placeholder="max"
            value={draft.floorMax}
            onChange={(e) => set('floorMax')(e.target.value)}
          />
        </span>
      </div>

      <div className="row" style={{ marginTop: 8 }}>
        <b>Audience</b>
        <MultiSelect label={FILTER_LABELS.affinity} options={affinityOptions} selected={draft.affinity} onChange={set('affinity')} />
        {audience.map((key) => (
          <MultiSelect
            key={key}
            label={FILTER_LABELS[key]}
            options={FILTER_OPTIONS[key]}
            selected={draft[key]}
            onChange={set(key)}
          />
        ))}
      </div>

      <div className="row" style={{ marginTop: 10 }}>
        <button className="pri" onClick={onApply}>Apply</button>
        <button onClick={onClear}>Clear all</button>
        <button onClick={onTestBrief}>Load test brief</button>
      </div>
    </div>
  )
}

export default Filters