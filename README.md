# Loaded City

A dark cyberpunk pixel art roguelike for the browser. You walk and shoot through a top-down city that belongs to the House, and every fight turns into a card battle where both sides roll dice.

**Play:** https://novka188.github.io/core/

## The rules in one minute

- Every enemy shows its next move above its head: blue dice for the **clash**, orange dice for the **damage**, plus any effects.
- Drop an Attack or Defence card on that move to clash. Both sides roll all their clash dice, and the lower total loses its **rightmost die**. Keep rolling until one side has no dice.
- The winner's card or attack goes through and the loser's is cancelled. A winning attack then rolls its damage dice, minus 25% for each clash die the winner lost on the way.
- Everyone rolls **Speed** each turn. You can attack an enemy directly only if you are faster than it: that always hits for +2 damage, but the enemy still attacks you. Winning a clash slows that enemy by 3 for the turn.
- Winning clashes earns **SYNC**. Spend 2 to reroll your last die when it is about to break, or 3 to Overclock for extra Energy, Aim-Assist and Haste.
- If you win with every die you have left on its top face, you **crit** and roll damage twice.

## The city

Three floors, and before each one you choose between two districts. Each has its own streets, weather, signs, enemies, elite, boss and music.

| Floor | One way | The other way |
|---|---|---|
| 1 | **Gutter Market:** flooded alleys and pawn shops. Boss: Auntie Ampere | **Lantern Row:** arcades and a festival that never ends. Boss: The Parade Dragon |
| 2 | **The Kilnworks:** foundries. Boss: Foreman Kiln | **Chrome Ward:** clinics full of tanks. Boss: Mother Triage |
| 3 | **The Count Room:** vaults and velvet. Boss: The Dealer | **Halo Heights:** rooftop gardens above the snow. Boss: The Dealer |

Some bosses **call in goons**: up to two at a time, and they run when the boss falls.

**The Dealer** runs the last table. Every turn he throws two real dice, and where they land is the rule for that turn: Snake Eyes makes the lowest clash total win, any other pair doubles all damage, a seven helps his side, an eleven helps you, and anything else becomes the **Point**. Roll the Point exactly in a clash and he pays you in damage and SYNC. He also rakes your chips, swaps in loaded dice, palms one of yours, slips an IOU into your deck, calls security, and takes every tie once he is losing.

## On the floor

- **Shootouts.** Enemies shoot back, each with its own pattern, and some shots aim at where you are running to, so change direction. Your shots fill a bar over each enemy, and the fuller it is, the less HP that enemy has when the cards come out: up to 25% less, or 15% for elites and bosses.
- A full bar leaves the enemy **Staggered** for a few seconds, and it starts the battle with your gun's effect on it. Dash into a Staggered or unaware enemy for a **First Strike**.
- Dashing goes straight through shots. Crates block them, barrels blow up, floor plates give shocks on a timer, and a searchlight wakes the whole room.
- **Six guns** with different shots and effects, found in gun cases.
- **Contract board** and **drinks machine** at the start of each floor: one paid job, and drinks that last a few battles or the whole floor.
- **Laser vault:** step on three pads, then open the case. Each pad speeds the lasers up and adds more of them. Every shock costs you part of the prize.
- **Shooting range:** 20 seconds, three prize levels. One sign in four is crossed out and costs you points.
- **Courier drone:** crosses the floor once you have cleared a few rooms. Shoot it down for its parcel.
- Open the map and pick a cleared room to go straight there.

There are six heroes, six districts, five bosses, 36 enemies and goons in all, 92 cards, implants, stims, a shop, terminals and strangers with d20 checks. Runs save on their own.

## The heroes

Each hero has their own concept and 11 to 14 cards nobody else can find. About half of the cards offered in a run come from that set.

| Hero | Concept | How it plays |
|---|---|---|
| **Tavi Quill** | Katana | Sheathe to build **Iai**, then one katana Attack spends it all for clash and damage. Cuts leave **Bleed** |
| **Brickell Ode** | Wall | Defence cards that hit back, and damage that grows with Block |
| **Ansel Naught** | One big die | One shot, one large die, a free save every turn and big crits |
| **Rook Adair** | Combo | Cheap punches that hit harder for every card played that turn |
| **Juno Marsh** | Swarm | Many small dice, and Edge that sharpens each one |
| **Sable Voss** | Virus | Infect, defend, and double the numbers |

Every card and every enemy attack has its own animation: a wind-up, the hit, a short freeze on contact, knockback, and a finish.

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
| `js/data.js` | The clash and Speed numbers (`RULE`), the shootout numbers (`FIELD`), guns, drinks, contracts, cards, enemies, implants, stims, bosses' table rules, difficulty |
| `js/districts.js` | The six districts (`ZONES`), who lives in each (`GROUPS`), and the enemies and bosses of the newer three |
| `js/battle.js` | Clash rules, with no drawing code. The dice a side throws after losing some come from `sideDice()` in `js/util.js`, which the shown odds use too |
| `js/battleview.js` | The battle screen and dice animation |
| `js/fx.js` | Hit effects: freezes, knockback, camera, slashes, sparks, projectiles |
| `js/moves.js` | Which animation each card (`ANIM`) and enemy move (`FOE_ANIM`) uses, and the routines themselves |
| `js/world.js` | Floors, rooms, moving around the map |
| `js/field.js` | What happens on the map: shootouts, enemy shot patterns (`FOE_MAP`), hazards, vault, range, courier drone |
| `js/events.js` | Strangers and terminals |
| `js/gfx.js` | The painter: sculpts shaded pixel sprites from simple shapes, plus the dice |
| `js/heroes.js` | The six heroes: a pose table each, plus their weapons |
| `js/sprites.js` | Enemies, bosses and props. Human faces (not robots) share the `face()` painter |
| `js/crowd.js` | Sprites for the Dealer, his goons, and everyone in Lantern Row, Chrome Ward and Halo Heights |
| `js/scenery.js` | Floors, walls, neon signs, lighting, fog, battle backdrops and the title city |
| `js/zones.js` | How Lantern Row, Chrome Ward and Halo Heights look: floors, walls, signs, props, weather, backdrops |
| `js/art.js`, `js/cardart.js` | Card pictures, implants, stims and small icons |
| `js/audio.js` | Sound effects and music, made in code |
| `js/ui.js`, `js/main.js`, `css/style.css` | Menus, input, saving, styling |

After changing cards or enemies:

```bash
node tools/test.js
```

```bash
bash tools/sim-all.sh 120
```

The first checks the data and that the odds shown match real clashes. The second plays full runs with a bot and prints win rates for players who skip the shootouts (`floor0`), do them decently (`floor1`) and ace them (`floor2`).

## Fonts

Jersey 10, Jersey 15 and Pixelify Sans, under the SIL Open Font License. The licence texts are in `assets/fonts/`.
