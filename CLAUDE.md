# Rank It — project brief for Claude

A landscape party game for Android (iPhone later), built with Expo. Personal project: public GitHub repo, APKs on GitHub Releases, never in app stores.

## Working with the owner

- Experienced coder, new to app architecture and stacks. Explain *decisions* (why this structure, this library, this data shape) in plain terms; keep code explanations brief.
- Plan before big changes; build in steps that end with something testable on the phone.
- Dev runs through **tunnel mode**: `npx expo start --tunnel` (LAN mode is blocked by the home router). Testing happens in **Expo Go** on an Android phone.

## The game

**Card mode** (players have the physical 1–10 number cards): one prompt in the middle of the screen with a 1–10 scale under it; tap anywhere for the next prompt.

**Phone-only mode** (not built yet — Step 2):
- 3–10 players. Each round a **captain** rotates through the players in order. The captain **also plays**: gets a number and ranks every card, their own included.
- Round flow: **Deal → Pick prompt → Ranking → Locked → Reveal → Round end → Deal…**
  1. Deal: shuffle 1–10, give the first N to the players (unique by construction). Pass-the-phone screen per player: "Pass the phone to Mia" → **press and hold** to see the number, release hides it → "Got it, next player".
  2. Pick: the captain sees **4 prompts** side by side, taps one; the other 3 go back to the end of the deck.
  3. The chosen prompt becomes a banner at the top. Everyone answers aloud in character.
  4. Ranking: face-down player cards (name + color on the back) in a tray; the captain drags them into numbered slots, low on the left. Up to 5 slots → one row; 6–10 → two rows, top row takes the extra card when odd. Dropping on a filled slot swaps. Dragging back to the tray unplaces.
  5. **Lock in** is enabled only when every slot is filled; then tapping a card flips it to show its number.
- Still undecided: marking out-of-order cards on reveal, and scoring.

**Settings:** spice is chosen on the **home screen** as 1–4 flames (mild, medium, spicy, wild). The Settings screen has: acting prompts on/off, haptics on/off.

## Stack (and why)

| Piece | Choice | Why |
| --- | --- | --- |
| Framework | React Native + Expo, TypeScript | One codebase for Android and later iPhone; fast refresh via Expo Go |
| Screens | Expo Router (`app/` folder = routes) | File structure is the navigation map |
| State | Zustand stores wrapping pure reducers | Rules stay testable; stores do the impure work |
| Storage | AsyncStorage via zustand `persist` | Works inside Expo Go (MMKV would need a dev build) |
| Visuals | expo-linear-gradient, react-native-svg, `boxShadow` for glows, Fredoka + Inter fonts | |
| Drag & animation (Step 2) | react-native-gesture-handler + react-native-reanimated | Drags run on the UI thread at 60 fps |
| Tests | Node's test runner via tsx (`npm test`) | Engine tests need no React Native |
| Release | `.github/workflows/android-release.yml`: tag `v*` → prebuild + Gradle → APK on a GitHub release | No Expo account needed |

**Rules for dependencies:** install with `npx expo install <pkg>` (picks SDK-matched versions), never `--force`/`--legacy-peer-deps`. Only use libraries that run in **Expo Go** unless the owner agrees to switch to a development build.

## Architecture

```
app/          screens (routes). _layout.tsx loads fonts, hides the status bar
components/   PromptCard, ScaleBar, SpiceFlames, ui.tsx (Screen, IconButton, ModeButton, Toggle), icons
engine/       pure game logic: types, shuffle (Fisher–Yates), deck filter + validateDeck, cardMode reducer, deal
store/        settings (persisted), cardMode
content/      deck.en.json (prompts) + deck.ts loader
theme/        colors, gradient, spice colors, fonts, glow()
```

- One-way loop: screens send actions → reducer computes next state → screens redraw.
- `engine/` **never imports** from `app/`, `components/` or `store/`. No randomness inside reducers: shuffled orders/dealt numbers arrive inside actions (the store generates them).
- Phone-only mode should be a reducer/state machine in `engine/` with explicit phases, so impossible actions (lock in during dealing) are rejected by construction.
- Store ids, not copies (a round references prompt ids).

## Data

Prompt: `{ id, text, low, high, kind: "talk" | "act" | "finish", spice: 1 | 2 | 3 | 4 }`. The id never changes when text is reworded. `npm test` validates the whole deck file.

Planned round state: captain index, 4 prompt choices, chosen prompt id, number per player id, slots (player id or empty), locked flag, revealed set.

## Design

Dark neon look. Design canvas (screens to match): https://claude.ai/artifact/1NFSiEwqBjKMW5U82GZjAT — Plan doc with all decisions: https://claude.ai/artifact/9gYhgCDLuvCBWUrNMJaAWN. Details per screen: `docs/DESIGN.md`.

Tokens live in `theme/index.ts`: night `#0B0A16`, surface `#16142B`, raised `#221F40`, line `#343061`, ink `#F5F3FF`, muted `#9C97C9`, card `#F7F6FF`, ice `#22E4FF` (low end), electric `#4D5BFF`, violet `#A34BFF`, pink `#FF2E97` (high end), red `#FF3B5C` (lock in). Scale gradient ice → electric → violet → pink. Screens never hard-code hex values.

Landscape only, designed at 844×390 pt; side gutter 44 pt for the notch; touch targets ≥ 44 pt.

## Commands

| Command | Does |
| --- | --- |
| `npx expo start --tunnel` | Dev server for Expo Go |
| `npm test` | Engine + deck tests |
| `npm run typecheck` | TypeScript over the project |
| `npx expo export --platform android` | Bundles locally; quick way to surface bundling errors |
| `git tag vX.Y.Z && git push origin vX.Y.Z` | Builds and publishes an APK release |

## Status

- [x] Step 0 — setup
- [x] Step 1 — card mode (running on the phone; owner reviewing look and feel)
- [ ] Step 2 — phone-only mode (spec above; add gesture handler + reanimated)
- [ ] Step 3 — polish: card flip/slide animations, sounds, app icon, resume a saved game, "reset seen prompts"
- [ ] Prompt review: owner is marking Keep / Tweak / Drop in the plan doc; update `content/deck.en.json` from that

Prompts are original writing. Don't copy or lightly reword cards from the commercial game the idea came from, and don't use its name or art.
