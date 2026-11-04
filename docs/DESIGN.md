# Rank It — screen designs

Canvas with clickable mock-ups: https://claude.ai/artifact/1NFSiEwqBjKMW5U82GZjAT (open in a browser; press Play on Home).

All screens are landscape, 844×390 pt, on the night background, with 44 pt side padding. Fonts: Fredoka (600/700) for prompts, titles and numbers; Inter for small UI text.

## Home (built)
- Left: "RANK" (ink, ice glow) over "IT!" (pink, pink glow), 72 pt Fredoka bold; tagline in muted; a thin gradient bar; row with a gear button (→ Settings) and the spice flames.
- Spice flames: a pill with the level name ("Medium") and 4 flame icons; flames up to the chosen level fill with that level's color (#FFB020, #FF7A3D, #FF2E97, #FF3B5C), the rest are outlines.
- Right: two large buttons on surface with a 2 pt neon border and glow: "Card mode" (ice, cards icon) and "Phone only" (pink, phone icon), each with a one-line subtitle.

## Card mode (built)
- Top bar: home button left, "12 / 80" counter centre, type chip right ("Talk · Mild").
- White prompt card (≈620 wide, radius 26, electric 3 pt ring + glow), Fredoka 26 dark text.
- Scale under it: low label (ice) and high label (pink) above the ends, "1" and "10" glowing badges, gradient bar between.
- Hint at the bottom: "Tap anywhere for the next prompt". Next card slides out left, new one slides in from the right.

## Settings (built)
- Left: back button, "Settings" title, note that spice lives on Home.
- Right: rows on surface with a toggle: "Acting prompts" (pink when on), "Haptics" (electric when on).

## Phone-only 1 — Players
- Left: back, "Who's playing?", subtitle, labelled name input with an electric glow + add button, big pink "Deal the numbers" button at the bottom.
- Right: "7 players" count, two-column grid of player chips: color dot, name, remove (×). The first captain has a small yellow "Captain" badge.
- Player colors: #22E4FF, #FF2E97, #A34BFF, #FFB020, #7CFF6B, #4D8BFF, #FF5C6E (+3 more for 10 players).

## Phone-only 2 — Deal
- Left: "Round 2 · Player 3 of 7", "Pass the phone to", the player's name huge in their color, a line asking others to look away, progress dashes.
- Right: a 210 pt circular hold button in the player's color: idle shows an eye icon + "Hold to see"; while pressed shows the number at ~110 pt. Below: "Got it, next player".

## Phone-only 3 — Captain picks 1 of 4
- Title "Mia, pick this round's prompt" (captain name in their color), "Round 2 · captain".
- Four white prompt cards in a row: a dark type chip colored by spice ("Talk · mild"), the prompt text, a mini gradient scale with low/high labels (darker teal #08809A and pink #C2116A for contrast on white).
- Hint: "Tap one to play it. The other three go back into the deck."

## Phone-only 4 — Ranking
- Top: the chosen prompt as a white banner (62 pt tall).
- Left: slot grid (4 columns for 7 cards: 4 + 3), cards 100 pt tall. Filled slot = face-down card back: surface, 2 pt border in the player's color, "?" in that color, name below. Empty slot = dashed outline; the drop target under a dragged card glows electric with "Drop here". Slot numbers in the corner. Scale bar with the prompt's low/high labels under the grid.
- Right panel: "To place · 3", remaining cards in a tray; a dragged card lifts (tilted ~7°, scaled up, strong glow). A short hint, then a disabled "Lock in · 3 left" button (dim red) that turns active red when all slots are filled.

## Phone-only 5 — Locked + reveal
- Banner gets a red ring and a lock icon.
- Tapping a card flips it: dark raised face, big number in a color from the 1→10 ramp (#22E4FF … #FF2E97), name below.
- Right panel: "Locked in" badge, "Tap each card to reveal", "4 of 7 revealed", pink "Next round · Jonas" button.
