 import raw from './data/properties.json'
import { enrich, toPercents } from './utils/estimates'

const properties = raw.filter((p) => p.status === 'live').map(enrich)

function App() {
  return (
    <main>
      <h1>Step 3 check</h1>
      <table>
        <thead>
          <tr>
            <th>Property</th>
            <th>CPM</th>
            <th>Floor</th>
            <th>Male / Female / Unknown %</th>
            <th>Age %</th>
            <th>Totals OK</th>
          </tr>
        </thead>
        <tbody>
          {properties.map((p) => {
            const g = toPercents(p.gender)
            const a = toPercents(p.age)
            const ok =
              g.reduce((x, y) => x + y) === 100 &&
              a.reduce((x, y) => x + y) === 100 &&
              p.floorCpm <= p.cpm
            return (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td>{p.cpm}</td>
                <td>{p.floorCpm}</td>
                <td>{g.join(' / ')}</td>
                <td>{a.join(' / ')}</td>
                <td>{ok ? '✅' : '❌'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </main>
  )
}

export default App