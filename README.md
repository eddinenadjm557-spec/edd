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

## Implemented in this build 0.3

- Interactive 3D globe using Globe.gl / Three.js.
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

This is a foundation prototype, not a complete strategy game. It does **not** yet implement verified real-world country statistics or leaders, all country capitals, city/region maps, realistic military units, combat, diplomacy/treaties, a full economy, research, missions, multiplayer, or a native 4K asset pipeline. The policy desk is a small fictional gameplay simulation, not a real-world government simulator. The legacy map markers and mission progress are illustrative demo data; field-command units and bases are locally saved prototype entities. The map dataset and libraries require an internet connection.

## Technical notes

- No build step or package installation is required.
- Globe.gl is loaded from unpkg; world boundaries are fetched from a public GitHub-hosted GeoJSON file.
- The app uses browser localStorage for local prototype settings only.
- 4K remains a display/layout target only. The browser/device controls actual rendering resolution; a native 4K art/texture pipeline and graphics quality controls are not implemented.

## Next engineering milestones

1. Pin and vendor dependencies or add a reproducible package/build setup.
2. Replace demo geographic data with a maintained, licensed Natural Earth dataset and robust country identifiers.
3. Add real country metadata and a data-driven country selection model.
4. Replace generated policy values with verified, sourced country datasets and date-stamped real-world context.
5. Build travel-time unit orders, logistics, and combat simulation.
6. Add regional/city map levels and performance profiling.
7. Add actual high-resolution 3D assets and graphics quality controls.
