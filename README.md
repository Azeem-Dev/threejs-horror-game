# Blackwood House

A first-person browser horror game built with Three.js. Find the exit key, stay out of the creature's sight, and reach the east door.

## Run locally

```sh
npm ci
npm run dev
```

Open the URL printed by Vite and select **Enter the house**. Use `npm run build` to create a production build in `dist/` and `npm run preview` to serve it locally.

## Controls

| Action | Input |
| --- | --- |
| Move and look | WASD, mouse |
| Sprint or crouch | Shift, Ctrl or C |
| Interact or hide | E |
| Toggle the flashlight | F |
| Adjust brightness | [ and ] |
| Adjust mouse sensitivity | − and + |
| Pause, restart, or mute | P, R, M |
| Release mouse | Esc |

The mansion uses procedural geometry, textures, lighting, and audio. The renderer adjusts resolution when frame times stay high. Visible mirrors render live reflections and the flashlight casts moving shadows.
