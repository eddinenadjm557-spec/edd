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
- Recruit units, advance monthly turns, manage resources, research and missions.
- Local campaign save/load using browser localStorage.
- Responsive Arabic RTL command interface.

## Added gameplay systems
- Government cabinet with upgradeable ministries and national policy choices.
- Diplomacy with six fictional counterpart states, relationship scores, talks and alliance proposals.
- Trade agreements that generate recurring income and are connected to the campaign treasury.
- Administrative development screen listing all 58 Algerian wilayas with local projects and search.
- Expansion decisions persist independently in localStorage and use the core campaign economy.

## Current limitations
- The globe uses a generated stylized continent illustration, not GIS-accurate political boundaries or satellite imagery.
- Algeria is the only playable country in this first prototype. Accurate country borders, Algeria's administrative boundaries, multiplayer, server saves and realistic 3D vehicle/building assets are not implemented yet.
- All game values and unit movements are fictional simulation mechanics.
- 4K output depends on the user's display and GPU; renderer pixel ratio is capped at 2.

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
