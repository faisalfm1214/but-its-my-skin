# Model prompts

Use one prompt at a time. Each one builds on the shared rules, so keep this file in the project.

## Shared rules (apply to every prompt)
- Match the approved Marcus model and the images in `references/`. Copy the technique, not their characters.
- Smooth, continuous low-poly meshes. No gaps, clipping or floating pieces.
- Detail is painted into the texture, with a photo-realistic painted look. Faces are fictional people.
- Linear texture filtering, matte materials, one consistent scale.
- Work in stages and wait for my approval: 1) gray mesh, 2) texture, 3) in-game lighting.
- Export `.glb` to `assets/models/` and keep the Blender source files.

## 1. Dani
```
Following MODELS.md, build Dani: a woman in her twenties, realistic proportions, slightly shorter than Marcus. Teal knit beanie, auburn ponytail, rust-brown coat over a cream shirt, dark pants, brown boots. Use the same skeleton as Marcus. Her face should be warm and expressive. Also make two face textures: neutral and terrified (wide eyes, open mouth, tears). Show her beside Marcus.
```

## 2. The creature (one model for every appearance)
```
Following MODELS.md, build the creature: the player's true form. It is recognisably human but wrong.
- Body: gaunt and tall, with very long arms that hang past the knees and long thin fingers.
- Head: a crown of thorns pulled down over the eyes as a blindfold, digging into the skin, with blood running from it. No visible eyes.
- Horns: two small, short horns. No antlers.
- Hair: long, thin, wispy strands, patchy and wet.
- Mouth: wide and crooked with sharp, uneven teeth.
- Skin: pale, with bruises, cuts, dirt and blood. Use reflection.png only as a reference for skin and mood.
Give it a full body and skeleton. Put the most texture detail on the face, which is seen in close-up. Show me front, side and three-quarter views and a face close-up. This design replaces the earlier monster everywhere.
```

## 3. The creature as shadow and reflection
```
Following MODELS.md, reuse the approved creature model. Don't build a second monster.
1. Road crossing: render it as a black shape in fog, crawling fast on all fours, long arms reaching ahead. Make the horns, thorn crown, hair and arms readable in silhouette.
2. Dani's scare: its shadow falls on the ground near her, cast from where the player stands.
3. Lake reflection: close-up of head, neck and shoulders. Ripples settle until the face is clear, then the mouth twitches open to show the teeth. There are no eyes to blink.
Show me a still of each.
```

## 4. Marcus's body
```
Following MODELS.md, make a death version of the approved Marcus model for the deeper cave. Reuse his mesh and clothes. Pose him on his back on uneven rock with limbs fallen naturally and slightly wrong, head turned, one hand open. Add a second texture with torn jacket, claw wounds, blood and dirt, plus a blood pool decal. Keep it unsettling rather than detailed gore, with shadow covering the worst of it.
```

## 5. Dani's body
```
Following MODELS.md, make a death version of the approved Dani model for the forest by the lake. Reuse her mesh and clothes. She lies still, eyes closed, held partly off the ground as if cradled. Her beanie has fallen beside her. Add a second texture with claw tears, blood and mud. Keep it quiet and sad, not graphic.
```

## 6. The player's hands
```
Following MODELS.md, build first-person hands and forearms with the same skeleton for both: an ordinary human pair, and a bloodied version for after the cave. No claws. Animate: idle, pick up, hold flashlight, reach out, tremble.
```

## 7. Props
```
Following MODELS.md, build these clickable items, each under 500 triangles, sharing one texture sheet: flashlight, folded map, first aid kit, coiled rope, water bottle, matchbox, sleeping bag, backpack. Also camp tent, logs, campfire stones and a car steering wheel.
```

## 8. Environments (one per prompt)
```
Following MODELS.md, build the [SCENE] environment, using its scene image as the camera layout. The camera is fixed, so model only what it can see. Reuse rocks, trees and textures between scenes. Show me the camera view in final lighting.
```
Scenes, in order: house, bedroom, car interior, road, campsite, forest trail, cave entrance, cave, deeper cave, cave exit, lake shore.

## Suggested order
Dani, hands, cave and deeper cave, Marcus's body, then finish one full playable section before building the rest.
