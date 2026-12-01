# Brief: Quiet Room

Started: 2026-11-28 00:00 UTC
What: A calm 5 m by 4 m by 3 m room with one soft window, warm wood, muted fabric, a small table, a chair, a pendant lamp, and no clutter.
Engine: three.js
Build model: current agent, never swapped during the run
Deliverable: live scene, `quiet-room/`, no final render without user approval
References: studio/refs/ no user references; no CC0 photo textures; all procedural in code

## Bar per shot

composition 90 | light 90 | color 90 | materials 90 | detail near 88 | detail far 85 | motion 8/10
Calibration offset: none yet

## Budget set before launch

Usage cap: stop at 80% of usage window
Parallel subagents: at most 3
Local render cap: 3000 ms per terminal command; no long renders in this quiet-room build
Heavy renders: none
Time: floor none | cap none

## Look

World and place: small home quiet room, window wall z=0, no outside model
Time of day: soft daylight, no harsh noon
Key light: window sun, warm neutral 0xfff2d9, from outside z<0 through window; small pendant lamp 0xffd7a8
Palette hue family: warm wood, low-chroma plaster, muted fabric, ceramic
Camera language: 45 mm equivalent perspective, eye-level, no required move; optional orbit in live scene
Seam kinds: none, single live scene
Colour roles: ground 0x8b5a3c | hero 0x7b8b86 | accent 0xf2eee7 | shares ground 70 / hero 15 / accent 5
Music track: none | sound palette: none
Earlier films read at intake: no ~/.3dstudio/history.json or studio/history read; no earlier films in this project
Repeated choices and why: quiet room asks for calm, no repetition
Deal seed: none; user did not ask for invented look; quiet defaults chosen

## Rules

Assets: all in code; no model files; no HDRIs; no downloaded textures; procedural textures generated at runtime
Sound: none
Progress shown to user: finished scene; no paid render
May publish or send: nothing

## Notes, user words

- "lets make a quite room in threejs"
- "use skills in this directory"
- "stop running terminal at 3000"

The typo "quite" is read as "quiet". "stop running terminal at 3000" is treated as a 3000 ms cap on terminal commands.
