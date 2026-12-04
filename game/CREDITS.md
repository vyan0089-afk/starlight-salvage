# Credits — Starlight Salvage

Game code, names, story, and all drawn art are original to this entry.
Third-party material used under its own licence, embedded in `game/`:

## Images (backgrounds, embedded — never hotlinked)

- `images/nebula.jpg` — space background by OpenGameArt (CC0, no attribution
  required). Source: https://opengameart.org/content/space-background
  (file `bg5.jpg`, 1280x1024). Downscaled/cropped to 1280x720, JPEG quality 72.
  Used as the star-map backdrop.
- `images/bubble.jpg` — Bubble Nebula photograph, Unsplash free licence
  (no attribution required). Source:
  https://images.unsplash.com/photo-1462331940025-496dfbfc7564 (1600x1520).
  Downscaled/cropped to 1280x720, JPEG quality 72. Used as the title screen.
- `images/earth.jpg` — Earth from the ISS photograph, Unsplash free licence
  (no attribution required). Source:
  https://images.unsplash.com/photo-1446776811953-b23d57bd21aa (1600x1065).
  Downscaled/cropped to 1280x720, JPEG quality 72. Used as the win screen.

## Planets (NASA photographs, public domain — US government work)

- `images/planets/jupiter.jpg` — Jupiter, Hubble Space Telescope (WFC3,
  21 April 2014). Source: https://commons.wikimedia.org/wiki/File:Jupiter_and_its_shrunken_Great_Red_Spot.jpg
  Centre-cropped to square, resized to 512x512, JPEG quality 80.
- `images/planets/saturn.jpg` — Saturn with rings, Cassini. Source:
  https://commons.wikimedia.org/wiki/File:Saturn_closeup.jpg
  Cropped to square (full height, rings kept), resized to 512x512, JPEG 80.
- `images/planets/mars.jpg` — Mars, Valles Marineris. Source:
  https://commons.wikimedia.org/wiki/File:Mars_Valles_Marineris.jpeg
  Centre-cropped to square, resized to 512x512, JPEG quality 80.
- `images/planets/neptune.jpg` — Neptune, Voyager 2 (colour calibrated).
  Source: https://commons.wikimedia.org/wiki/File:Neptune_Voyager2_color_calibrated.png
  Centre-cropped to square, resized to 512x512, JPEG quality 80.
- `images/planets/uranus.jpg` — Uranus, Voyager 2. Source:
  https://commons.wikimedia.org/wiki/File:Uranus2_(cropped).jpg
  Centre-cropped to square, resized to 512x512, JPEG quality 80.
- `images/planets/mercury.jpg` — Mercury, MESSENGER. Source:
  https://commons.wikimedia.org/wiki/File:Mercury_in_color_-_Prockter07_centered.jpg
  Centre-cropped to square, resized to 512x512, JPEG quality 80.
- `images/planets/moon.jpg` — the Moon (full disc). Source:
  https://commons.wikimedia.org/wiki/File:FullMoon2010.jpg
  Centre-cropped to square, resized to 512x512, JPEG quality 80.
  All seven are NASA images in the public domain; no attribution is
  required, listed here for provenance. Each planet site is assigned one
  photo deterministically from a hash of its site id (see `src/render.js`).

## Sprites (Kenney Space Shooter Remastered, CC0 — no attribution required)

- `images/kenney/*.png` — ship, damage states, UFO, enemy, meteors, laser,
  power-up star, engine flames, starfield background. Source: Kenney,
  Space Shooter Remastered (https://kenney.nl/assets/space-shooter-redux),
  licence CC0 1.0 Universal (public domain). Used as the player ship (with
  hull damage states), anomaly/derelict icons, asteroid-belt rocks, mining
  laser, engine flame, relic marker, and the loss-screen backdrop.

## Fonts (embedded WOFF2, SIL Open Font License 1.1)

- Orbitron 700 — `fonts/orbitron-700.woff2`, licence `fonts/OFL-orbitron.txt`
- Rajdhani 500 / 600 / 700 — `fonts/rajdhani-*.woff2`, licence `fonts/OFL-rajdhani.txt`
- Share Tech Mono 400 — `fonts/sharetechmono-400.woff2`, licence `fonts/OFL-sharetechmono.txt`

All sound is synthesised at run time with WebAudio (`src/audio.js`); no audio
files are shipped. No network requests are made at any point: every script,
image, and font is a file inside `game/`.
