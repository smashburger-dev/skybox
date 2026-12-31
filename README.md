<p align="center"><img src="docs/banner.png" alt="Skybox: North Pole, New York, Tokyo, Malibu, Mount Fuji, the Tetons, Shanghai, Rio de Janeiro and Paris in pixel art" width="100%"></p>

<h3 align="center">Nine living pixel-art skies behind Claude Code.<br>Your context window and your 5-hour limit are part of the scenery.</h3>

<p align="center"><a href="#install">Install</a> · <a href="#the-nine-skies">The nine skies</a> · <a href="#what-the-sky-tells-you">What it tells you</a> · <a href="#commands">Commands</a> · <a href="#deutsch">Deutsch</a></p>

https://github.com/user-attachments/assets/a5db62fa-7d9e-4484-a956-e9af54d29b4e

![Skybox behind a conversation: aurora over a frozen lake, a lit cabin, and two auroras as gauges](docs/nordpol.png)

<sub>The pictures show the real scenes behind a stand-in for the app. Its conversations are invented.</sub>

## Install

In a terminal session of Claude Code:

```
/plugin install skybox --marketplace smashburger-dev/skybox
```

Answer `y` to add the marketplace, then choose a scope.

In the desktop app, click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `smashburger-dev/skybox`, then **Add plugin**.

Skybox needs a recent Claude Code. It is tested with 2.1.355; 2.1.325 is too old. The scenes move in the desktop app and need a fast graphics chip, such as Apple silicon. A weak one shows a still. The mobile app gets a still with the same two gauges.

## The nine skies

### North Pole · `/skybox nordpol`

<img src="docs/ink-nordpol.png" width="100%" alt="">

Two auroras hang over the mountains, green for context and violet for the 5-hour window. Santa's sleigh crosses the sky with a faint trail, the North Star twinkles, and a cabin keeps its lights on by the frozen lake.

<img src="docs/dial-nordpol.png" width="100%" alt="The North Pole gauges: two auroras">

### New York · `/skybox newyork`

<img src="docs/ink-newyork.png" width="100%" alt="">

Planes draw the gauges as contrails. Below them, One World Trade Center blinks its red beacon and a train crosses the lit Brooklyn Bridge.

![New York behind a conversation](docs/newyork.png)
<img src="docs/dial-newyork.png" width="100%" alt="The New York gauges: crossing contrails">

### Tokyo · `/skybox tokyo`

<img src="docs/ink-tokyo.png" width="100%" alt="">

Two neon speedometers over an expressway in long exposure. Head and tail lights smear into trails between the shop signs.

![Tokyo behind a conversation](docs/tokyo.png)
<img src="docs/dial-tokyo.png" width="100%" alt="The Tokyo gauges: two speedometers">

### Malibu · `/skybox malibu`

<img src="docs/ink-malibu.png" width="100%" alt="">

Evening clouds catch the last light as the gauges fill. Dolphins jump now and then, waves run up the beach, and the flag on the lifeguard tower moves in the wind.

![Malibu behind a conversation](docs/malibu.png)
<img src="docs/dial-malibu.png" width="100%" alt="The Malibu gauges: lit evening clouds">

### Mount Fuji · `/skybox fuji`

<img src="docs/ink-fuji.png" width="100%" alt="">

Cherry petals ride gusts of wind, and each step of usage adds another gust: pink for context, violet for the 5-hour window. The mountain stands mirrored in the lake while a train passes.

![Mount Fuji behind a conversation](docs/fuji.png)
<img src="docs/dial-fuji.png" width="100%" alt="The Fuji gauges: gusts of petals">

### Tetons · `/skybox teton`

<img src="docs/ink-teton.png" width="100%" alt="">

Orange cranes and bluebirds fill two formations. Bison graze in the grass, and a dark flock wanders past the peaks.

![The Tetons behind a German conversation](docs/teton.png)
<img src="docs/dial-teton.png" width="100%" alt="The Teton gauges: two flocks of birds">

### Shanghai · `/skybox shanghai`

<img src="docs/ink-shanghai.png" width="100%" alt="">

The towers of Pudong at night, seen across the river. Two dragons of light hang over them, jade for context and magenta for the 5-hour window, and fill from the tail to the head. Click for a drone show that forms another figure each time, or point at one of the big towers and its front starts to play.

![Shanghai behind a conversation](docs/shanghai.png)
<img src="docs/dial-shanghai.png" width="100%" alt="The Shanghai gauges: two dragons of light">

### Rio de Janeiro · `/skybox rio`

<img src="docs/ink-rio.png" width="100%" alt="">

The sun sets behind Christ on Corcovado, and the cable car goes up to Sugarloaf. Friends on the beach keep a ball in the air. Each tenth of usage sends up another paper kite, green for context and orange for the 5-hour window. Click, and it is the last night of the year for a while, with fireworks over the bay.

![Rio de Janeiro behind a conversation](docs/rio.png)
<img src="docs/dial-rio.png" width="100%" alt="The Rio gauges: paper kites on strings">

### Paris · `/skybox paris`

<img src="docs/ink-paris.png" width="100%" alt="">

The Seine at dusk, with the Eiffel Tower on the left and the glass roof of the Grand Palais on the right. Five hot-air balloons on each side light up one after another, pink for context and gold for the 5-hour window. A cat sits on the wall and a lit boat passes now and then. Click, and the tower glitters.

![Paris behind a conversation](docs/paris.png)
<img src="docs/dial-paris.png" width="100%" alt="The Paris gauges: hot-air balloons">

## When something big happens

From left to right: the limit is used up, the limit is filled again, the conversation is being compacted.

<img src="docs/moments.png" width="100%" alt="All nine scenes in three states: dark with a used-up limit, waking up after the reset, and with an infinity sign during compaction">

| Scene | Limit used up | Filled again | Compacting |
| --- | --- | --- | --- |
| North Pole | The aurora goes out, the Milky Way appears, one window stays lit | The aurora unrolls from the North Star, the tree lights climb, the sleigh races | Snow flies an infinity sign |
| New York | A blackout. Only the red beacon and the train keep going | Light spreads from One World Trade Center, then fireworks | A plane writes the sign with smoke |
| Tokyo | Tower, signs and windows go dark, traffic stops | Light climbs the tower, signs flicker back on | A drone show |
| Malibu | The sun is down and the surf glows | The sun returns and dolphins jump | The tide draws back, plankton lights the sign on the water |
| Mount Fuji | Full moon, and lanterns drift on the lake | The sun stands on the summit, petals storm | Petals fly the sign |
| Tetons | The Milky Way, sleeping bison, fireflies | First light runs down the peaks and the birds take off | The flock flies the sign |
| Shanghai | The towers go dark, their red beacons and the boats stay lit | Light climbs the Pearl Tower, then the screens come on | A dragon chases its tail along the sign |
| Rio de Janeiro | A moonlit bay, the lights of the city, white kites | The sunset returns | Kites with long ribbons fly the sign |
| Paris | Tower, bridge and glass roof go dark under a crescent moon | The lamps come on again and the tower's beam turns | Small balloons carry a string of lamps in the shape of the sign |

<img src="docs/refill.gif" width="580" alt="New York wakes up after a blackout: light spreads through the city, then fireworks">

You don't have to wait for a limit to see this: `/skybox demo` plays all three.

## What the sky tells you

| In the sky | What it means |
| --- | --- |
| Left gauge | Context used, and how many tokens are left |
| Right gauge | The 5-hour limit, the time of its reset, and the week. Without a 5-hour limit: the week, a spending limit, or the session's cost |
| Right gauge in white | The limit is used up. The clock time is when it fills again |
| Warm colors | A gauge is getting full |
| Gold, breathing | Claude waits for you: a permission or a question |
| An infinity sign | The conversation is being compacted |

<img src="docs/compacting.gif" width="600" alt="While the conversation is compacted, a light runs along an infinity sign where the percentage stood">

- **It counts to your own limit.** If you set auto-compact to 400k, the gauge is full at 400k, not at the size of the model's window.
- **It follows your plan.** The right gauge shows the 5-hour limit if Claude Code reports one. Without one, as on Ultra, it shows the weekly limit. Behind a company gateway with a spending limit it shows how much of that is used. If there is no limit at all, as on Enterprise plans billed by usage or with an API key, it shows what the session has cost so far, once the first answer is in. Costs are Claude Code's estimate, not the bill.
- **It uses your clock.** A reset reads 14:30 or 2:30 PM, as your system writes it. If it is more than a day away, you see the date.
- **It fits the window.** The gauges move aside for the pinned sidebar and shrink in a narrow window.
- **It keeps text readable.** The scene grows darker behind the conversation and stays bright around it.
- **It speaks your language.** English, German, French, Spanish, Italian, Portuguese and Dutch. Claude Code's own language setting counts first, then the system's.
- **It reacts to the pointer.** Stars come out, windows light up, plankton glows, petals dance and birds give way. A click sets off a shooting star, fireworks, a drone show, rings of light or a small flock.
- **Click a gauge** to read its exact numbers.

## Commands

| Command | What it does |
| --- | --- |
| `/skybox` | Next scene |
| `/skybox tokyo` | That scene: `nordpol`, `newyork`, `tokyo`, `malibu`, `fuji`, `teton`, `shanghai`, `rio`, `paris` |
| `/skybox demo` | Plays compaction, a used-up limit and its reset. `demo compact`, `demo limit` or `demo reset` plays one |
| `/skybox still` | A still picture, with gauges that keep counting |
| `/skybox off` | Your usual look |
| `/skybox on` | Back to the last scene |

Every session has a sky of its own and keeps it when you reopen it. A session in which you have not run `/skybox` keeps the app's usual look.

## How it is made

Each scene is one shader. It draws a small picture, reduces it to a palette of at most 64 colors, and dithers it on a grid of two-pixel cells. The strips above are those palettes. There are no image files and no video at runtime.

Terrain, buildings and color tables are drawn once and kept, so a frame only computes what moves. Sky and mountains change slowly, so each frame redraws a quarter of their tiles. While a scene starts, a still of the same view stands in for it.

Skybox makes no network requests. To find your language it reads Claude Code's settings and the shell's language variables. Only if those name none does it ask the system. For the hour format it reads the system's region and clock setting. Both are read-only commands: `defaults read` on macOS, `reg query` on Windows.

The sources are in [`art`](art). To rebuild a scene after a change:

```bash
cd art && bun build.mjs tokyo
```

## Deutsch

Skybox legt neun bewegte Pixel-Art-Himmel hinter Claude Code. Links oben steht, wie voll dein Kontext ist, rechts oben dein 5-Stunden-Limit. `/skybox` wechselt zur nächsten Szene (`/szene` geht auch), `/skybox standbild` hält das Bild an, `/skybox aus` schaltet es ab. Ist das Limit voll, wird es in der Szene Nacht, und rechts steht die Uhrzeit des Resets. Danach wacht sie wieder auf. `/skybox demo` zeigt das sofort. Jede Session behält ihre eigene Szene. Ohne `/skybox` bleibt sie beim normalen Aussehen. Die Beschriftung folgt der Sprache von Claude Code oder deines Systems.

## License

[MIT](LICENSE), except `hooks/make-colors.js` and `hooks/make-colors.d.ts`. Those two come unchanged from the mod-writing kit that ships with Claude Code, which has mods carry a copy.
