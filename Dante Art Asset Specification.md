# Dante: Art Asset Specification

Dec 8, 2026

## Overview

Fifty-six rigged characters replace every procedural model in Dante: the wizard, 8 basic monsters, 27 floor monsters, 2 elites and 18 bosses, one unique model per guardian. Each is a glTF 2.0 binary (.glb) with a skeleton and named animation clips. The game keeps movement, hitboxes, attack timing and AI in code, so models are visual only.

| Group | What | Count |
| --- | --- | --- |
| The wizard | The hero, with 8 clips, gear sockets and shape keys | 1 |
| Basic monsters | The 8 that appear on every floor, tinted per floor | 8 |
| Floor monsters | One or two creatures per floor, drawn from what that circle or sphere holds in Dante's poem: 15 for Inferno, 12 for Paradiso | 27 |
| Elites | One per realm. It spawns in a random room on a floor and drops a devil item (Inferno) or an angel item (Paradiso) | 2 |
| Bosses | One unique model and rig for each of the 18 guardians, 9 Inferno and 9 Paradiso | 18 |
| Wizard gear and props | Small static pieces that attach to the wizard, plus pickups | about 20 |

**Art direction.** Grotesque and cartoon-clean, in the Binding of Isaac spirit but original: strong silhouettes, soft rounded forms, readable eyes and mouths, and no photoreal gore. The wizard follows the approved design sheet (stitched purple hat with a gold crescent moon, hair over the eyes, star-trimmed poncho, scarf, satchel, potion, spellbook).

**Camera.** The game looks down at about 63 degrees from above and slightly behind. Silhouettes and top surfaces (hat, back, shoulders, head) matter more than faces. Check each model from that angle.

## Technical conventions

Every file follows these rules so it loads without per-file fixes. One game unit equals one metre in your scene; a room is 32 by 19 units.

| Topic | Requirement |
| --- | --- |
| Format | glTF 2.0 binary (.glb), one file per character, textures embedded |
| Axes | Y up, the character faces +Z. In Blender, build it facing -Y and export with the default "+Y Up" option, which turns it to face +Z |
| Origin | On the ground, centred between the feet. Flying creatures: origin on the ground directly beneath the body, with the hover height built into the model |
| Scale | Real size in units, applied (scale 1, rotation 0 on every object). Sizes are in each character's table |
| Motion | In place. No root motion; the game moves the character |
| Frame rate | 30 fps, clips baked, no constraints or drivers left unbaked |
| Skeleton | One armature per file, at most 64 bones for basic and floor monsters and 96 for the wizard, elites and bosses, at most 4 influences per vertex, no scaled non-uniform bones |
| Triangles | Wizard up to 10,000. Basic monsters 800 to 4,000. Floor monsters 1,500 to 5,000. Elites 6,000 to 12,000. Bosses 15,000 to 40,000, with the final guardian of each realm allowed the most |
| Textures | Base colour required. Optional normal map and emissive map. 1024 by 1024 for monsters, 2048 by 2048 for the wizard, elites and bosses. PNG or JPEG, power of two |
| Materials | One to three per character. Principled BSDF only, so it exports as glTF PBR. Name materials as listed below |
| Shape keys | Allowed where listed (mouth, belly). Name them exactly as listed |
| Outlines | Do not model outlines. The game adds them in a shader |
| Size on disk | Basic and floor monsters under 2 MB, elites under 4 MB, wizard and bosses under 8 MB. I compress with Draco or meshopt, so send uncompressed |

**Material names.** Use these so the game can tint and animate them:

- `tint_main`: the main body or cloth colour. Paint it light and low in saturation, because the game multiplies a colour onto it for sins, heaven and boss variants.
- `tint_trim`: trim, hat band, accents.
- `skin`, `hair`, `leather`, `metal`: untinted.
- `eye_glow`: emissive eyes, which the game can turn red, white or off.
- `glow`: any other emissive part.

**Sockets.** An attachment point is an empty (or a bone) named `socket_<place>`, placed where the attached item's origin should sit and oriented with +Z outward. Each character's table lists its sockets.

**Eye tracking.** Where a character has eyes that should follow the player, make each eye a separate object parented to a bone named `eye_<n>` so the game can rotate it.

## Animation rules

Clips are exported as separate named actions. Use the exact names in each character's table, lower case with underscores. Loops must be seamless, with the last frame matching the first.

| Type | Meaning |
| --- | --- |
| loop | Plays continuously. First and last pose match |
| once | Plays through and holds the final frame, or returns to idle |
| layer | Moves only the listed bones, so the game can play it over a loop (the wizard casting while walking) |

**Timing notes.** For every attack clip, tell me the time in seconds of the moment that matters: when a shot leaves the mouth, when a slam lands, when a ring bursts. A short text list or a marker on the timeline is enough. The game fires the effect at that moment.

**Walk speed.** Walk and move clips should be one full cycle (two steps) at the game speed listed. I scale playback to the real movement speed, so feet do not slide.

**Pose rules.** Start every clip from the idle pose, or blend-friendly in-betweens, because the game cross-fades between clips over about 0.15 seconds. Death clips end lying or collapsed and stay there; the game fades the body out after a few seconds.

**Hurt feedback.** The game flashes the material when a character is hit. A hurt clip is optional on regular monsters and wanted on bosses as a small additive flinch.

## The wizard

File: `wizard.glb`. About 4.6 units tall including the hat, 2.8 wide across the brim, hit radius 0.6. Gender-neutral, chibi proportions with a large head and hat, as in the design sheet. Normal speed is 8 units per second; speed rises and falls with items.

**Separate objects, so the game can tint, hide or replace them:** `mesh_body`, `mesh_head`, `mesh_hair`, `mesh_hat`, `mesh_cloak` (the star-trimmed poncho), `mesh_scarf`, `mesh_satchel`, `mesh_potion`, `mesh_book`, `mesh_boots`.

**Materials:** `tint_main` on cloak and hat, `tint_trim` on the gold trim and hat band, `skin`, `hair`, `leather`, `metal`, `eye_glow` (the eyes, hidden under the hair but present, so they can glow red), `glow` (the potion and the book pages).

**Shape keys** on `mesh_body`: `belly_swell` (0 to 1, a swollen stomach under the cloak) and `hunch` (0 to 1, shoulders bowed forward).

**Secondary bones** named `sec_*` for the hat tip, hat brim, cloak hem, scarf tail, hair and satchel, animated inside the clips.

| Clip | Type | Length | Notes |
| --- | --- | --- | --- |
| `idle` | loop | 2.0 s | Breathing, a small hat sway, the book held at his side |
| `walk` | loop | 0.4 s | One full cycle (two steps) covers 3 units at 8 units per second. A quick scurry with cloak and hat flaring |
| `cast` | layer | 0.3 s | Right arm and spine only. The right hand points forward and the finger flicks; the shot leaves at 0.1 s |
| `cast_book` | once | 0.8 s | Used for the active spell. He raises the open book, it glows, then he lowers it. Effect at 0.4 s |
| `hurt` | once | 0.35 s | A flinch and stumble back |
| `pickup` | once | 0.8 s | Reaches up and takes an item, then a small happy pose |
| `death` | once | 1.6 s | Falls over, hat rolls off to the side, stays down |
| `spawn` | once | 0.7 s | Optional. Steps into a room from a doorway |

**Sockets:**

| Socket | Where |
| --- | --- |
| `socket_muzzle` | Tip of the right index finger. Tears leave from here |
| `socket_hat_top` | The tip of the hat, for candles, flames and lightning |
| `socket_hat_front`, `socket_hat_back`, `socket_hat_left`, `socket_hat_right` | Around the hat band, facing outward |
| `socket_halo` | Above the hat, centred |
| `socket_head` | Centre of the head, for horns and masks |
| `socket_neck` | Centre of the scarf |
| `socket_chest` | Front of the chest, for brooches and brands |
| `socket_back` | Between the shoulder blades, for wings and capes |
| `socket_tail` | Lower back, for a devil tail |
| `socket_belt` | The belt buckle |
| `socket_hand_l`, `socket_hand_r` | In each palm |
| `socket_shoulder_l`, `socket_shoulder_r` | On top of each shoulder |
| `socket_foot_l`, `socket_foot_r` | The ankle |

The game plays no directional animations. It turns the whole character toward the aim point, so every clip is authored facing +Z.

## Regular monsters

These eight basic monsters appear on every floor in different mixes, tinted per floor through `tint_main`. Files are named `monster_<id>.glb`. Each uses `tint_main` for flesh, `eye_glow` for eyes, and optional `eye_1`, `eye_2` objects that track the player. Sizes are the radius the game uses for hits, so the visible body should fill roughly that circle.

| Monster | What it does in the game | Size | Clips |
| --- | --- | --- | --- |
| `maggot` | Crawls straight at you. The weakest enemy, appears in swarms | Radius 0.6. About 1.5 long, 0.9 wide, 0.7 tall | `idle` loop 1.2 s. `crawl` loop 0.8 s, one cycle covers 1.9 units at 2.4 units per second. `spawn` once 0.5 s. `death` once 0.5 s |
| `fly` | Flies erratically toward you, in groups. Some bosses spawn them | Radius 0.42. Body 0.8 wide, wing span 1.2, hovers with its centre at 1.5 units | `fly` loop 0.3 s (wing beat, used for idle too). `spawn` once 0.4 s. `death` once 0.4 s, drops and crumples |
| `gaper` | A screaming, weeping walker that chases you. 25 percent of the time a fly bursts from it when it dies | Radius 0.85. About 2.0 tall, 1.4 wide | `idle` loop 1.5 s. `walk` loop 0.7 s, one cycle covers 2.5 units at 3.6 units per second. `hurt` once 0.3 s. `spawn` once 0.5 s. `death` once 0.8 s |
| `pooter` | A floating gas sack that keeps its distance and spits shots at you | Radius 0.75. About 1.5 across, hovers with its centre at 1.6 units | `hover` loop 1.2 s. `shoot` once 0.6 s, the shot leaves at 0.3 s from a snout with `socket_muzzle`. `spawn` once 0.5 s. `death` once 0.6 s |
| `host` | A stationary shell, immune to damage while closed. It opens to shoot, then closes | Radius 0.95. About 2.0 across, 1.6 tall | `closed` loop 2.0 s. `open` once 0.4 s. `open_idle` loop 1.0 s. `shoot` once 0.5 s, shot at 0.25 s from `socket_muzzle`. `close` once 0.4 s. `spawn` once 0.5 s. `death` once 0.8 s |
| `charger` | A low leech-like crawler. It stops, winds up, then rushes in a straight line | Radius 0.85. About 2.2 long, 1.2 wide, 0.9 tall | `idle` loop 1.2 s. `walk` loop 0.7 s, one cycle covers 2.1 units at 3 units per second. `windup` once 0.5 s, digs in and rears back. `charge` loop 0.3 s, fast scuttle. `spawn` once 0.5 s. `death` once 0.7 s |
| `fatty` | A huge slow bag of flesh. It bursts into a ring of eight shots when it dies | Radius 1.3. About 2.6 wide, 2.4 tall, with small arms and legs | `idle` loop 1.8 s. `walk` loop 1.1 s, one cycle covers 1.9 units at 1.7 units per second. `hurt` once 0.3 s. `spawn` once 0.6 s. `death` once 1.0 s, swells and bursts, with the ring of shots at 0.6 s |
| `tumour` | A lumpy growth with an eye. Four orbit the boss Plutus as a shield and grow back after being destroyed | Radius 0.9. About 1.8 across | `idle` loop 1.5 s (a slow pulse). `hurt` once 0.3 s. `regrow` once 1.0 s, grows from nothing to full size. `death` once 0.6 s |

Monsters have no directional clips. The game turns them to face their target, so every clip is authored facing +Z. Flying monsters (`fly`, `pooter`) should read clearly from above, with a soft shadow-friendly underside.

## Floor monsters and elites

Every floor adds one or two creatures of its own, drawn from what Dante puts in that circle or sphere. They mix in with the basic monsters. Files are named `floor_<id>.glb`. Paradiso creatures are warped: they look serene from across the room and wrong up close.

**Rig column.** "Reuses `x`" means the same skeleton, clip names and clip timings as the basic monster `x`, so one rigging pass serves both; the model, textures and any extra clips listed are new. "New" means a fresh rig with the clips listed. Radii are the hit sizes the game uses, as for the basic monsters.

### Inferno

| Monster | Floor | Source and look | Behaviour | Radius | Rig and clips |
| --- | --- | --- | --- | --- | --- |
| `limbo_shade` | 1, Limbo | The virtuous unbaptised, who are untormented and only sigh. A pale hollow-faced figure in a long robe, hands folded, breath trailing as mist | Floats slowly and exhales a slow shot | 0.75, hovers at 1.6 | Reuses `pooter`. The `shoot` clip is a sigh |
| `gale_soul` | 2, Lust | Souls tossed by a storm that never rests. A ragged scrap of cloth and streaming hair, tumbling | Darts erratically, fast, low health | 0.5 | Reuses `fly`. Extra: `tumble` loop 0.5 s |
| `mud_wallower` | 3, Gluttony | Souls lying in filthy slush under freezing rain. A bloated shade half sunk in sludge | Stationary. Surfaces to spit mud | 0.95, 1.2 tall | Reuses `host`. Closed is submerged, open is surfaced |
| `weight_roller` | 4, Greed | Hoarders and wasters roll great weights at each other. A strained figure pushing a huge coin-stuffed boulder, as a separate object `mesh_weight` | Winds up, then rolls the weight in a straight line | 1.0 plus the weight, 2.4 long in all | Reuses `charger` |
| `purse_cleric` | 4, Greed | Tonsured clergy among the hoarders. A hooded cleric with a heavy purse at the neck | Walks and flings coins in a fan | 0.85 | Reuses `gaper`. Extra: `shoot` once 0.6 s, coins leave at 0.3 s from `socket_muzzle` in the hand |
| `mud_brawler` | 5, Wrath | Shades fight each other in the Styx mud, and one gnaws itself. A naked, wild-eyed figure tearing at its own arm | Fast melee chaser | 0.8 | Reuses `gaper`. Extra: `gnaw` loop 0.5 s, used as the idle |
| `sullen_bubbler` | 5, Wrath | The sullen lie under the river and only bubbles show. A dark, lumpy head and gulping mouth | Hidden at first, rises, spits, sinks again | 0.7 | New: `submerged` loop 1.5 s, `rise` once 0.5 s, `spit` once 0.5 s (shot at 0.25 s from `socket_muzzle`), `sink` once 0.5 s, `death` once 0.6 s |
| `tomb_heretic` | 6, Heresy | Heretics burn in open tombs, rising to the waist. A stone tomb with a flaming figure half out of it | Stationary. Opens to shoot fire | 0.95 | Reuses `host`. The lid is a separate bone `lid`. The figure uses `glow` for its flame |
| `wall_demon` | 6, Heresy | Fallen angels crowd the walls of the city of Dis. A small winged demon with a scowl | Flies, then dives at you | 0.55, hovers at 1.8 | Reuses `fly`. Extra: `dive` once 0.6 s, contact at 0.4 s |
| `centaur_archer` | 7, Violence | Centaurs patrol the river of boiling blood and shoot sinners who rise. Half man, half horse, with a bow | Keeps its distance and shoots aimed arrows | 1.0, 2.4 long | New, four-legged: `idle` loop 1.5 s, `trot` loop 0.6 s, one cycle covers 3 units at 4 units per second, `draw` once 0.8 s (arrow leaves at 0.6 s from `socket_muzzle` at the bow), `spawn`, `death` |
| `harpy` | 7, Violence | Harpies nest in the thorny wood of the suicides. A feathered bird body with a woman's face | Swoops across the room | 0.6, hovers at 1.5 | Reuses `fly`. Extra: `swoop` once 0.6 s, contact at 0.35 s |
| `malebranche` | 8, Fraud | The Malebranche, "evil claws", guard the pitch with hooks. A horned, tusked demon with a grappling hook | Chases and hooks you at close range | 0.85, 2.2 tall | Reuses `gaper`. Extra: `hook` once 0.6 s, contact at 0.35 s. Hook is a prop on `socket_prop_hook` |
| `lead_cloak` | 8, Fraud | Hypocrites walk in cloaks gilded outside and lead within. A slow figure under a heavy, glittering gold cloak, face sad and plain | Slow, tough, shrugs off knockback | 1.2 | Reuses `fatty`. The death burst is a shower of gold flakes at 0.6 s |
| `ice_head` | 9, Treachery | Traitors are frozen in the ice of Cocytus with only their faces showing. A head and shoulders in a block of ice, tears frozen on the cheeks | Stationary. Spits frozen tears | 0.8 | Reuses `host`. The ice is a separate object `mesh_ice` |
| `frozen_betrayer` | 9, Treachery | Ugolino gnaws his enemy's skull where they are locked in the ice. A shuffling figure in a cracked ice shell | Shuffles after you. Shatters into shards on death | 1.0 | Reuses `gaper`. The shell is a separate object `mesh_shell` that falls away at 0.4 s of `death` |

### Paradiso

| Monster | Floor | Source and look | Behaviour | Radius | Rig and clips |
| --- | --- | --- | --- | --- | --- |
| `faint_face` | 1, Hollow Moon | The moon's spirits appear as faint faces, like reflections in clear water. A pale, translucent face with no body, veils trailing | Fades and drifts toward you | 0.5, hovers at 1.5 | Reuses `fly`. Use `glow` for the face so it can fade |
| `fame_lantern` | 2, Mercury | Spirits who sought fame shine brighter as they greet someone. A small lantern-like light with a smiling face | Flies at you, glows brighter as it nears, bursts in light | 0.45 | Reuses `fly`. The `death` clip is the burst |
| `dancing_spark` | 3, Venus | Lovers circle in the light of love like sparks in a flame. A tiny spinning dancer trailing ribbons | Circles you in an orbit and shoots | 0.55 | Reuses `fly`. Extra: `spin` loop 0.6 s |
| `garland_spirit` | 4, The Sun | Twelve lights ring the poet in a crown, singing. A small dim sun with a face | Appears in rings of three that orbit one another | 0.5 | Reuses `fly` |
| `blade_martyr` | 5, Mars | Warriors of the faith form a cross of light. An armoured shade with blades through its chest | Charges in a straight line | 0.85 | Reuses `charger`. Blades are separate objects so they can flash |
| `cross_flare` | 5, Mars | The cross flashes red across the sky. A glowing four-armed cross | Ricochets off the walls | 0.5 | New: `spin` loop 0.6 s, `spawn` once 0.3 s, `death` once 0.4 s |
| `eagle_mote` | 6, Jupiter | Just rulers form an eagle out of lights. A tiny eagle built of glowing points | Swoops across the room | 0.6, hovers at 1.5 | Reuses `fly`. Extra: `swoop` once 0.6 s, contact at 0.35 s |
| `letter_glyph` | 6, Jupiter | The lights spell out "love justice" in letters of fire. A floating glowing capital letter with one watching eye | Hovers and shoots | 0.7 | Reuses `pooter` |
| `silent_monk` | 7, Saturn | Contemplatives live in silence, and the guide does not smile. A tall, hooded figure with a blank, calm face | Stands still until you are close, then charges | 0.85 | Reuses `charger`. The `idle` is a perfectly still pose with only breathing |
| `whisper_star` | 8, Fixed Stars | Spirits blaze like stars and question the poet on faith, hope and love. A star-shaped light with a small mouth | Hovers and sends out rings of whispers | 0.6 | Reuses `pooter`. Mouth shape key `mouth_open`, ring at 0.4 s of `shoot` |
| `choir_ring` | 9, Primum Mobile | Nine orders of angels circle a point of light. A ring of three small angel heads spinning together | Orbits and shoots | 0.9 | Reuses `tumour`. Extra: `spin` loop 1.0 s |
| `fallen_cherub` | 9, Primum Mobile | The rebel angels fell before anyone could count to twenty. A winged child-faced angel, scorched and upside-down | Drops in from above, lands, then charges | 0.8 | New: `fall` once 0.6 s, `land` once 0.4 s, `charge` loop 0.3 s, `idle` loop 1.2 s, `spawn`, `death` once 0.6 s |

### Elites

Each realm has one elite. It is a rare, tougher monster that spawns in one random room on a floor, and defeating it drops a devil item in Inferno or an angel item in Paradiso. Files are named `elite_<id>.glb`. Both have `hurt` (layer, 0.3 s), `rage` (once, 1.0 s) and `death` (once, 2.0 s) clips, and a `spawn` clip (once, 1.0 s) that announces it.

| Elite | Realm | Source and look | Size | Clips and sockets |
| --- | --- | --- | --- | --- |
| `elite_malacoda` | Inferno | Malacoda, "evil tail", the leader of the Malebranche, who gives the poets false directions. A tall horned devil with tusks, bat wings, a hooked tail and a ledger of pacts under one arm. Smiling and sly | Radius 1.5, 3.2 tall | `idle` loop 1.5 s. `walk` loop 0.8 s, one cycle covers 2.8 units at 3.2 units per second. `hook` once 0.7 s, contact at 0.4 s. `fan` once 0.7 s, shots at 0.35 s. `summon` once 1.2 s, imps leave at 0.6 s. `bargain` once 1.5 s, a theatrical offer with the ledger held out. Sockets `socket_prop_hook`, `socket_prop_ledger`, `socket_mouth` |
| `elite_ophan` | Paradiso | The wheels within wheels, full of eyes, in Ezekiel's vision, which Dante's thrones echo. Warped here into rolling rings of eyes with no face. A spinning stack of three golden rings covered in blinking eyes | Radius 1.6, hovers at 2.2, 3.6 across | `idle` loop 2.0 s, the rings turning. `roll` loop 0.8 s. `shoot` once 0.6 s, shots at 0.3 s. `ring` once 1.0 s, burst at 0.5 s. `blink_all` once 1.2 s, every eye opens at once for a flash. `summon` once 1.2 s. Eyes `eye_1` to `eye_12`. Sockets `socket_eye_a`, `socket_eye_b`, `socket_eye_c` where shots leave |

## Bosses

There are 18 bosses, one unique model and rig for each named guardian: nine in Inferno and nine in the warped Paradiso. Each is designed from how Dante or the older sources describe it, so no two share a skeleton. Files are named `boss_<guardian>.glb`, for example `boss_charon.glb`. The game keeps the fight logic in code and fires each effect at the time you list for it, so you supply the body, the clips and the sockets. Any prop a guardian carries that the game may tint, hide or move (an oar, a halo, wings) sits on a socket named `socket_prop_<name>`.

All bosses use `tint_main`, `tint_trim`, `eye_glow` and `glow`. Eyes that should follow the player are separate objects on bones `eye_1`, `eye_2` and so on.

**Core clips, required for every boss:** `idle` (loop, 2.0 s), `intro` (once, 2.0 s, the entrance and a roar), `hurt` (layer, 0.3 s, a small additive flinch), `rage` (once, 1.2 s, a roar and visible change of mood, because the boss enters a harder phase below half health) and `death` (once, 2.5 to 4 s, listed per boss). Every boss that travels also has `move` (loop), described in its row. Bosses that cannot move have no `move` clip.

**Attack clips.** Each boss builds its attacks from the shared set below, plus the signature clips listed in its row. Lengths are a guide; what matters is that you tell me the time of the moment that matters in each clip.

| Clip | Type | Length | Meaning |
| --- | --- | --- | --- |
| `shoot` | once | 0.6 s | A single shot or a fan, leaving at 0.3 s from the boss's mouth or named socket |
| `barrage` | loop | 1.6 s | A sustained spray; the game fires on the beat of the loop |
| `ring` | once | 1.0 s | A burst in all directions, at 0.5 s |
| `slam` | once | 1.0 s | A ground pound or wide sweep, contact at 0.5 s |
| `tell` | once | 0.8 s | The wind-up shown before a charge or a lunge |
| `charge` | loop | 0.4 s | A fast rush in a straight line |
| `stun` | loop | 1.2 s | Dazed after hitting a wall |
| `summon` | once | 1.2 s | Minions leave at 0.6 s |

### Inferno guardians

Sizes are the hit radius and the visible height. A guardian's `death` length is given in its row.

| Guardian | Source and look | Size and build | Clips beyond the core set | Sockets, bones and shape keys |
| --- | --- | --- | --- | --- |
| **Charon**, floor 1, Limbo | Canto 3: an old ferryman with white hair and eyes like wheels of flame, who beats stragglers with his oar. A gaunt, hooded giant in a ferry skiff, pale blue-grey, with a heavy oar and a swinging lantern | Radius 2.4, 6.0 tall including the skiff. The skiff is part of the model | `move` loop 1.6 s, the skiff glides and the oar paddles. `shoot` (the lantern flings soul-fire). `slam` (the oar sweeps in an arc). `summon` (drowned souls). Signature `beat_souls` once 1.4 s, the oar drums the hull and a ring bursts at 0.7 s. `death` 3.0 s, the skiff sinks | `socket_prop_oar`, `socket_prop_lantern` (shots leave here). Eyes `eye_1`, `eye_2` |
| **Minos**, floor 2, Lust | Canto 5: a snarling judge at the entrance who wraps his tail around himself as many times as the circle a soul must go to. A tall violet beast-man with a judge's wig and robe and a long prehensile tail | Radius 2.2, 5.5 tall, tail about 7 long | `move` loop 1.2 s, a stalking walk, one cycle covers 2.4 units at 2 units per second. `shoot` (a gale from the mouth). `ring` (wind). `slam`. `summon` (whirled spirits). Signature `judge` once 1.8 s, the tail coils round him and then lashes, contact at 1.3 s. `lash` once 0.9 s, contact at 0.5 s. `death` 2.5 s | Tail bones `tail_00` to `tail_11`. `socket_mouth`, `socket_tail_tip`. Eyes `eye_1`, `eye_2` |
| **Cerberus**, floor 3, Gluttony | Canto 6: a monstrous beast with three throats barking, red eyes, a greasy black beard, a swollen belly and clawed hands that rend. A mud-green, three-headed hound with a drooping belly | Radius 2.7, 4.0 tall at the back, 6.0 long. Four legs | `move` loop 1.2 s, a trot, one cycle covers 3 units at 2.5 units per second. `shoot`, `barrage` (all three heads spew slop), `tell`, `charge`, `stun`, `summon` (it vomits). Signature `bite` once 0.9 s, the heads lunge in turn, contacts at 0.3, 0.5 and 0.7 s. `death` 2.5 s | Bones `head_1` to `head_3`. Sockets `socket_mouth_1` to `socket_mouth_3`. Shape keys `mouth_open_1` to `mouth_open_3`, `belly_swell`. Eyes `eye_1` to `eye_6` |
| **Plutus**, floor 4, Greed | Canto 7: a cursed wolf-like fiend who shouts a nonsense cry, and who collapses like sails when the mast breaks. A gold, bloated wolf-headed fiend, hunched over a heap of coins with a sack on its back | Radius 3.0, 4.5 tall, 6.5 long | `move` loop 1.4 s, a heavy lope, one cycle covers 3.5 units at 2 units per second. `shoot` (coin spit). `barrage` (coins hurled into the air). `slam`. `summon`. Signature `shout` once 1.5 s, the nonsense cry, a ring at 0.8 s. `death` 3.0 s, it sags and collapses like a sail | Sockets `socket_mouth`, `socket_sack`, `socket_orbit_1` to `socket_orbit_4` (where the four `tumour` models orbit, 3.8 out and 1.5 up). Shape keys `mouth_open`, `bloat`. Eyes `eye_1`, `eye_2` |
| **Phlegyas**, floor 5, Wrath | Canto 8: the boatman of the Styx, who shouts that the poet is caught, and who in myth burned Apollo's temple in a rage. A storm-blue, wild-haired giant crouched in a small boat, a torch in one fist and a mouth that never closes | Radius 2.5, 5.5 tall including the boat | `move` loop 1.0 s, the boat thrashes through mud. `shoot` (fire). `slam` (torch and fist). `summon` (wrathful shades from the mud). Signature `torch_hurl` once 1.0 s, thrown at 0.5 s. `rant` once 1.4 s, a ring at 0.7 s. `death` 3.0 s, the boat capsizes | `socket_prop_torch`, `socket_mouth`. Eyes `eye_1`, `eye_2` |
| **The Furies**, floor 6, Heresy | Canto 9: Megaera, Alecto and Tisiphone, bloodstained, with snakes for hair and hydras as belts, who rake their own breasts and call for Medusa. Three red winged sisters hovering side by side | Radius 2.6 across the three. Each about 3.6 tall, hovering at 2.5. One file, one armature with three branches | `move` loop 1.4 s, a hover. `shoot` (snake spit). `ring`. `summon`. Signature `claw` once 1.0 s, all three rake themselves and shriek, a ring at 0.5 s. `medusa` once 2.0 s, they call her name; a stone-gaze beam charges up to 1.2 s then sweeps, contact from 1.2 to 2.0 s. `death` 2.5 s | Bones `fury_a`, `fury_b`, `fury_c`. Sockets `socket_mouth_a`, `socket_mouth_b`, `socket_mouth_c`. Snake hair on `sec_*` bones. Eyes `eye_1` to `eye_6` |
| **The Minotaur**, floor 7, Violence | Canto 12: the infamy of Crete, who bites himself in rage when he sees the poets. A blood-red bull-headed man with a torn hide, bloody fists and heavy horns | Radius 2.6, 6.0 tall | `move` loop 1.0 s, a stalking walk, one cycle covers 2.6 units at 2.4 units per second. `tell`, `charge`, `stun`, `slam`, `summon`. Signature `gnaw` once 1.2 s, he bites his own forearm in a frenzy, the telegraph before a charge. `death` 2.5 s | `socket_horn_l`, `socket_horn_r` (the gore hit), `socket_mouth`. Eyes `eye_1`, `eye_2` |
| **Geryon**, floor 8, Fraud | Canto 17: a monster with the face of a just man, a serpent's body painted with knots and circles, hairy paws to the armpits, a scorpion's sting on the tail, who flies by rowing the air. A teal serpent-bodied flyer with a kind face | Radius 2.4, hovers at 2.5, about 7 long with the tail | `move` loop 1.2 s, rowing flight. `shoot` (venom). `ring`. `summon`. `dive` once 1.2 s, contact at 0.8 s. `sting` once 0.8 s, contact at 0.4 s. Signature `feign` once 1.5 s, a welcoming pose with the honest face, then the tail strikes from behind. `death` 2.5 s | Tail bones `tail_00` to `tail_09`. Paw bones `paw_l`, `paw_r`. Sockets `socket_mouth`, `socket_sting`. Shape key `smile` (0 is kind, 1 is a sneer). Eyes `eye_1`, `eye_2` |
| **Lucifer**, floor 9, Treachery | Canto 34: the emperor of the woeful realm, frozen to mid-chest, with three faces (red, pale, black), six bat wings whose beating freezes the lake, and three mouths each chewing a traitor. An ice-blue colossus rising from the ice floor | Radius 4.0, 8.0 tall. Immobile from the chest down | `idle` loop 2.5 s, chewing, the wings slow. No `move`. `flap` once 1.4 s, the wings beat and an ice wind blows. `shoot` (icicles). `barrage` (frozen breath). `ring` (a frost wave). `slam` (an arm into the ice). `summon` (frozen shades). `death` 4.0 s, the ice cracks and he sinks | Bones `head_1` to `head_3`, `wing_1` to `wing_6`. Sockets `socket_mouth_1` to `socket_mouth_3`, `socket_prop_traitor_1` to `socket_prop_traitor_3`. Shape key `frozen` (0 to 1, ice creeping up). Eyes `eye_1` to `eye_6` |

### Paradiso guardians

Paradiso guardians follow the same sources as the heavens they guard, warped: beautiful from far away and wrong up close. Each uses `glow` for its light.

| Guardian | Source and look | Size and build | Clips beyond the core set | Sockets, bones and shape keys |
| --- | --- | --- | --- | --- |
| **The Unkept Vow**, floor 1, Hollow Moon | Canto 3: souls who broke their vows appear as faint faces, like reflections in clear water. A huge silver moon-face behind a cracked mask, with a halo, trailing veils and a dozen small faint faces drifting around it | Radius 2.6, hovers at 2.8, veils 7 across | `move` loop 2.0 s, a drift. `shoot` (moon tears). `ring` (the crack). `summon` (small faces peel away). Signature `veil_sweep` once 1.2 s, contact at 0.6 s. `fade` once 1.0 s, it goes translucent and reappears. `death` 3.0 s, the mask splits | Sockets `socket_mouth`, `socket_halo`, `socket_face_01` to `socket_face_12`. Shape key `crack` (0 to 1) |
| **The Ambitious Seraph**, floor 2, Mercury | Cantos 5 to 7: spirits who did good for fame greet the poet in a growing light, and an emperor tells of his eagle. A white and gold humanoid angel with six borrowed wings that do not fit, and a crown too big for its head | Radius 2.2, hovers at 2.6, wingspan 8 | `move` loop 1.0 s, flight. `shoot` (a feather). `barrage` (a feather storm). `ring` (a wing flare). `summon`. `dive` once 1.2 s, contact at 0.8 s. Signature `preen` once 1.4 s, all six wings spread in a show, the telegraph before a barrage. `death` 2.5 s | Bones `wing_1` to `wing_6`. Sockets `socket_wing_1` to `socket_wing_6` (feathers leave), `socket_prop_crown`. Eyes `eye_1`, `eye_2` |
| **The Loving Hunger**, floor 3, Venus | Cantos 8 and 9: lovers whirl like sparks in a flame, swift because of love. A rose-gold swaying dancer made of ribbons, with too many small hands | Radius 2.4, hovers at 2.2 | `move` loop 1.5 s, a sway and glide. `shoot` (from the hands). `barrage` (every hand). `ring`. `summon`. `reach` once 1.2 s, ribbons and hands lunge, contact at 0.7 s. Signature `embrace` once 1.5 s, the hands draw in toward the body; the game pulls the player. `death` 2.5 s | Hand bones `hand_01` to `hand_12`. Sockets `socket_hand_01` to `socket_hand_12`. Ribbons on `sec_*` bones. Eyes `eye_1` to `eye_4` |
| **The Dimmed Sun**, floor 4, The Sun | Cantos 10 to 14: twelve spirits ring the poet in a garland, singing, in a light brighter than the sun. A huge burnt-gold sun with a failing light inside, ringed by twelve small spirit-lights | Radius 3.2, hovers at 3.0, ring 7.5 across | `move` loop 3.0 s, a slow drift. `shoot`. `ring` (the corona). `barrage` (the twelve lights fire in turn). `summon`. Signature `flare` once 2.0 s, a beam charges to 1.2 s then sweeps, contact from 1.2 to 2.0 s. `orbit_fast` loop 1.0 s, the lights spin fast. `death` 3.5 s, the light goes out | Bones `light_01` to `light_12`. Sockets `socket_core`, `socket_light_01` to `socket_light_12`. Shape key `dimmed` (0 to 1) |
| **The Cross of Blades**, floor 5, Mars | Cantos 14 to 18: the souls of warriors of the faith form a great flashing cross, and an ancestor greets the poet. A crimson and gold armoured figure with a cross of swords through its body | Radius 2.6, 6.0 tall | `move` loop 1.0 s, a walk, one cycle covers 2.6 units at 2.4 units per second. `tell`, `charge`, `stun`, `slam`, `shoot` (a volley of blades), `summon` (sword wraiths). `sweep` once 1.0 s, contact at 0.5 s. Signature `cross_flash` once 1.4 s, the cross blazes, a ring at 0.8 s. `death` 3.0 s | Bones `blade_01` to `blade_08`. Sockets `socket_blade_01` to `socket_blade_08`. Eyes `eye_1`, `eye_2` |
| **The Eagle of Judgement**, floor 6, Jupiter | Cantos 18 to 20: the lights of just rulers form an eagle that speaks with one voice from many mouths. A blue-white eagle built of countless lights, with eyes everywhere | Radius 3.0, hovers at 3.0, wingspan 9 | `move` loop 1.2 s, soaring. `shoot` (from the beak). `barrage`. `ring` (a wingbeat). `summon`. `dive` once 1.4 s, contact at 0.9 s. Signature `judge` once 2.0 s, every eye fixes on the player and a beam fires, contact at 1.4 s. `death` 3.0 s, the lights scatter | Bones `head`, `jaw`, `wing_l`, `wing_r`. Sockets `socket_beak`, `socket_eye_l`, `socket_eye_r`. Eyes `eye_1` to `eye_10` |
| **The Ladder**, floor 7, Saturn | Cantos 21 and 22: a golden ladder rises out of sight with spirits descending, and the heaven is silent, without song or smile. A pale cream ladder-spined creature with ribs as rungs, a blank serene face and folded hands | Head radius 1.6. 16 sections 1.2 apart, tapering from radius 1.1 to 0.5 | `move` loop 1.0 s, a slither; the game moves the chain, so the clip only sways the head. `shoot`. `slam`. `summon`. `rear` once 1.1 s, ending upright. Signature `climb` once 1.6 s, it coils then rears up its full length and drops, contact at 1.2 s. `death` 3.0 s | Chain bones `rung_00` (the head) to `rung_15` in a straight line along -Z, weighted to their own sections. Sockets `socket_mouth`, `socket_side_l_00` to `socket_side_l_15`, `socket_side_r_00` to `socket_side_r_15`. Eyes `eye_1`, `eye_2` |
| **The Saint of Whispers**, floor 8, Fixed Stars | Cantos 24 to 26: three apostles question the poet on faith, hope and love, and one's light blinds him. A violet-white robed saint with small whispering mouths over its body and three raised hands | Radius 2.4, 6.0 tall, glides | `move` loop 1.4 s, a glide. `shoot`. `barrage`. `ring` (a ring of whispers). `summon`. Signature `examine` once 2.4 s, the three hands rise in turn for faith, hope and love, with rings at 0.8, 1.6 and 2.4 s. `dazzle` once 1.2 s, the hood opens and a flash fires at 0.6 s. `death` 3.0 s | Bones `hand_faith`, `hand_hope`, `hand_love`. Sockets `socket_mouth_01` to `socket_mouth_12`. Shape keys `whisper_01` to `whisper_12`. Eyes `eye_1`, `eye_2` |
| **The Empyrean Wound**, floor 9, Primum Mobile | Cantos 27 to 30: nine rings of angels whirl around a point of blinding light. A white tear hanging in the air with a blinding point at its core and nine concentric spinning rings. The final boss | Radius 4.2, hovers at 4.0, 9 across | `idle` loop 3.0 s, the nine rings turn at nine speeds. No `move`. `shoot`. `barrage` (a spiral). `ring` (each ring bursts in turn). `summon`. `widen` once 1.5 s, the tear opens wider as the phase changes. Signature `collapse` once 2.0 s, the rings pull inward then burst out, contact at 1.4 s. `death` 4.0 s, the rings stop and fall away and the tear closes | Bones `ring_1` to `ring_9`. Sockets `socket_point`, `socket_ring_1` to `socket_ring_9`. Shape key `tear_width` (0 to 1) |

## Gear, props and delivery

**Wizard gear.** The game shows each item the wizard owns as a visible attachment. These are the seventeen most visible ones. Any piece you do not supply stays as a simple code-built shape. Each is a small static `.glb` named `gear_<name>.glb`, origin where it meets its socket, +Z pointing away from the wizard, under 1,000 triangles, with `tint_main` or `glow` materials as needed.

| Piece | Socket | Used by |
| --- | --- | --- |
| `halo` | `socket_halo` | Borrowed Halo, Paradiso |
| `wings_small` | `socket_back` | Small Wings |
| `wings_six` | `socket_back` | Seraph's Eye |
| `horns_small` | `socket_head` | Pact of Blood |
| `horns_large` | `socket_head` | Mephisto's Contract |
| `tail_devil` | `socket_tail` | Soulbound Imps |
| `eye_hat_front` | `socket_hat_front` | Swollen Eye |
| `eye_hat_back` | `socket_hat_back` | Backward Glance |
| `flame_crown` | `socket_halo` | Cinder Crown, Infernal Choir |
| `thorn_ring` | `socket_halo` | Thorn Halo |
| `ice_crystals` | `socket_shoulder_l` | Frozen Marrow, Treachery |
| `bone_collar` | `socket_neck` | Bone Bounce, Leech Tooth |
| `coin_necklace` and `coin_sack` | `socket_neck`, `socket_back` | Greed |
| `mask_half` | `socket_hat_front` | Fraud |
| `candle` | `socket_hat_top` | Long Wick |
| `boot_wings` | `socket_foot_l`, `socket_foot_r` | Hex Boots |
| `cape_torn` | `socket_back` | Judas' Kiss |
| `lantern` | `socket_belt` | Orbiting Wisps |

**Props (optional).** `heart_full` and `heart_half` (pickups, under 500 triangles, a slow bobbing `idle` loop), and `pedestal` (the item stand, with a socket named `socket_item` on top).

**What to deliver for each character:**

- The `.glb` file with the textures embedded and the exact names from this document.
- A short text note listing the time in seconds of every attack moment (shot, slam, burst, ring), per clip.
- Optional: the `.blend` source, and a turntable image or short video so I can compare against what the game shows.

**Check before sending:**

- It opens in a glTF viewer such as the three.js editor or gltf-viewer, and every clip plays.
- It faces +Z, stands at the origin, and the scale is applied.
- The clip, material, bone and socket names match this document exactly.
- It reads clearly from 63 degrees above, at about 200 pixels tall on screen.

**Suggested order.** Order is up to you, and I can load models as each arrives. If it helps, the wizard is on screen constantly, then `fly`, `maggot` and `gaper`, the most common basic monsters. Floor monsters that reuse a basic rig are quick to add once that basic exists. Bosses are the biggest pieces, one model each. After each delivery I load it into the game, report anything that needs fixing, and compress it.
