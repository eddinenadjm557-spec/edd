# SOVARION — World Hegemony

A playable browser-based strategy prototype, not a design-only specification.

## Run it
- Serve this folder with any static HTTP server, or deploy it with GitHub Pages.
- Three.js and OrbitControls load from jsDelivr; an internet connection is required.
- No build step or API key is required.

## Implemented
- Interactive Three.js 3D globe with orbit, zoom, pan, lighting, atmosphere and stars.
- Clickable unit and facility markers.
- Select a unit and click the globe to set a destination; units visibly move.
- Construct supply facilities, power stations, research centers and commercial ports.
- Recruit land, air, naval, logistics and reconnaissance formations with different costs, movement rates and map silhouettes.
- Advance one synchronized monthly simulation tick for economy, world events, elections and modern indicators.
- Construct supply centers, power stations, renewable energy, research centers, universities, commercial ports, airports, hospitals and rail infrastructure.
- Manage resources, research, missions, population and national stability.
- Local campaign save/load using browser localStorage.
- Responsive Arabic RTL command interface.

## Added gameplay systems
- Government cabinet with upgradeable ministries and national policy choices.
- Diplomacy with six fictional counterpart states, relationship scores, talks and alliance proposals.
- Trade agreements that generate recurring income and are connected to the campaign treasury.
- Administrative development screen listing all 58 Algerian wilayas with local projects and search.
- Expansion decisions persist independently in localStorage and use the core campaign economy.

## Current limitations
- The globe uses Earth texture assets from the Three.js sample planet set, with a stylized procedural fallback available in the code; it does not yet render GIS-accurate political borders.
- Algeria is the starting campaign. The country selector can focus other listed countries, but independent country-specific campaign economies and governments are not yet complete. Accurate country borders, Algeria's administrative polygons, multiplayer, server saves and high-detail 3D asset models are not implemented yet.
- All game values and unit movements are fictional simulation mechanics.
- 4K render targets depend on the user's display, GPU, browser memory and performance; choosing 4K does not guarantee a native 4K display or photorealistic 4K assets.

## Next milestones
1. Add licensed geographic data and country selection.
2. Add Algeria's 58 wilayas and city-level navigation from verified administrative datasets.
3. Add visible 3D facility/vehicle models, pathfinding and richer missions.
4. Expand government, diplomacy, trade, AI opponents and campaign scenarios.
5. Add automated browser tests and performance profiles.

This is an early playable prototype, not a finished commercial-scale grand strategy game.

## Graphics resolution controls
- Select Auto, Full HD (1920-wide render target), or 4K UHD (3840-wide render target).
- Select Low / Medium / High / Ultra quality caps and toggle adaptive resolution.
- Auto mode adjusts internal render scale from recent frame time to balance sharpness and responsiveness.
- The 4K option creates a 3840-pixel-wide WebGL drawing buffer (height follows the viewport aspect ratio); actual display detail still depends on the monitor, GPU, browser, and source asset resolution.
- The current globe texture set is 2K-class imagery; this is not yet a complete 4K terrain/city asset pipeline. Detailed local GIS terrain, buildings, and high-resolution unit asset packs remain future work.

## World simulation expansion
- Added a broad country-and-capital roster across six regions; selecting a country updates the campaign header and focuses the globe camera. The roster is a strategic reference layer, not a verified complete list of all sovereign entities.
- Added clickable globe markers for listed capitals and a starter set of Algerian cities and ports (Algiers, Oran, Tlemcen, Constantine, Annaba, Setif, Ghardaia, Tamanrasset and selected ports).
- Added a basic election cycle, candidate platform choices and a legitimacy/stability event log.
- Added recurring procedural international news/events and player response choices that affect campaign resources.
- Added autonomous rule-based AI governments for the listed countries: each government tracks economy, stability, food, energy, research and treasury, then chooses policy actions every two campaign months. AI indicators and decisions persist in local saves.
- Added three local campaign save slots in addition to the existing autosave. Save slots now include the core campaign, government/diplomacy expansion and advanced simulation state, and restore them without requiring a page reload.

## Geographic and simulation scope
- The new country selector is a curated starter list, not a complete 195-country dataset; markers indicate capital locations, not accurate national borders.
- City/port markers are approximate point locations and do not yet include roads, regional boundaries, port geometry or city-level 3D assets.
- The international AI layer now performs autonomous rule-based policy updates and generates reports from changing country indicators. These are game simulations, not predictions or live intelligence. Deeper diplomatic negotiation, country-specific playable campaigns, full polling models and multiplayer synchronization remain future work.


### Simulation depth
- The world layer is designed to stay active across long campaigns instead of showing empty panels.
- Events are fictional simulation outcomes inspired by real-world systems; they are not live news or real military/economic intelligence.
- Country coordinates are gameplay map points, not authoritative GIS borders. Accurate polygon borders and a complete city/road/airport dataset are a separate data layer.
- Graphics modes include Auto, Full HD and 4K UHD render targets. 4K here means a 3840px-class renderer target when the browser/GPU/display can sustain it; it does not imply photorealistic 4K assets or guaranteed native 4K on every device.


## Validation and publishing

The automated project check also verifies unique HTML IDs, local asset references, JavaScript syntax, the 58-wilaya list and a minimum-size world roster. It does not replace manual browser playtesting.
- Run `npm run check` to validate required files, local asset references and JavaScript syntax.
- GitHub Actions runs these checks on every push to `main`.
- To enable automatic GitHub Pages deployment, first open **Settings → Pages** and select **GitHub Actions** as the build source. Then add a repository Actions variable named `ENABLE_PAGES` with value `true`. Until then, the workflow runs validation and skips deployment.
- The project is still a browser prototype. Automated syntax checks do not replace real browser testing on the user's device, graphics hardware and network.
