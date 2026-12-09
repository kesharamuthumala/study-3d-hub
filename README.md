# Study 3D Hub

An interactive 3D floating-island study planner and focus timer built with **HTML5**, **CSS3**, **JavaScript (ES Modules)**, and **Three.js**.

## Features
- **Procedural Floating Islands & Open Books:** Each study session spawns a floating island with procedural ground textures, grass tufts, stones, shrubs, floating shards, and a centerpiece study book.
- **On-Island Subject, Timer & Start Button:** Each island floats its subject name, live countdown timer (`CSS2DRenderer`), and **Start Session** button directly above the island.
- **Focus Lock & Island Softening:** Starting a session smoothly locks the camera onto the target island, hides the HUD, and softens/blurs non-active islands until completion or stop.
- **Calendar & Multi-Drawer Workspace:** Switch dates from a top-center calendar modal and navigate between **Add**, **Summary** (Day / Week / Month breakdown, **Most Studied Subject**, daily goal progress, and study streak), **More** (Night / Dusk / Day moods, JSON export/import, sample data, and reset), and **About**.
- **Completion Chime & Celebration:** Plays a Web Audio completion chime, triggers rising particles above the completed island, and marks the book completed.

## Project Structure
- `index.html` — Page layout, HUD drawers, calendar modal, and ES module import map.
- `style.css` — Glassmorphic overlay styling, calendar grid, and 3D label states.
- `scene.js` — Three.js scene, procedural textures, island generator, camera focus-lock, moods, and particle celebrations.
- `app.js` — Session state, `localStorage` persistence, countdown timer, analytics/streaks, and keyboard shortcuts.