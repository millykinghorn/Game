# Across the Bar

A first-person runner for iPad. Level 1: get from the street, through the courtyard and the bar, to her at the DJ booth, dodging moving people and spilled drinks. Works offline once it's been added to the Home Screen.

## How to play
- You run forward automatically.
- Tap the **left** or **right** half of the screen to step one lane over.
- Collect the hearts: your score is how many you're holding when you reach her. A restart puts them all back.
- Bumping into someone or stepping in a spilled drink restarts the level.
- On a laptop: ← / → (or A / D).
- The speaker button, top right, turns the sound off and on.
- Level 2: hold to drink, let go to stop, and try to split the G in as few pints as you can. After finishing level 1 once, you can go straight there from the title screen.
- Level 3: pull back and let go to take a penalty, or swipe towards the goal. Score 3 out of 5 to win. It opens once you've split the G.
- Level 4: cook sausage stew and potato scones. Drag the ingredients in, in the order of the recipe, then flip the scones, before time runs out. It opens once you've won level 3.
- Level 5: the dance mat. Tap each arrow (or use the arrow keys, or D F J K) as it lands on its outline, in time with the music. Score 60 to win. It opens once you've won level 4.
- Level 6: the climb. Tap (or hold) the left or right side of the screen, or use ← / →, to bounce from ledge to ledge up to the picnic. It opens once you've won level 5.

## Put it on GitHub Pages
1. Create a new repository on your personal GitHub account (e.g. `across-the-bar`).
   - On a free account, Pages only works from a **public** repo.
2. Upload everything in this folder to the repo (drag the files into **Add file → Upload files**, keeping the `js/` and `icons/` folders).
   - `preview.html` and `style-frames/` are only for design previews and can be left out.
3. Go to **Settings → Pages**, set **Source** to *Deploy from a branch*, choose `main` and `/ (root)`, and save.
4. After a minute or two the game is live at `https://<your-username>.github.io/across-the-bar/`.

## Install on the iPad (offline)
1. Open that link in **Safari** while online, and let it load fully.
2. Tap **Share → Add to Home Screen**.
3. Open it from the new icon. From now on it works in aeroplane mode too.

## Updating the game
After uploading new files, open the game once while online; it fetches the latest version and refreshes its offline copy. If you add new files, list them in `sw.js` (the `FILES` list) and bump the version in `CACHE` (e.g. `v1` → `v2`).

## Where things live
| File | What it does |
|---|---|
| `js/level1.js` | **Level design:** speed, lanes, every obstacle and heart, the background crowd and the ending message. Most tweaks happen here. |
| `js/world.js` | Builds the courtyard and bar, the people, and her (`makeCharacter2`). |
| `js/obstacles.js` | How obstacles move, throw drinks and collide. |
| `js/hearts.js` | The hearts and picking them up. |
| `js/sound.js` | Music and sound effects, all generated in code. |
| `js/main.js` | Game loop, tapping, camera, score and ending. |
| `level2.html`, `js/level2.js` | Level 2: split the G. The camera, rules and her holding the pint. |
| `level3.html`, `js/level3.js` | Level 3: penalties. Aiming, the keeper (`KEEPER`), the headache (`HEADACHE`) and how many goals you need (`TO_WIN`). |
| `js/stadium.js` | The pitch, goal, crowd and ball in level 3. |
| `level4.html`, `js/level4.js` | Level 4: stew and scones. The recipe (`RECIPE`), time limit (`TIME`) and penalty. If you change them, update the card in `level4.html` too. |
| `js/kitchen.js` | The kitchen, pot, griddle, bowls and food in level 4. |
| `level5.html`, `js/level5.js` | Level 5: the dance mat. Scoring, timing and how fast the arrows fall. |
| `js/song.js` | The song in level 5, and the dance steps (`DANCE`). |
| `js/arcade.js` | The Margate arcade and the two dancers in level 5. |
| `level6.html`, `js/level6.js` | Level 6: the climb. Its height, jumping, ledges and campfires. |
| `js/hill.js` | The rock face, ledges, hilltop picnic and deer in level 6. |
| `js/celebrate.js` | The floating hearts after a win. |
| `js/garden.js` | The pub garden in level 2. |
| `js/pint.js` | The pint glass, its label and the drink inside. |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline support and the Home Screen icon. |

To change the ending message, edit `message` in `js/level1.js` (`\n` starts a new line).

## Testing shortcuts
- `index.html?d=30` starts the run 30 m in (best scores aren't saved for these runs).
