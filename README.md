# SpendOptix Inventory Explorer

A working inventory explorer for Indian OTT, CTV, app and web ad inventory.
A planner sets filters, sees matching properties with reach by metro, and opens
a detail drawer that shows how every estimated value was derived.

**Live link:** <https://spendoptix-explorer.vercel.app>

## Run it

    npm install
    npm run dev        # http://localhost:5173
    npm test           # 48 automated checks on the data and filter logic
    npm run build      # production build

## Stack

React + Vite, with all data in a single JSON file (no backend).

## How it is organised

- `src/data/properties.json`: the cleaned inventory (26 rows, 25 live, 1 excluded) with the inputs for each estimate
- `src/utils/estimates.js`: every heuristic (gender, age, income, metro split, floor CPM), applied the same way to all properties
- `src/utils/filtering.js`: filter logic (OR inside a filter, AND across filters), reach calculation, empty-state hints
- `src/components/`: Filters, ResultsTable, DetailDrawer, DataNotes

## Data cleaning

- 30 CSV rows became 25 live properties plus 1 excluded.
- Merged duplicates and variants: JioHotstar (OTT + CTV), ZEE5 (OTT + CTV), JioTV+ (two listings of the same 18M users), Aaj Tak (app + web).
- CPM outliers are flagged when above 1.4x the median of their type. If the property also has under 10M users, the CPM is capped at 1.3x the median. The listed value is kept in the detail view. Example: Samsung TV Plus, Rs 330 to Rs 286.
- Excluded: Plex (US-centric, negligible India audience). Kept but flagged as foreign-origin: Viki, DramaBox, Soda Reels, Fun Drama, TCL Channel.
- Doubtful user counts are flagged: JioHotstar (350M is high), Xiaomi TV+ and MovieArk (unusually precise).

## Heuristics (all estimated, each with a method and confidence in the detail view)

- **Floor CPM:** CPM x 0.70 (web), 0.75 (OTT / mixed), 0.80 (CTV), rounded to Rs 5, never above CPM.
- **Gender:** male share per property; Unknown share = 3% app, 6% CTV or mixed web, 10% web only.
- **Age:** base curve 24/34/22/12/8 tilted by a per-property youth index.
- **Income:** base curve tilted by a per-property income index plus a metro-share effect.
- **Metro split:** language-based city weights (for example Tamil to Chennai, Telugu to Hyderabad).
- **Reach in filters:** users x metro share (if metros only) x gender x age x income shares, assuming the attributes are independent, with a minimum of 1K.

## Assumptions

- "Premium video" in the test brief is read as the OTT and CTV environments.
- "Under Rs 250 CPM" is applied to the floor CPM filter.
- Gender, age and income filters scale reach and the target match %; they do not remove properties.
- Geography offers National and Top 8 metros. Named states are not included.
- Audience values are estimates from category benchmarks and my own judgement, not measured data, and should be checked against sources such as SimilarWeb or app-store data before real buying decisions.