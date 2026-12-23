# Loaded City

A dark cyberpunk pixel art roguelike for the browser. You walk and shoot through a top-down city that belongs to the House, and every fight turns into a card battle where both sides roll dice.

**Play:** https://novka188.github.io/core/

## The rules in one minute

- Every enemy shows its next move above its head: blue dice for the **clash**, orange dice for the **damage**, plus any effects.
- Drop an Attack or Defence card on that move to clash. Both sides roll all their clash dice, and the lower total loses its **rightmost die**. The dice it has left get +2. Keep rolling until one side has no dice.
- The winner's card or attack goes through and the loser's is cancelled. A winning attack then rolls its damage dice, minus 25% for each clash die the winner lost on the way.
- Everyone rolls **Speed** each turn. You can attack an enemy directly only if you are faster than it: that always hits for +2 damage, but the enemy still attacks you. Winning a clash slows that enemy by 3 for the turn.
- Winning clashes earns **SYNC**. Spend 2 to reroll your last die when it is about to break, or 3 to Overclock for extra Energy, Aim-Assist and Haste.
- If you win with every die you have left on its top face, you **crit** and roll damage twice.

There are three heroes, three floors, three bosses, 46 cards, implants, stims, a shop, terminals and strangers with d20 checks. Runs save on their own.

## Controls

| | Keyboard and mouse | Touch |
|---|---|---|
| Move | WASD or arrows | Drag anywhere |
| Shoot | Mouse, or J to auto-aim | Fire |
| Dash | Space or Shift | Dash |
| Use | E | Use |
| Map, deck, pause | M, C, Esc | Buttons at the top |
| Battle | Drag cards, or 1–9, arrows, Enter. E ends the turn, Q overclocks | Drag cards, or tap a card and then a target |

## How it is hosted

GitHub Pages serves this repository as plain files, with no build step. To set it up again, open **Settings → Pages**, choose **Deploy from a branch**, pick the branch that holds these files and the **/ (root)** folder, then save.

You can also open `index.html` straight from disk.

## Changing things

| File | What is in it |
|---|---|
| `js/data.js` | The clash and Speed numbers (`RULE`), cards, enemies, implants, stims, bosses' table rules, difficulty |
| `js/battle.js` | Clash rules, with no drawing code |
| `js/battleview.js` | The battle screen and dice animation |
| `js/world.js` | Floors, rooms, enemies on the map |
| `js/events.js` | Strangers and terminals |
| `js/gfx.js` | The painter: sculpts shaded pixel sprites from simple shapes, plus the dice |
| `js/sprites.js` | Heroes, enemies, bosses and props. Human faces (not robots) share the `face()` painter |
| `js/scenery.js` | Floors, walls, neon signs, lighting, fog, battle backdrops and the title city |
| `js/art.js` | Card pictures, implants, stims and small icons |
| `js/audio.js` | Sound effects and music, made in code |
| `js/ui.js`, `js/main.js`, `css/style.css` | Menus, input, saving, styling |

After changing cards or enemies:

```bash
node tools/test.js
```

```bash
bash tools/sim-all.sh 120
```

The first checks the data and that the odds shown match real clashes. The second plays full runs with a bot and prints win rates.

## Fonts

Jersey 10, Jersey 15 and Pixelify Sans, under the SIL Open Font License. The licence texts are in `assets/fonts/`.
