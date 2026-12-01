# Quality settings in force: Quiet Room

Values may go up. Nothing is lowered to save time.

| Setting | Value | Set in round | Note |
|---|---|---|---|
| render engine | three.js WebGLRenderer | r01 | |
| samples final | not applicable; live scene | r01 | no final render claimed |
| resolution final | browser canvas, devicePixelRatio max 2 | r01 | |
| ray tracing / GI | real-time lights + small hemisphere bounce; no bake in this live quiet room | r01 | `BAKE_CFG` kept for future 03 bake harness |
| shadows | PCFSoftShadowMap, window 2048, lamp 1024, bias -0.0005, normalBias 0.02 | r01 | |
| volumes | none | r01 | no milky veil, no decorative particles |
| depth of field | none in live scene | r01 | quiet room, no fake CG DOF |
| view transform and look | ACESFilmicToneMapping, SRGBColorSpace, exposure 1.02 | r01 | |
| bloom / compositor | none | r01 | no lens flare, no glowing orbs |
| textures and backdrop | procedural canvas 256/512, no external assets | r01 | |
| particles | 0 | r01 | no decorative particles |
| terminal cap | 3000 ms per command | user | no long terminal runs |

Changes: none yet.
