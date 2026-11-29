# SOVARION — World Command

An initial web-based foundation for a global strategy simulation. This branch adds an interactive 3D globe and a responsive command interface.

## Run locally

Because the prototype loads JavaScript libraries and geographic boundary data from public CDNs, run it through a local web server (do not open the HTML as a `file://` URL).

With Python installed:

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

Alternatively, enable GitHub Pages for this repository and publish the branch/root directory.

## Implemented in this build 0.6

- Interactive 3D globe using Globe.gl / Three.js, with day/night Earth imagery, atmosphere and terrain bump texture.
- Day/night imagery toggle and three GPU-dependent render pixel-ratio presets (balanced/high/ultra), saved locally.
- Large-display layout support with a 4K display target; actual resolution and performance depend on the browser, monitor and GPU.
- World country polygons loaded from a public GeoJSON dataset.
- Mouse drag rotation, scroll zoom, clickable country selection.
- Zoom in/out, reset view, auto-rotation toggle.
- Country borders and demo marker layer toggles.
- Country overview panel with a small manually curated set of capital/flag labels.
- Prototype simulation clock with pause and speed controls.
- Local browser save for clock, layer settings, field entities and policy simulation state.
- Responsive desktop/mobile layout and controls help dialog.

### Field command prototype added in build 0.2

- Create selectable motorized-group entities at the selected country's approximate GeoJSON coordinate average.
- Create player-base markers at the selected country's approximate coordinate average.
- Select a unit, arm the move command, then click a location on the globe to relocate it; a visual arc records the route.
- Save and restore created units, bases, clock and layer preferences in this browser's localStorage.

### Government and policy prototype added in build 0.3

- Each selected map feature receives a persistent gameplay government profile with treasury, stability, public approval, tax rate and defence readiness indicators.
- Public reform, tax increase and defence budget actions change those values and treasury using explicit game-balance rules.
- Switching selected countries switches to their separate saved simulation profile.

These government values are generated for gameplay and are **not factual statistics** about the real countries. Real current leaders, election results, budgets and military strength have not been connected to verified datasets. The globe shows geographic features from a public GeoJSON file; it does not yet provide a verified sovereign-state database.

Movement is an instant prototype relocation, not a simulated travel order. Country coordinate averages are visual approximations and can be inaccurate for large, fragmented or dateline-crossing territories. Base and unit names/types are fictional gameplay entities, not real-world deployments.

## Explicit limitations

This remains an evolving strategy prototype, not a complete strategy game. The current build has working sandbox foundations for national economic indicators, AI government decisions, elections, diplomacy records, research progress, and land/air/naval formation markers. It does **not** yet implement verified real-world country statistics or leaders, complete sovereign-state and ISO-coded data, administrative city/region boundaries, real road/rail/sea-lane GIS, realistic 3D military models, combat resolution, logistics and supply simulation, a full technology tree, missions, multiplayer networking, or a native 4K asset pipeline. The available Blue Marble/night Earth imagery is a remote texture and has not been verified as native 4K resolution. The policy desk is a small fictional gameplay simulation, not a real-world government simulator. The legacy map markers and mission progress are illustrative demo data; field-command units and bases are locally saved prototype entities. The map dataset and libraries require an internet connection.

## Technical notes

- No build step or package installation is required.
- Globe.gl is loaded from unpkg; world boundaries are fetched from a public GitHub-hosted GeoJSON file.
- The app uses browser localStorage for local prototype settings only.
- 4K remains a display/layout target, not a claim that every texture is 4K. The globe now has selectable day/night imagery and pixel-ratio quality presets; actual sharpness/performance depend on the remote texture resolution, browser, monitor and GPU. A verified native 4K asset pipeline is still not implemented.

## Next engineering milestones

1. Pin and vendor dependencies or add a reproducible package/build setup.
2. Replace demo geographic data with a maintained, licensed Natural Earth dataset and robust country identifiers.
3. Add real country metadata and a data-driven country selection model.
4. Replace generated policy values with verified, sourced country datasets and date-stamped real-world context.
5. Build travel-time unit orders, logistics, and combat simulation.
6. Add regional/city map levels and performance profiling.
7. Add actual high-resolution 3D assets and graphics quality controls.


## Build 0.4.0 — Strategic systems foundation

- Added per-country sandbox economic indicators: GDP model, inflation, unemployment, industrial capacity, energy capacity and food security.
- Added treasury-funded industry, energy and agriculture investment actions.
- Added diplomacy records for trade agreements, non-aggression pacts and science accords. These are local simulation records only.
- Added a research programme that advances by simulated days and records completed projects.
- Added a world intelligence/event feed with a persistent local event history.
- Added daily economic progression and animated unit movement orders that advance with simulation time.
- Recruitment and forward-base construction now consume treasury funds.
- Added responsive command panels for Politics, Economy, Military, Diplomacy, Research and World views.
- All generated economic and government figures are fictional gameplay values; they are not verified real-world country statistics. No real-world diplomacy or external communications are performed.

This remains an evolving browser strategy prototype. Advanced combat, logistics, detailed city/state maps, authoritative country datasets, high-resolution 3D models, multiplayer networking and a verified native-4K art pipeline are not yet implemented.


## Build 0.6.0 — World AI, elections and force domains

- Added stable internal territory identifiers derived from the map feature names. These are game identifiers, not ISO country codes.
- Added independent generated economy and government profiles for every feature in the 177-feature world GeoJSON layer.
- The daily simulation now updates all mapped territories, not only the player-selected territory.
- Added deterministic AI government strategies: industrial growth, social stability, energy security and trade/food development. AI decisions spend simulated treasury and change the related indicators; occasional reports are added to the event feed.
- Added a curated reference-location layer with city, seaport and airport markers, including six Algerian cities. These are approximate point markers, not official GIS infrastructure records.
- Added independent map-layer controls for cities, seaports and airports.
- Campaign saves now include route history and selected unit in addition to the existing economy, government, AI, research, events and movement-order state.
- Unit travel progress now scales with the simulation speed and pauses with the simulation clock.

### Geographic and simulation data limits

The currently connected GeoJSON contains 177 named geographic features with a single `name` property. It does not provide ISO codes, administrative subdivisions, verified capitals, roads, or complete city and infrastructure datasets. The new internal territory IDs are stable gameplay keys only. The city, port and airport coordinates are curated approximate reference markers. No road network, provincial boundaries, live intelligence feed, real government AI, combat simulation, or multiplayer networking is claimed by this build.


- Added sandbox election countdowns for every mapped feature and a player-triggered early national election action. Simulated results change the fictional administration/opposition names and approval/stability values.
- Added economic/stability crisis detection with one-time crisis and recovery events when thresholds are crossed.
- Added three recruitable force domains: land formations, air wings and naval task groups, each with a distinct treasury cost, map marker color and saved domain identity.
- Unit formation type, strength and supply summary are shown in the field command list. This is not yet combat or logistics simulation.


## Build 0.7.0 — Advanced Strategic Command

This build adds a second simulation layer on top of the existing globe, government, economy and force foundations:

- Strategic Command Center with War Room, Technology, Relations, Market, Intelligence and Orders tabs.
- Military doctrine presets: Balanced, Territorial Defense, Rapid Maneuver and Economic Mobilization.
- Readiness drills, supply programmes, strategic reserve actions and mobilization/stand-down orders.
- Abstract combat-resolution gameplay using fictional strength, morale, supply and national readiness values.
- Expanded technology tree with industry, energy, logistics, aerospace, maritime, cyber, strategic AI and orbital research projects.
- Technology effects are integrated into the sandbox economy/force systems and advance with simulated days.
- Foreign-relations scores with trade partnerships, non-aggression pacts, strategic alliances, aid and sanctions as game-state actions.
- Closed strategic market with simulated energy, metals, food and export transactions.
- Intelligence archive and generated strategic reports.
- Local persistence for the advanced command layer.
- Installable PWA shell and service worker for the local static application.
- GitHub Pages deployment workflow for the feature branch.

### Important scope boundary

SOVARION is a browser strategy game prototype under active development. The new combat, diplomacy, intelligence, market and technology systems are fictional game mechanics. They do not represent live military command, real government actions, real intelligence, live commodity prices, or engineering guidance. The game is not yet equivalent to a commercial AAA/Play Store title, and no honest developer can guarantee that a prototype is “better than every 5-star game” before real user testing, performance profiling, art production and release.

### Recommended production path

1. Replace approximate geographic markers with a licensed, authoritative geographic data pipeline.
2. Add administrative-region datasets and true map-level transitions.
3. Add a proper asset pipeline for optimized 3D units, cities, terrain and effects.
4. Add deterministic combat, logistics, diplomacy and economy test suites.
5. Add account/cloud saves and multiplayer networking when a backend is available.
6. Profile desktop/mobile GPU and memory use before claiming 4K or high-end device support.
7. Run the game through GitHub Pages and gather player feedback before merging the feature branch into main.


## Build 0.8.0 — National Atlas and movement orders

- Added a National Atlas panel that follows the currently selected country and lists available curated city, seaport and airport reference markers.
- Added country/location navigation breadcrumbs, category filters and text search.
- Selecting a listed location moves the globe camera to that coordinate at a closer zoom level.
- Added an explicit return-to-world camera control.
- Replaced linear latitude/longitude interpolation with great-circle movement so routes follow a globe-aware arc and handle longitude wrap-around.
- Movement duration now depends on formation domain: abstract land, air and naval travel-speed values are different.
- Movement consumes simulated supply as the formation travels; completed orders report approximate distance and estimated simulated travel hours.
- Newly recruited formations record their recruiting country so the command center can scope force status and research supply bonuses.
- Advanced technology research now advances according to its configured simulated duration and applies its gameplay effect to the correct country's profile when completed.
- Updated the offline application shell cache to include the new National Atlas module and remove stale app-shell caches.

### Validation performed

- JavaScript syntax parsing passed for src/app.js, src/navigation.js, src/advanced-systems.js, src/world-data.js and sw.js.
- Confirmed that the HTML loads the advanced command and navigation modules.
- No real browser session, visual regression test, or cross-device performance test was available in this development pass.

### Current map-level boundary

The National Atlas currently navigates the world, selected country and curated location points. It does not yet display true province, state, wilaya, district or municipal polygon boundaries. Those require a separately sourced, licensed and schema-validated administrative-boundary dataset. The currently listed city/port/airport points are approximate reference markers, not verified infrastructure records.

### Movement model boundary

Travel is now distance-based great-circle interpolation with different abstract speeds for land, air and naval formations and a simple supply drain. It does not yet calculate terrain, roads, railways, sea lanes, weather, border permissions, refuelling, convoy capacity, interception or tactical pathfinding. These are future simulation layers, not implemented features.


## Python Windows desktop rebuild

A separate Python/Panda3D desktop application is being developed without deleting or replacing the browser prototype. The new implementation lives in the `desktop/` directory on the `python/windows-rebuild` branch.

See [desktop setup and build instructions](desktop/README.md). A Windows GitHub Actions workflow runs the simulation tests and packages a downloadable application artifact when the branch is updated.
