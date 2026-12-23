# STYLE.md: 3D model style guide

For every low-poly model made for *But its my skin...* (Blender MCP → glTF/GLB → three.js).
Goal: **muted, dark, PS1-era.** A model should look like it was built for a 1997 console and then left in a damp basement. Nothing is clean, bright or detailed. If a choice is between "more detail" and "more murk", choose murk.

Reference: the scene paintings in `public/art/own/` (house, back seat, campsite, cave, lake, road). Their mood is the target: near-black fields, one small warm light, cold blue moonlight, rust and dried-blood accents, no pure colours.

The story rules in `STORY.md` constrain modelling:
- **No reflective surfaces on anything.** No mirrors, glass, still water, chrome or glossy paint that could show the player. The car's rearview mirror is a dark matte panel.
- **Never model a transformation or a kill.** Corpses are static, already dead, and are the only gore.
- The creature is an **antlered black shadow**. It is a silhouette first, so it carries almost no texture detail.

---

## 1. Triangle budget

Count **triangles** (not quads) after the Triangulate modifier is applied.

| Asset type | Budget (tris) | Examples |
|---|---|---|
| Tiny prop | 30–150 | mug, bottle, flashlight, can, bone |
| Small prop | 150–400 | lantern, radio, hatchet, backpack, boot |
| Medium prop | 400–900 | armchair, cooler, tent, sleeping bag, rowboat |
| Large set piece | 900–2000 | car interior shell, dock, cave rock wall, bookshelf with books |
| Person (Marcus, Dani) | 700–1100 | full body, hands and head included |
| Corpse | 900–1300 | same rig of shapes as the person, plus gore geometry |
| Creature (antlered shadow) | 800–1500 | the antlers may take half of it |
| Tree / bush / fern | 40–250 | one instance of many; scatter many, model few |
| Rock | 30–120 | repeat with rotation and scale |

Rules:
- **Hard ceiling for a whole scene: ~25,000 tris** in view, instancing included. Mobile is a target.
- Spend triangles on the **silhouette**, never on surface detail. Bevels, chamfers and subdivision are banned. Edges are hard.
- Faces never point away from where they can be seen. Delete hidden faces, the underside of anything that sits on the ground, and the back of anything against a wall.
- No n-gons and no non-manifold geometry in the export. Apply all modifiers except Triangulate on export.
- Faces are **flat shaded**. Mark smooth shading as a mistake; the renderer relies on faceted normals.
- One mesh and one material per prop where possible. Characters may use one material with one texture.

## 2. Colour palette

Everything is dark and desaturated. **No pure black, no pure white, no saturation above ~45%** except the two accents below. The game applies a cold grade on top, so author slightly warmer and lighter than the final look.

### Base palette (authoring colours; sRGB hex)

| Role | Hex | Use |
|---|---|---|
| Void | `#0b0d14` | deepest shadow, cave, sky; use instead of black |
| Night blue | `#16243c` | fog, sky, distant trees, water |
| Moon slate | `#3a4c70` | moonlit surfaces, cold highlights |
| Pine | `#1d2e24` | foliage, moss |
| Forest floor | `#2f3a2b` | grass, ferns, dirt |
| Bark | `#3b2b22` | wood, trunks, furniture |
| Dull cloth | `#5a5a48` | tent, jackets, sleeping bags (olive/khaki) |
| Faded teal | `#3a5a58` | one clothing colour per character at most |
| Bone | `#b8ad92` | bones, paper, skin highlights; never white |
| Concrete grey | `#5b5f66` | metal, rock, tools |

### Accents (use sparingly, always muted)

| Role | Hex | Rule |
|---|---|---|
| Firelight / lamp | `#d98a3c` | only on things that are actually lit by a fire or lamp, or are one themselves |
| Dried blood | `#5c1218` | never bright red; wet gore may reach `#7a1a1c` with a darker `#2a0608` in the creases |

Rules:
- Skin is `#8a6a58`–`#b89478`, dulled, with the shadow side toward `#4a3a38`. No pink.
- Value range of a texture: keep every pixel between about **8% and 80%** brightness.
- Don't colour with emission. The only emissive things are: fire, the flashlight lens, lamps, the radio dial, the red eye in the tunnel.
- Colours may be shifted a little per-instance in code (`tint`), so keep models near mid-dark and let lighting do the rest.

## 3. Texture size

- **Maximum 128 × 128** for anything the camera sees up close (hero props, corpses). **Named characters (Marcus, Dani) may use 256 × 256**, with a dedicated 96 px patch for the face, linear filtering, and a soft shaded face like a low-res photo (see the Puppet Combo style reference), not flat pixel shapes.
- **64 × 64** for most props and set dressing; **32 × 32** for tiny props, distant trees and rocks.
- Always **power of two**. One texture per model. No texture atlas larger than 128 × 256.
- **Nearest-neighbour** sampling (no mipmaps, no filtering); export without compression artefacts, PNG. Reduce to a **palette of at most 32 colours**, hand-picked from §2.
- No normal, roughness, metalness, AO or emissive maps. The look is diffuse only; the shader is Lambert.
- Paint grime into the diffuse: dirt at the bottom, soot near fires, damp streaks. Never add a clean base. Add noise at 1–2 pixel scale, not smooth gradients.
- UVs are allowed to be a bit sloppy and visibly stretched; that is part of the look. Don't chase texel density, but keep texel size roughly consistent between props in the same scene.
- Vertex colours are fine for large flat surfaces (cave rock, ground) instead of a texture.
- Existing downscaled CC0 textures in `public/tex` (ambientCG, 256 px) are the ceiling for photo textures; Poly Haven models are reduced to 256 px with `sips -Z 256`, and anything newer should go down to 128 px.

## 4. Scale

- **1 Blender unit = 1 metre**, Z up in Blender, **Y up on export** (glTF +Y up, forward −Z). Apply scale and rotation (Ctrl+A) so scale is 1,1,1 and rotation is 0.
- **Origin at the floor, centred** under the object (bottom centre), so `place()` can stand it on the ground. Exception: wall items have the origin on the wall plane.
- Real-world sizes, slightly exaggerated in the head and hands for readability at 512×288:

| Thing | Size |
|---|---|
| Adult (Marcus, Dani) | 1.75 m tall, head about 0.26 m, hands slightly large |
| Creature | 2.2 m tall, antlers add 0.7 m, arms long (reach below the knee) |
| Tent | about 2.2 m × 2.0 m footprint, 1.3 m high |
| Car interior | about 1.6 m wide, 3.3 m long, 1.2 m seat height from floor |
| Tree | 5–9 m, trunks 0.3–0.5 m wide |
| Flashlight | 0.2 m |
| Door | 2.0 m × 0.85 m |

- Model **only what the camera can see.** Most scenes are viewed from one fixed vantage. Check the matching painting, and don't build a back that is never visible.
- Keep every model **within a 3 m bounding box** unless it's a set piece; large pieces (the cave, the car shell) are modular.
- Naming: `snake_case`, singular, e.g. `hatchet`, `sleeping_bag`, `marcus_corpse`. One object, one file: `public/models/<name>/<name>.glb`.

## 5. The pixelation filter (how the game renders your model)

Models are shown through a pipeline you can't change per-asset, so author with it in mind:

1. **Fixed low resolution.** The 3D view renders at **512 × 288** and is stretched to the screen, so one source pixel is 2–4+ screen pixels. Anything thinner than ~2 cm at 3 m disappears. Make details **chunky** and exaggerate them.
2. **Dither and colour crush.** A post pass applies an ordered (Bayer) dither at about **32 colour levels per channel**, with a little VHS wobble, chromatic split and tape glitch on scares. Smooth gradients band and dither; flat colours stay solid. Prefer **flat colour blocks with hard edges** over soft shading.
3. **Vertex snapping and affine wobble.** Vertices are snapped to a coarse grid (`ps1Tree`) so they jitter slightly as the camera moves. Don't depend on thin slivers or tiny gaps, which will shimmer. No tiny parts closer than ~3 cm apart.
4. **Fog and darkness.** Dense exponential fog hides everything past a few metres, and many scenes are lit only by the player's torch or a fire. A model has to read in **silhouette and in one point of light**. Test it with only the torch on.
5. **Lighting is Lambert.** Ambient + point/spot, Lambert materials, no specular, no PBR. A glossy look cannot be authored; painting a highlight into the texture is discouraged.
6. **Cold grade.** The image is pushed toward blue in shadows and has lifted blacks. Pure warm colours stand out against it, so keep warm tones to the two accent hues.
7. **Aliasing is welcome.** Don't use alpha-blended edges. Cutout alpha (leaves, fur) must use **hard alpha test**, with no partial transparency, on a texture of 64 px or less.

### Quick check before export
- [ ] Under the triangle budget, triangulated, flat shaded, no hidden faces
- [ ] Palette colours only, nothing above 45% saturation unless it is firelight or blood
- [ ] One texture, ≤128 px (usually 64), power of two, nearest filtering
- [ ] Scale 1 m = 1 unit, origin at the floor, transforms applied, Y-up GLB
- [ ] No reflective or glossy surface; no mirror; matte only
- [ ] Silhouette is readable at 512 × 288 with only a torch beam on it
- [ ] Looks wrong in a quiet way: slightly off proportions, uneven, worn
