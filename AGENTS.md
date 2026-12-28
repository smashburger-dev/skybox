# Skybox

Procedural pixel-art skies for Claude Code. Edit scene sources in `art/src/` and rebuild generated shaders in `hooks/scenes/` with `cd art && bun build.mjs <id>`.

## Performance standard

Every scene targets `< 1 ms` steady-state GPU frame time at 1728x1050 DPR 2 on Metal (hard ceiling `4 ms`) and fast session-switch load.

- Render on the half-scale grid (`scale: 0.5`, `CELL = 2`).
- Bake static geometry, masks, and lookup maps into `once: true` buffers.
- Gate slow-moving background passes (`STAGE`, `FAR`) with `isDue(p.cell, p.point)` and early-out pixels outside their drawn region (such as below the horizon).
- Minimize WebGL program count: merge consecutive `shapes()` passes that share `into: PIX`, `draw`, and `blend` using instance-ID dispatch, preserving exact draw order.
- Respect top-down compiler accumulation: keep `art/src/kit/head.ts` lean; keep `/*TEXT*/`, `GLYPH`, `/*PALETTE*/`, `PAIRS`, and `PAINT` in `art/src/kit/ink.ts` at the end; place scene-specific helpers directly above the first pass that uses them so earlier passes compile zero dead GLSL.
- Size each `shapes()` pass `cover` for worst-case simultaneous active instances (including rapid triple-clicks at `press(0..2)`), since exceeding `cover` culls the whole pass for that frame at zero runtime savings.
- Keep plugin startup light: run independent `session.start` reads together in `Promise.all`. Import `hooks/stills/<id>.ts` with import declarations only: Claude Code refuses a hooks module that contains `import(...)`, and then nothing loads.

## Visual and interactive standard

Every scene holds strict craft and responsiveness invariants while staying completely open in setting, mood, and metaphor.

- Draw strictly procedurally on the 2-point `CELL` grid with no runtime image or video files.
- Quantize through `PAINT` using a curated `art/src/<id>.pal` of at most 64 colors and 4x4 Bayer dithering.
- Keep chat text legible via `calm()` behind the conversation column while letting edges and sky breathe.
- **Native margin gauges**: express context usage (left) and the 5-hour or weekly limit (right) as physical elements belonging to the scene's own world (via `dial()` or custom shapes with `INK = 0.18`). Adapt cleanly across narrow and ultrawide windows through `room()`, `column()`, and `gauge()`.
- **Distributed canvas interaction**: respond to pointer presence (`pointers`, `nearAt`, `stirAt`, `guest()`) and up to three concurrent presses (`press()`) with localized reactions across the canvas that fit where the user clicked or hovered.
- **Session states by the scene's own logic**: reflect working and waiting (`busy()`, `asking()`), compaction (`packing()`, `knot`, `doneAt`), limit exhaustion (`hushAt`, `turns().x`), and refill (`crestAt`, `rushOf`, `turns().y`). Use whatever unmistakable shift belongs to the world you build: stillness, darkness, frost, tide, weather turn, power cut, bloom, silence, or another transformation. Choose the metaphor that serves the scene rather than defaulting to nightfall.

## Adding or editing a scene

1. Author `art/src/<id>.ts` and `art/src/<id>.pal`, then build with `cd art && bun build.mjs <id>`. Keep `hooks/scenes/<id>.ts` strictly generated.
2. For a new scene, register it in `hooks/stills/<id>.ts`, `hooks/dials.ts`, `hooks/looks.ts`, `hooks/words.ts`, and `hooks/register.tsx` (the import, `STILLS`, `SCENES`, `NAMES`, `<Shader module="./scenes/<id>.ts" />`).
3. Verify before finishing:
   - `claude plugin validate .` and `claude plugin test .` pass with a current Claude Code. They also catch a name declared twice in a shader.
   - Affected `hooks/scenes/*.ts` rebuilt from `art/src/*`.
   - Zero `OVER` entries in `cover` checks across narrow, standard, and ultrawide windows, including compaction, exhaustion, refill, hover, and rapid multi-presses.
   - Frame time `< 1 ms` steady-state (hard ceiling `4 ms`).
   - `0.00%` unintended pixel diff on untouched scenes after any change in `art/src/kit/*`.
