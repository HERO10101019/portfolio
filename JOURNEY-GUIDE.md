# Journey guide

Everything runs on ONE clock: `journey.t` (lib/journey.ts). 1 unit = 1.35 screens of scrolling.
Camera (WebGL) and every text block (DOM) read the same value, so they can't drift apart.

| Where            | What to edit                                                          |
|------------------|-----------------------------------------------------------------------|
| Text content     | `lib/content.ts` (skills, focus cards ("projects"), contacts)          |
| When text shows  | `BEATS` in `lib/journey.ts` ([from, to] in journey units)             |
| Where planets sit| `WORLD` (fixed positions) + `POSES` (camera compositions) in `components/space/world.ts` |
| Planet look      | `components/space/planet.tsx`, `black-hole.tsx`                       |

A pose is `{ nx, ny, rho }`: planet centre on screen (-1..1, ny<0 = below centre) and its radius
in half-screen-heights. Two equal poses in a row = a HOLD (the planet sits still while text plays).
Run `pnpm install` once (new font packages were added).
