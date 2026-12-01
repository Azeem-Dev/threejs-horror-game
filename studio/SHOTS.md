# Shots

One live shot. Fixed camera preset in `src/layout.js`.

| Shot | Ref | Shows | Camera lens, height, move | Take from ref | Must move | Seam to next | Watch for |
|---|---|---|---|---|---|---|---|
| S01 | no user ref | Quiet room, window wall, table, chair, rug, pendant lamp | 45 mm equivalent, eye height 1.62 m, no required move; optional live orbit; pos 2.75,1.62,3.45 target -0.25,1.02,1.65 | nothing; procedural quiet room | nothing required; user can orbit | none | no flat pale areas, no blown window, no crushed blacks, no plastic, no clutter, no harsh hard shadows, no milky veil |

Camera presets in code:

- `S01`: pos [2.75,1.62,3.45], target [-0.25,1.02,1.65], fov 45
- `closeWindow`: pos [-0.85,1.25,1.35], target [-0.85,1.12,0.0], fov 42
- `fromWindow`: pos [-0.85,1.25,0.85], target [0.25,1.05,2.35], fov 50

No reference images are present. No generated target references were made because no image tool is used by this scene and no final render is claimed.
