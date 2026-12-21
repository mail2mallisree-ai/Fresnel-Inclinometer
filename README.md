# Fresnel Inclinometer

A single-screen, keyboard- and pointer-controlled HTML5 Canvas game about
balancing cargo on a steep coastal switchback using a lighthouse inclinometer.
The project uses plain JavaScript and has no build step or external runtime
dependencies.

## Run the game

Open `index.html` in a modern browser. For local development, serve the project
directory with any static HTTP server and open its `index.html`.

## Objective

Calibrate the inclinometer, keep the cargo level while moving it along the
switchback, and avoid tipping. Level 1 teaches the core controls. Completing
Level 1 unlocks Level 2, where you must also collect two tokens and respond to
wind and sea-fog hazards.

The HUD shows the active level, node readings, balance state, route progress,
grade, and contextual feedback. A green balance indication means all node
readings are within the level's tolerance. A sustained tip while moving cargo
fails the attempt. Completing the route under the level's requirements displays
the clear state.

## Controls

| Action | Keyboard | Pointer / touch |
| --- | --- | --- |
| Counterbalance | **A/D** or **←/→** | Hold the balance buttons |
| Move cargo up/down the route | **W/S** or **↑/↓** | Hold the load buttons |
| Select a plumb-bob | **1/2** in Level 1; **1–3** in Level 2 | Drag the plumb-bob |
| Nudge the selected plumb-bob | **,** / **.** | Drag it along the inclinometer rail |
| Collect a nearby or recovered token | **E** | Click/tap the token |
| Restart the current level | **R** | Use the restart button on a failure screen or Level 2 clear screen |
| Enter Level 2 after the Level 1 clear | **2** | Tap **Enter Level 2** |

The bobs cannot pass the rail stops or overlap. On-screen controls can be held;
release the pointer to stop moving or balancing.

## Levels and hazards

### Level 1 — Coastal optics

- Uses a two-node inclinometer and a shorter switchback.
- Drag or nudge both bobs inward until their readings are balanced.
- Move cargo to the route end while correcting the balance with A/D or the
  left/right arrows.
- There are no active wind or sea-fog hazards.
- A clear unlocks Level 2.

### Level 2 — Advanced optics

- Adds a third node, a longer and steeper route, and two collectible tokens.
- Select nodes with **1–3**. The cart must contact a token on a ledge before it
  can be collected by click/tap or **E**. Tokens on the recovery platform or at a
  checkpoint can be collected directly.
- Wind follows a nine-second cycle. Gusts are active from cycle seconds four
  through six-and-a-half and alternate direction. An unguarded-ledge token can
  be blown to the lower recovery platform.
- A token left on the recovery platform for 18 seconds returns to the latest
  checkpoint and adds five seconds to the clear time.
- Sea-fog refraction starts after seven seconds and returns 13 seconds after a
  wave ends. During a wave, move all three nodes onto the illuminated marks
  within four seconds to clear the distortion. A successful wave reduces the
  overwhelm meter by one.
- Three missed waves overwhelm the instrument: cargo returns to the latest
  checkpoint, ten seconds are added, and collected tokens are preserved.
- Collect both tokens and deliver the cargo without tipping to clear the level.

## Win, failure, and restart

The level card and inclinometer panel report success or failure. A tipped load
shows **Grade Failed** and stops gameplay; press **R** or tap **Restart Level**
to retry. A successful route shows the level-clear state. Level 1 offers a
button and the **2** key to continue; Level 2 offers a restart button after the
clear.

Restart resets the current level's cargo, timer, token, hazard, and balance
state. It does not relock Level 2 after it has been unlocked.

## Project files

- `index.html` — Canvas element, page metadata, and accessible gameplay
  instructions.
- `style.css` — Full-screen responsive canvas and visually hidden instructions.
- `game.js` — Game state, input handling, collision checks, level logic, HUD,
  drawing, and animation loop.
- `README.md` — Gameplay, controls, hazards, project setup, and smoke-test guide.

## Browser smoke test

1. Open `index.html` and verify the Level 1 canvas, HUD, plumb-bobs, and controls
   are visible.
2. Reposition both nodes and confirm the HUD reports balanced and out-of-balance
   transitions. Move cargo along the route and confirm progress and grade
   readings update.
3. Complete Level 1 without tipping. Enter Level 2 using the button or **2**.
4. In Level 2, test all three node controls, collect a nearby token, observe a
   wind gust, and respond to a sea-fog alignment wave.
5. Confirm an unsuccessful balance or sustained tip gives warning/failure
   feedback. Restart with **R** and verify the current level resets immediately.
6. Confirm a Level 2 clear requires both tokens and cargo delivery, and that
   clear/failure screens offer the appropriate next action.
