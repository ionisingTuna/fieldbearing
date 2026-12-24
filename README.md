# Fieldbearing

https://github.com/user-attachments/assets/a2c9617d-5724-497b-a865-f7fea2b49882

[Watch the 8 second promo](promo/promo.mp4)

![Synthetic illustration of Fieldbearing scene inspection and Signal desk costs](screenshots/inspect-the-scene.png)

![Synthetic screenshot of a fictional Fieldbearing final survey log](screenshots/survey-log.png)

Read the landscape. Tune into clues. Log your bearing.

Fieldbearing is a browser-based photo field survey. A survey takes you through five locations. Inspect the scene, drop a pin on the map and log your bearing. Some scenes are 360° panoramas you can drag to explore; others are wide or still photographs.

The **Signal desk** trades points for information. A region clue costs 150 points; a field note costs 300. A pin directly on target earns up to 1,000 points before signal costs. Costs cannot take the round score below zero. Compare all five bearings in the final survey log.

- **Daily survey:** the same five scenes worldwide on each UTC date.
- **New expedition:** five randomly picked scenes from a set of 12, spread across regions.
- **Map controls:** tap or click to place a pin. Zoom to refine it. With the map focused, the arrow keys place or move the pin (Shift for bigger steps), and + and − zoom. Look buttons are available on wide and 360° imagery.

## Play locally

Download or clone this repository, then open `index.html` in a browser. No build, account, API keys or network requests are needed for play. The optional photo and map credit links go to their original sources. Best scores stay in this browser; browser privacy settings may prevent local storage.

If you prefer a local server, run `python3 -m http.server 8000` in the repository and open `http://localhost:8000`.

## Development

The app uses HTML, CSS, JavaScript and a small WebGL photo viewer that falls back to a flat panorama when WebGL is unavailable. `game.js` contains the survey and scoring rules. `media.js` bundles resized JPEG files and their credits, and `world.js` contains a simplified world outline. Location answers are stored client-side; there is no competitive leaderboard. Two photos use an approximate site pin rather than a recorded camera position, as noted in the round result. Panoramas are fixed viewpoints, not a connected street network.

With Node.js 18 or later, run `node --test game.test.js` for the rule tests. There are no dependencies to install.

See [Photo and map credits](PHOTO-CREDITS.md). The photographs retain their own licences. The map outline is based on public-domain Natural Earth data.
