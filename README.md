# Goop Ops

An arcade shooter with worn, gritty maps and seven characters from the BurntPeanut animated videos.
Unofficial fan project, not affiliated with anyone it depicts.

To play, open `index.html` in a browser. It works offline, and GitHub Pages serves the same file as the website.

## Changing things

You need Node 20 or newer.

    npm install
    npm run build     # packs everything into index.html
    npm run models    # only after editing a character's sculpt
    node build.mjs --out ../theburntpeanut-games/docs/goop-ops    # copy for the games site, with a Back button

| To change | Edit |
|---|---|
| How a character looks | `sculpt/characters.mjs` (faces are 2D outlines drawn onto the head; the tools are in `sculpt/kit.mjs`), or open `models/<name>.glb` in Blender and export over it with the same bone names |
| Character names, blurbs, health, speed, perks | `ROSTER` at the top of `src/chars.js` |
| What a character's parts are made of (skin, cotton, denim, hair, shell…) | `STUFF` in `src/chars.js` matches each model colour to a material; the materials are layers 16 to 25 in `src/surface.js`; creases, stubble and dirt are in `body` in `src/toon.js` |
| Character animation | `Char.update` and `die` in `src/chars.js` |
| Reload, bolt and pump animation | `src/anim.js` (key frames: time, then values) |
| Gun kick, sway, sprint, swap | `src/viewmodel.js` (`KICK` is the shove per shot) |
| Guns (damage, `rec` for aim climb, shape, painted textures), weapon skins | `src/weapons.js` |
| Map lighting | `lit`, `sun` and `lamps` in `src/level.js`; how it is worked out is in `src/light.js` |
| Maps | `src/level.js` (`nutville()` and `yard()`) |
| Modes, bot difficulty, killstreaks, movement | `src/game.js` |
| Menus, HUD, controls | `src/main.js`, `src/style.css` |
| Surface textures: rust, dirt, wood, concrete, grass | `src/surface.js` (one short function per material) |
| Clouds | `sculpt/sky.mjs`: `node sculpt/sky.mjs`, then `python3 art/webp.py` (needs Pillow), then build |
| Character outlines and shading, how scenery is lit and dirtied | `src/toon.js` |
| Sounds (all synthesised) | `src/audio.js` |

If you edit a model in Blender, don't run `npm run models` afterwards, because it overwrites the `.glb` files.

Uses three.js (MIT), meshoptimizer (MIT) and the Lilita One font (OFL).
