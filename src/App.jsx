 import properties from './data/properties.json'

function App() {
  const live = properties.filter((p) => p.status === 'live')

  return (
    <header>
      <h1>SpendOptix · Inventory Explorer</h1>
      <p className="mut">
        कुल {properties.length} properties, उनमें से {live.length} live
      </p>
      <ul>
        {live.map((p) => (
          <li key={p.id}>{p.name}</li>
        ))}
      </ul>
    </header>
  )
}

export default App