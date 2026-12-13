# Stillwater

[Walk through Stillwater](https://stillwater-5za.pages.dev/) in a desktop browser with WebGPU enabled.

Stillwater is a desktop street walk built with Three.js WebGPU, TSL, Vite and strict TypeScript. A seed generates a fictional commercial district, its surface maps, shop names, street details, rain and synthesized sound. The player starts on the eastern sidewalk in the morning.

## Run

Use a recent Node.js installation (tested with Node 25.8.0) and Chrome with WebGPU and hardware acceleration. Run these commands in the project directory.

```sh
npm ci
npm run dev
```

Open the localhost URL Vite prints. Remote hosts require HTTPS for WebGPU. The app reports a missing adapter instead of dropping to WebGL. All runtime assets are bundled or built in memory. After the initial load, walking, changing weather, generating more cities and saving photos work disconnected. A cold reload requires the server. There is no service worker or persistent storage.

## Deploy

The live site uses Cloudflare Pages direct upload with project name `stillwater` and production branch `main`. Pushing to GitHub and deploying are separate steps. From a clean checkout on main, run `npm ci`, then use the following commands with Wrangler authenticated to the account that owns the Pages project.

```sh
npm run check
npm test
npm run build
npx wrangler@4.173.1 pages deploy dist --project-name stillwater --branch main
```

Only `dist/` is published. Reference images, browser captures and local previews stay out of the repository and the site.

## Walk and photograph

- Click **Start walking** or the scene for mouse look and sound. Use WASD to move, Shift to sprint and Space to jump. Hold C to crouch. Arrow keys also rotate the camera. Escape releases the pointer and opens the controls. Tab opens or closes the panel. F toggles the flashlight, G toggles bounce fill and Shift + F toggles fullscreen.
- In **City & weather**, change the seed and choose **New city** to reproduce a layout. Leaving the current value unchanged picks a fresh seed using browser entropy. The generated value appears in the seed field. Default seed is 14.
- **Camera & light** controls exposure from −2 to +2 EV relative to auto exposure, lens distortion and edge shading, body movement (zero disables it), vertical field of view, render quality and sharpening. The panel shows live FPS and drawing-buffer size. **Save still** downloads the current scene without the interface. **Start over** returns to the original viewpoint in the same district. Time and weather are on the city tab. Time changes on slider release.
- **Depth of field** is on by default. **Focus distance** starts at Auto. Aim at the subject with the center of the view, or drag right to set a fixed distance between 0.4 and 60 metres. Use fixed focus to keep a subject sharp while framing it off-center. Move the slider fully left for autofocus.
- **Motion blur** starts off. Its independent strength control starts at 50%, equivalent to a 1/120 second exposure, capped at one frame. Panning or sprinting shows the effect most clearly. Switching either effect off hides its slider and preserves its value for the session. Still and photo exports include enabled lens effects.
- **Camera & light > Head turn delay** smooths horizontal and vertical mouse movement during walking and photo mode. Choose 0 for direct control or up to 180 ms for a slower follow. At the default 60 ms the view starts turning on the next rendered frame and covers about 95% of a sudden turn in 180 ms. This uses elapsed time, so slow frames can make the effect less visible. Mouse sensitivity and arrow-key turning are unchanged. Releasing the pointer or switching windows cancels any unfinished turn.
- **Wet lens** is on by default in Camera & light. Select Rain in City & weather and look upward outdoors. New drops start about 10 degrees above level and arrive faster as you point higher. Larger drops slide and merge as you lower the view. The lens clears within about 4.3 seconds of simulation time at eye level or under a shop awning. Disabling Wet lens, changing to dry weather or starting over wipes the lens. The effect is included in photo mode and works independently of motion blur and depth of field.
- Bounced light uses a warm hemisphere fill as an approximation. Light shafts use the sun shadow map and ray marching. Reflections controls the glass environment map and wet road reflections. Turning it off preserves the dark wet surfaces and impact rings. The sky continues to illuminate PBR surfaces. There is no path tracer. WebGPU uses a half-float scene buffer and ACES SDR by default. The extended HDR option is available only when the browser reports high display dynamic range.
- Use the camera button or P to enter photo mode. Move and aim as usual. Click or press Enter to save a PNG. P or Escape exits. PNG resolution matches the current drawing buffer.

## Design choices

- Six 32 × 40 m blocks sit in two columns along a 10 m avenue. Each contains six walk-exterior buildings with a 3.2 m service lane. Apartment floors are 3 m high, shop door transoms sit about 2.1 m above the sidewalk and the eye is 1.7 m above the ground. Distant buildings close the skyline outside the playable rectangle. The edges use invisible stops.
- The three facade styles rotate along each block, starting from a seeded choice. Arched hoods, stepped parapets, chimney pots, metal fire escapes, balcony planters, panelled shopfronts and window displays use the existing building footprints. The exterior stairs are decorative. They have no interaction or access to upper floors.
- Canvas draws the signs, including a symbol for each of ten trades, double-sided hanging panels, door hours and street names. Each block shares one 2048 by 1280 sign texture and one batch of geometry. The names, numbers and dates are fictional. Store displays and signs remain static as the hour changes.
- The pure TypeScript generator in src/gen produces shape descriptions, collision boxes and packed surface data. Independent seeded streams feed the same geometry, textures and audio for a given seed. Browser system fonts rasterize the signs. GPU pixels and glyph metrics can vary between computers.
- src/render converts parts into instanced batches by block, geometry, material and distance detail. Smaller items and extra leaves drop out at 33, 53 or 84 metres. Three.js frustum-culls batches. Quality scales the drawing buffer by 0.68, 1 or 1.22 after capping device pixel ratio at 1.5. Native quality uses the actual device pixel ratio without the cap. Quality also adjusts ambient occlusion resolution.
- src/materials combines procedural reflectance, roughness, cavity and tangent normal signals with world-space variation. A Preetham sky and procedural clouds feed a cube map and filtered environment lighting. One street probe supplies approximate window reflections. Wet pavement uses a separate reduced-resolution planar reflection with animated ripples.
- The sun shadow follows in whole light-space texel increments with a 2048² PCF map. Four nearby lamps supply night illumination. GTAO, temporal reprojection, bloom, ACES mapping and a smoothed center-pixel exposure reading finish the image. The sky is recaptured on time and weather changes. These changes can briefly stall.
- src/render/optics.ts samples the resolved HDR color, occlusion, depth and velocity together. Autofocus discards the closest and farthest of five center readings and averages the remaining inverse distances. The blur kernel runs only on pixels with visible defocus or movement. At 1080p, the focus radius is capped at six pixels and motion trails at sixteen. Autofocus can change abruptly near silhouettes, and screen-space effects can show halos on thin foliage and glass.
- src/player uses horizontal box collisions with a 31 cm margin and motion substeps up to 12 cm. Jumping does not bypass obstacles. Curb height is smoothed. src/audio synthesizes city ambience, rain, exertion and surface-dependent footfalls with Web Audio. No external models, audio, images or network services are used.

## Verify

```sh
npm run check
npm test
npm run build
npm run preview
```

With the preview running on port 4173, run `npm run verify` from another terminal with Chrome installed. The Playwright script exercises the missing-WebGPU message, offline mode, pointer lock, movement, settings, regeneration and photo export. It writes PNGs to output/playwright and prints frame statistics for a 10-second sprint with both lens effects on and a 5-second stationary rain sample with autofocus on and motion blur off. It counts WebGPU canvas texture acquisitions with a queue drain at the end. These are render throughput measurements in headless Chrome, not physical monitor refresh rates. FPS is reported separately from browser assertions.

## Screenshot review

1. Daylight and sidewalk views showed overexposure, repetitive shelves and weak ground contact. Reduced sky intensity, varied shop products and added ambient occlusion.
2. Cross-street views revealed flat windows, overlapping stripes and unlit night walls. Added trim returns, illuminated rooms and nearby street lights.
3. Tree close-ups showed open seams where branches turned. The main limbs now use continuous tapered sweeps, with closed ends and smaller twigs embedded into their parent branches. Replaced the separate bench handle sections with a curved rail and mounting collars. Lowered a support that intersected the seat.
4. The soil initially looked bare, some leaves intersected the metal border and the grass looked wiry. Increased tuft density, varied blade width, moved the litter clear of the edging and added leaf veins.
5. Rain views showed dark rectangular breaks at road repairs and sparse, sharp streaks. Raised the water surface above the repairs, varied rain speed and length, and softened the streaks. Added a slight crown down the avenue to encourage runoff toward the curbs.

6. Camera tests at the same bench revealed a second outline with blur enabled. Passing the lens coordinates and mip level together fixed sampling on the distorted image. The blur also filters contact shading to avoid sharp shadow flecks on defocused surfaces.

7. Looking up in the rain revealed dark holes between low clouds and flat drops against the sky. Added a diffuse overcast layer, adjusted highlights and varied the shape of sliding beads. Checked overhead and street views, the dry lens under a shop awning and the exported rain photo.
8. With the camera and rain animation held fixed, the crosswalk flashed when the reflection camera picked up road paint from below. Aligned the mirror clip plane with the water surface 13 mm above the road. Filtered distant reflections and smoothed the wear mask on road paint. At the curb, an average of 14,012 pixels per frame pair changed by more than 24 green levels before the fix and 237 afterward. This compares 15 consecutive frame pairs in an 880 by 320 crop at 1280 by 720, with temporal antialiasing active. Some shimmer remains, especially on distant edges.

9. Compared the same views of seed 14 with depth of field disabled. Replaced uniform lintels, thin fascias and bare soil. The first pass showed a rule touching the lettering, repeated products and plain end walls. Changed the type layouts, added shop-specific displays and modelled the fire escapes. The night pass revealed evenly bright window panels. Added pendant lamps, light falloff, balcony baskets and vent grilles.

10. Compared the existing fixtures and alley in seed 14 at walking height. The original drain read as a painted rectangle, the litter bin had a solid top and the utility poles had no service equipment. Replaced them with separate castings, an open liner, raised grating and a curb opening. Further passes closed a gap in the sign blades, broke up repetitive paving, varied the notices and added wall mounts.

## Street and sound

- The district is car-free, including the collision layout. Seed 14 starts beside a curved bench and an autumn elm. Follow the east sidewalk or walk across the open avenue. No imported models or textures are loaded.
- The street fixtures use shared turned profiles, curved arms and instanced fasteners. The lamp has an opal lens with its own brightness control in the shader. Four point lights follow the nearest lamp positions, with lower power for alley doors. The power lines, transformers, grilles and hydrants are visual models.
- The lane behind each row of storefronts has numbered loading doors, utility cabinets, fan guards, paired downpipes, posters, suspended wiring, carts, pallets, sacks and dumpsters. The main props have collision boxes. The alley centre stays clear for the player.
- Roof troughs feed visible downpipes and small pavement grates. Each avenue frontage has two curb inlets with open slots and iron grilles. In rain, localized ripples move toward the grates and the reflective water film fades over the openings. The footstep model excludes the grates from splashes. This is a visual approximation without a fluid simulation or underground network.
- Full-detail elms have 7,560 folded leaves apiece. Each bed uses a jittered 30 by 25 grid of short and tall grass clumps, excluding the trunk. Seed 14 has 11,312 clumps across 18 beds, up from 4,168. Each clump has 11 blades. Distant beds retain the same blade positions and heights with four triangles per blade instead of twelve. They switch down beyond 13 m and back to full detail within 11 m. Falling leaves drift from canopy positions and settle clear of props and tree beds. The wind accelerates in rain.
- Rain uses a moving volume of 12,500 streaks with world-space drift. A seeded drainage texture controls road reflections, waves and foot splashes. Near the camera, two sets of expanding rings distort the reflections. Puddles appear when rain is selected and disappear in dry weather.
- src/gen/lensRain.ts simulates up to 160 seeded water beads on the camera at a fixed 60 Hz. The WebGPU pass derives surface normals from a small height map to bend light and soften the scene under each drop. It skips the wet sampling when the lens is dry. Only generated shop awnings shelter the lens. Trees, balconies and overhead wires do not block lens rain.
- Click **Start walking** to activate the audio. The Sound switch mutes everything. Steps alternate in stereo and combine heel contact, toe impact, scuff and grit. Crouching softens steps. Sprinting lengthens the stride and deepens breathing, which gradually returns to rest. Breath gain is set to 40% of its original level (about 8 dB quieter). Concrete, asphalt and pooled water have distinct sounds. A jump plays one landing impact.
- **Camera & light > Music volume** starts at 40%. Set it to zero to hear just the city. The setting carries over when generating a new city in the same session. The original piece *Under the Awning* loops every two minutes. Web Audio synthesizes a soft piano and sustained strings at 64 BPM with a stereo reverb tail that continues across the repeat. The city seed varies note timing, dynamics and room response. Starting a new city restarts the music on the next walk.

## Remaining visual limits

The secondary twigs intersect the primary limbs without a smooth bark transition. Grass and leaves still show their polygon edges up close. Falling leaves and rain do not collide with every overhang. Raindrops and surface rings use independent timing. Road water has a single reflection plane, and puddles do not accumulate or drain over time. Shop layouts repeat, window reflections lack parallax and detail changes remain visible at distance.

## Local verification

TypeScript, all 30 Vitest tests and the production build passed. Vite warned about the bundled renderer size. Tests cover 3,600 building footprints over 100 seeds, obstacle and boundary collisions, closed armrest and branch meshes, seeded water distribution, strides, landings, breathing, focus distance, shutter timing, lens exposure, drop motion, reproducibility, drying, road clearance, seeded musical sequencing, mouse smoothing at different frame rates, direct control, input cancellation, paired sign faces, facade variety, grass coverage, alley clearance across 100 seeds, walking all six lanes in seed 14, fixture meshes and grate placement. The 18-second mix with music, footsteps, sprinting and rain peaked at 0.315 on a full scale of 1. A 126-second stereo render at full music volume crossed the loop point without a silent second or clipping. Listening quality and physical HDR output were not verified.

The production browser checks passed in headless Chrome 158, including offline use, lens toggles and sliders, city regeneration, PNG export, pointer lock and settings. No console or page errors were reported.

With the rebuilt street fixtures, drainage details and alley models, the latest run on a GTX 1660 SUPER at 1920 by 1080 Medium averaged 95.1 FPS in a 10-second clear sprint and 99.8 FPS in a 5-second stationary rain sample. GPU utilization was 0% just before launch. Both short samples passed the 60 FPS target. A separate pointer-lock check verified partial horizontal and vertical turns on the first frame, the final angles after settling, a stable camera in the menu and direct response at zero delay.

A prior run before distance-based grass simplification started with GPU utilization at 100% and recorded 101.4 FPS during the sprint and only 4.3 FPS in rain. The difference in load prevents attributing the speed change to the grass optimization. These short runs do not establish sustained performance. The sprint uses autofocus and motion blur. Rain uses autofocus without motion blur, facing forward. The subsequent browser test looks up, saves a wet PNG and checks the lens switch.
