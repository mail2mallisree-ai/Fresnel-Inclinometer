# Fresnel-Inclinometer

A single-screen HTML5 Canvas game. Open `index.html` in a browser to play.

Level 1 introduces the two-node lighthouse inclinometer and switchback cargo route.
There are no active sea-fog refraction bands or wind hazards in this level.

Use **←/→** or **A/D** to counterbalance the two-node inclinometer. Use **↑/↓**
or **W/S** to move cargo along the switchback. Keep the load level to avoid
tipping and finish the route; press **R** to restart. On-screen controls can
also be held for both actions.

Drag either plumb-bob to reposition it along the instrument. Keyboard users can
press **1/2** to select a node and **,/.** to move its bob. The bobs cannot pass
the rail stops or overlap.

The HUD shows node balance, load progress, grade, and the active level. It gives
success or warning feedback when the instrument moves into or out of balance.
The cart collects ledge tokens on sprite contact; click or press **E** to recover
tokens on the lower platform. A tipped load fails the grade; press **R** to retry.
Completing the route displays the clear state.

Completing Level 1 unlocks Level 2; tap **Enter Level 2** or press **2** on the clear screen.
Level 2 adds a third movable node (select nodes with **1–3**, nudge with **,/.**),
a longer and steeper switchback, and periodic wind gusts that can blow two tokens
off unguarded ledges. Move the cart near a token and click it or press **E** to
collect it. Fallen tokens land on a lower recovery platform; after 18 seconds there,
an uncollected token returns to the
latest checkpoint and adds five seconds to the clear time. Collect both tokens
and complete the grade to clear Level 2. Press **R** to retry the current level.

Sea-fog refraction waves begin after seven seconds in Level 2 and recur 13 seconds
after each wave ends. During each wave, move all three nodes onto the illuminated
marks within four seconds to clear the distortion. Three missed waves overwhelm
the instrument: cargo returns to the latest checkpoint, a ten-second penalty is
added, and collected tokens are kept.
