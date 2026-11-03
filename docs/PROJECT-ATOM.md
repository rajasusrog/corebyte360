# PROJECT ATOM homepage integration

The homepage now uses the original Corebyte360 Blender assembly, with a GSAP ScrollTrigger master progress controller. Existing catalogue, cart, search, comparison and PC-builder flows remain independent.

## Asset and scene

- `public/models/atom/pc-assembly.glb`: 2,067,120 bytes, 14 named component roots, 23 meshes and 14 authored animation clips. No external textures or decoder required.
- `public/models/atom/poster.jpg`: 193,383-byte Blender render used immediately and retained as the fallback.
- Original editable source: `C:/Users/rajas/Downloads/Corebyte360-ATOM-3D/Corebyte360-ATOM.blend`.
- This is an original generic concept, not exact manufacturer hardware. It does not establish part fit or compatibility.

Three.js, GLTFLoader and GSAP are loaded in a separate chunk only for desktop at least 1000 CSS pixels wide with no reduced-motion preference. Mobile/tablet and reduced-motion use the image and all shopping links. Loading failure and WebGL context loss also return to the image. No 3D loading is required to search or shop.

## Animation

`AtomHero.tsx` owns accessible text, search, category links, the skip link and the keyboard-operable assembly range. `atomScene.ts` owns the scene, camera, lights, hotspots, ray selection and demand rendering. `assembly.mjs` seeks the authored clips, explicitly resuming clamped actions before every seek so end-to-start reversal works.

One shared progress value controls the sequence: 0–10% assembled, 10–25% separation, 25–45% motherboard, 45–65% GPU/CPU, 65–82% overview, 82–100% exact reassembly. Middle chapters approach the selected part; its projected HTML hotspot opens the actual catalogue category. The full category dock stays available after the hero. Raw Blender coordinates are not reapplied to converted GLB nodes.

The scene requests frames for scroll updates and resize rather than running a continuous render loop. React state changes only for loading status or chapter boundaries. Cleanup removes ScrollTrigger, observers, listeners, animation bindings, canvas, geometries and materials. Media changes also dispose/recreate the scene.

## Verification

- Production TypeScript/Vite build and 12 Node tests pass.
- The asset test loads the actual GLB and tests the final pose, reversal from a clamped endpoint, rapid seeking and exact return to baseline.
- Browser checked at desktop and 390px mobile: assembled view, exploded motherboard close-up, hotspot to 20 motherboard listings, mobile still-image layout, skip link, case link to 17 case listings, and no horizontal mobile overflow.
- Reduced-motion and WebGL-error paths are implemented; those specific browser modes were not forced during QA.
- No measured Core Web Vitals or cross-device FPS claim. The desktop model download is 2.07 MB; a smaller Draco export exists in the separate design package but is intentionally not used here because it requires an additional decoder.

Replace the GLB by keeping the named roots and authored clip structure, then rerun the actual-asset test and browser framing checks. Exact retail meshes with different dimensions will require camera and exploded-position art direction.
