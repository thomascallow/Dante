# Authored models for Dante

Put each finished `.glb` in the folder shown below, under exactly the name shown. The game picks it up on the next load and uses it in place of the code-built placeholder; a model that is not here yet keeps its placeholder, so you can deliver in any order.

```
public/models/
  wizard/    wizard.glb
  monsters/  monster_<name>.glb       the 8 basic monsters
  floor/     floor_<name>.glb         the 27 floor monsters
  elites/    elite_<name>.glb         the 2 elites
  bosses/    boss_<guardian>.glb      the 18 guardians
  gear/      gear_<name>.glb          wizard gear pieces
  props/     heart_full.glb, heart_half.glb, pedestal.glb
```

Subfolders matter: a file in the wrong folder or with a different name is ignored (the checker lists such files).

## How to add models

1. Export from your tool as binary glTF 2.0 (`.glb`), textures embedded, following the asset specification (Y up, facing +Z, origin at the feet, scale applied, clips and materials named as listed there).
2. Copy the file into its folder under its exact name.
3. Run `npm run models:check`. It reads every file here and reports missing clips, missing sockets or materials, triangle and size budgets, and files with the wrong name. Fix anything marked with a cross.
4. Run `npm run dev` (open the address it prints) or `npm run build`. The browser console says how many models loaded and which failed.

Add `?nomodels` to the page address to see the original placeholders for comparison.

Send uncompressed files. The game can read Meshopt-compressed models; compression is done as a last step before release.

## Trying the wiring before the art exists

`node tools/make-stand-in.mjs boss_charon` writes a plain box with every required clip, socket and material name for that model into `tmp-models/` (git-ignored), for checking that names and folders are right. `node tools/make-stand-in.mjs all` writes all of them. Do not ship stand-ins.

## What the game does with a model

- Plays `idle` or the movement clip (`walk`, `crawl`, `fly`, `hover`, `move`, ...), scaled to the real speed so feet do not slide.
- Plays `spawn` or `intro` on arrival, `hurt` as a flinch on top of the current clip, the attack clip (`shoot`, `spit`, and so on) when it fires, `rage` when a boss changes phase, and `death` on a body that stays for a moment.
- Hit sizes, health, attack timing and AI stay in code. Bosses and elites are scaled so the model fills the game's hit circle.
- Paints `tint_main` and `tint_trim` per floor, sin or variant; `eye_glow` can turn red; `glow` pulses.
- Rotates eyes named `eye_1`, `eye_2`, ... toward the player.
- Wizard gear models are attached to the wizard's `socket_*` points when the player owns the matching item.

Not yet used: outlines (the spec says the game adds them in a shader), event times from your timing note (attacks currently fire on the code's own timing), and the wizard's `death` clip (the wizard is hidden when he falls). They are required so the models are complete, and will be wired in as the models arrive.

## Every file the game looks for

### wizard/ (1)

- `wizard.glb` - clips: idle, walk, cast, cast_book, hurt, pickup, death

### monsters/ (8 basic monsters)

- `monster_maggot.glb` - clips: idle, crawl, spawn, death
- `monster_fly.glb` - clips: fly, spawn, death
- `monster_gaper.glb` - clips: idle, walk, hurt, spawn, death
- `monster_pooter.glb` - clips: hover, shoot, spawn, death
- `monster_host.glb` - clips: closed, open, open_idle, shoot, close, spawn, death
- `monster_charger.glb` - clips: idle, walk, windup, charge, spawn, death
- `monster_fatty.glb` - clips: idle, walk, hurt, spawn, death
- `monster_tumour.glb` - clips: idle, hurt, regrow, death

### floor/ (27 floor monsters)

- `floor_limbo_shade.glb` - clips: hover, shoot, spawn, death
- `floor_gale_soul.glb` - clips: fly, spawn, death, tumble
- `floor_mud_wallower.glb` - clips: closed, open, open_idle, shoot, close, spawn, death
- `floor_weight_roller.glb` - clips: idle, walk, windup, charge, spawn, death
- `floor_purse_cleric.glb` - clips: idle, walk, hurt, spawn, death, shoot
- `floor_mud_brawler.glb` - clips: idle, walk, hurt, spawn, death, gnaw
- `floor_sullen_bubbler.glb` - clips: submerged, rise, spit, sink, death
- `floor_tomb_heretic.glb` - clips: closed, open, open_idle, shoot, close, spawn, death
- `floor_wall_demon.glb` - clips: fly, spawn, death, dive
- `floor_centaur_archer.glb` - clips: idle, trot, draw, spawn, death
- `floor_harpy.glb` - clips: fly, spawn, death, swoop
- `floor_malebranche.glb` - clips: idle, walk, hurt, spawn, death, hook
- `floor_lead_cloak.glb` - clips: idle, walk, hurt, spawn, death
- `floor_ice_head.glb` - clips: closed, open, open_idle, shoot, close, spawn, death
- `floor_frozen_betrayer.glb` - clips: idle, walk, hurt, spawn, death
- `floor_faint_face.glb` - clips: fly, spawn, death
- `floor_fame_lantern.glb` - clips: fly, spawn, death
- `floor_dancing_spark.glb` - clips: fly, spawn, death, spin
- `floor_garland_spirit.glb` - clips: fly, spawn, death
- `floor_blade_martyr.glb` - clips: idle, walk, windup, charge, spawn, death
- `floor_cross_flare.glb` - clips: spin, spawn, death
- `floor_eagle_mote.glb` - clips: fly, spawn, death, swoop
- `floor_letter_glyph.glb` - clips: hover, shoot, spawn, death
- `floor_silent_monk.glb` - clips: idle, walk, windup, charge, spawn, death
- `floor_whisper_star.glb` - clips: hover, shoot, spawn, death
- `floor_choir_ring.glb` - clips: idle, hurt, regrow, death, spin
- `floor_fallen_cherub.glb` - clips: fall, land, charge, idle, spawn, death

### elites/ (2)

- `elite_malacoda.glb` - clips: idle, hurt, rage, death, spawn, walk, hook, fan, summon, bargain
- `elite_ophan.glb` - clips: idle, hurt, rage, death, spawn, roll, shoot, ring, blink_all, summon

### bosses/ (18)

- `boss_charon.glb` - clips: idle, intro, hurt, rage, death, move, shoot, slam, summon, beat_souls
- `boss_minos.glb` - clips: idle, intro, hurt, rage, death, move, shoot, ring, slam, summon, judge, lash
- `boss_cerberus.glb` - clips: idle, intro, hurt, rage, death, move, shoot, barrage, tell, charge, stun, summon, bite
- `boss_plutus.glb` - clips: idle, intro, hurt, rage, death, move, shoot, barrage, slam, summon, shout
- `boss_phlegyas.glb` - clips: idle, intro, hurt, rage, death, move, shoot, slam, summon, torch_hurl, rant
- `boss_furies.glb` - clips: idle, intro, hurt, rage, death, move, shoot, ring, summon, claw, medusa
- `boss_minotaur.glb` - clips: idle, intro, hurt, rage, death, move, tell, charge, stun, slam, summon, gnaw
- `boss_geryon.glb` - clips: idle, intro, hurt, rage, death, move, shoot, ring, summon, dive, sting, feign
- `boss_lucifer.glb` - clips: idle, intro, hurt, rage, death, flap, shoot, barrage, ring, slam, summon
- `boss_unkept_vow.glb` - clips: idle, intro, hurt, rage, death, move, shoot, ring, summon, veil_sweep, fade
- `boss_ambitious_seraph.glb` - clips: idle, intro, hurt, rage, death, move, shoot, barrage, ring, summon, dive, preen
- `boss_loving_hunger.glb` - clips: idle, intro, hurt, rage, death, move, shoot, barrage, ring, summon, reach, embrace
- `boss_dimmed_sun.glb` - clips: idle, intro, hurt, rage, death, move, shoot, ring, barrage, summon, flare, orbit_fast
- `boss_cross_of_blades.glb` - clips: idle, intro, hurt, rage, death, move, tell, charge, stun, slam, shoot, summon, sweep, cross_flash
- `boss_eagle_of_judgement.glb` - clips: idle, intro, hurt, rage, death, move, shoot, barrage, ring, summon, dive, judge
- `boss_ladder.glb` - clips: idle, intro, hurt, rage, death, move, shoot, slam, summon, rear, climb
- `boss_saint_of_whispers.glb` - clips: idle, intro, hurt, rage, death, move, shoot, barrage, ring, summon, examine, dazzle
- `boss_empyrean_wound.glb` - clips: idle, intro, hurt, rage, death, shoot, barrage, ring, summon, widen, collapse

### gear/ (19 pieces)

- `gear_halo.glb`
- `gear_wings_small.glb`
- `gear_wings_six.glb`
- `gear_horns_small.glb`
- `gear_horns_large.glb`
- `gear_tail_devil.glb`
- `gear_eye_hat_front.glb`
- `gear_eye_hat_back.glb`
- `gear_flame_crown.glb`
- `gear_thorn_ring.glb`
- `gear_ice_crystals.glb`
- `gear_bone_collar.glb`
- `gear_coin_necklace.glb`
- `gear_coin_sack.glb`
- `gear_mask_half.glb`
- `gear_candle.glb`
- `gear_boot_wings.glb`
- `gear_cape_torn.glb`
- `gear_lantern.glb`

### props/ (3, optional)

- `heart_full.glb` - clips: idle
- `heart_half.glb` - clips: idle
- `pedestal.glb`

