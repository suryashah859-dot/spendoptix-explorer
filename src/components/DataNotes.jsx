function NameList({ items }) {
  return <>{items.map((p) => p.name).join(', ')}</>
}

// `all` includes excluded properties, so the notes describe everything we did to the CSV
function DataNotes({ all }) {
  const merged = all.filter((p) => p.flags.includes('merged'))
  const excluded = all.filter((p) => p.status === 'excluded')
  const foreign = all.filter((p) => p.flags.includes('foreign') && p.status === 'live')
  const outliers = all.filter((p) => p.flags.includes('cpm-outlier') || p.flags.includes('cpm-high'))
  const suspectUsers = all.filter((p) => p.flags.includes('high-users') || p.flags.includes('users-precise'))
  const live = all.filter((p) => p.status === 'live')

  return (
    <details className="card notes">
      <summary>
        <b>Data quality notes: what was merged, flagged and excluded</b>
      </summary>
      <ul>
        <li>
          <b>30 CSV rows became {live.length} live properties</b> plus {excluded.length} excluded. Merged duplicates
          and name variants: <NameList items={merged} />.
        </li>
        <li>
          <b>CPM outliers:</b> a CPM above 1.4× the median of its type is flagged. If the property also has under 10M
          users, the CPM is capped at 1.3× the median (listed values are kept in the detail view). Flagged:{' '}
          <NameList items={outliers} />.
        </li>
        <li>
          <b>Non-Indian or foreign-origin:</b> excluded: <NameList items={excluded} />. Kept but flagged with low
          confidence: <NameList items={foreign} />.
        </li>
        <li>
          <b>Doubtful user counts:</b> <NameList items={suspectUsers} />. Very high or unusually precise numbers
          suggest scraped or inflated estimates.
        </li>
        <li>
          <b>Audience filters</b> (gender, age, income) scale the reach and the target match %. They do not remove
          properties. Metro and audience shares are assumed to be independent.
        </li>
        <li>
          <b>Known vs estimated:</b> only name, type, CPM and monthly users come from the CSV. Everything else is
          estimated, and each value shows its method and confidence in the detail view.
        </li>
        <li>
          <b>Test brief:</b> "premium video" is read as OTT and CTV environments, and "under ₹250" is applied to the
          floor CPM.
        </li>
      </ul>
    </details>
  )
}

export default DataNotes