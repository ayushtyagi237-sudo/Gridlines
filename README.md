# GRIDLINE R

Open index.html in a WebGL 2 browser. The game works offline with all six car models built in. You can also deploy this single file to a static web host. No account is needed.

## Quick start

Select a car, then choose Race setup. Pick a circuit, AI difficulty, number of rivals, race length and graphics quality. Race starts the selected event. Garage returns to car selection and keeps the settings. Start race in the garage skips setup. Your browser stores settings and best times locally when available. Records are grouped by circuit, race length, opponent count and difficulty.

| Circuit | Conditions | Driving tip |
| --- | --- | --- |
| Meridian GP | Clear mountain daylight | Brake for the tight middle sector. |
| Ember Ridge | Desert sunset | Save boost for the long straights. |
| Nova Bay | Night streets | Look through the switchbacks for an open passing lane. |
| Storm Pines | Rain and mist | Brake earlier. Grip is reduced and steering responds more slowly. |

## Controls

- W or Up accelerates. S or Down brakes. A/D or Left/Right steer. Driver assist follows the course heading. Steer into turns to control outward drift. This is an arcade game with simplified collisions.
- Hold Space while accelerating to boost. Release Space to recharge. Braking recovers energy faster. Follow closely behind a rival to slipstream, then pull alongside to pass.
- C cycles chase, close and onboard T-cam. P or Escape pauses. R restarts. Use the sound button to turn on synthesized engine sound. Drag the garage car to rotate it.
- Touch devices have steering, brake, gas and boost buttons. Landscape gives the best view.

## Competition and quality

Race 3 or 5 computer-controlled rivals or set a solo time. Rookie, Sport, Pro and Elite change AI top speed, acceleration and cornering. Race lengths are 1, 3 or 5 laps. The live leaderboard shows distances in metres on larger displays.

Light limits resolution and keeps contact shadows. High adds moving directional shadows and planar road reflections at Nova Bay and Storm Pines. Ultra raises resolution and uses a larger shadow map and reflection buffer. If frame rate drops, use Light. Mobile devices default to Light. The 3D scenery and sky are generated locally.
## Assets and development

The cars directory contains six editable Blender 5.3 scenes with studio lighting and six simplified GLB files used in the game. All variations share the original Apex chassis. The GLBs use metres with Y up and the nose facing negative X. The top-level nodes are Chassis, Front left, Front right, Rear left and Rear right. The wheels spin around local Z. Each .blend file is independent of its GLB, so after editing a car, export an updated GLB with matching parts, pivots and filename before rebuilding.

The UI and styling live in src/screen.html and the simulation and renderer live in src/game.js. From this folder, run `npm install` and `npm run build` with Node.js 24 to regenerate index.html. Building requires Three.js and esbuild. Playing requires only the HTML file. See THREE-LICENSE.txt for the renderer license.
