# 07F.1 · Fantasy Camp audio

Open ♫ next to zoom. Each row has a volume slider and mute checkbox. The master controls all four buses. Preferences live in localStorage under `fantasy-camp.audio.v1`, independent of IndexedDB characters. Denied storage keeps preferences in memory.

## Runtime

- `src/audio/audio.ts` owns one Web Audio context per page. Phaser audio remains disabled. Pointer, touch and keyboard gestures unlock playback. The page suspends on hide and retries on return or the next gesture. Unsupported browsers play silently.
- `src/audio/game.ts` reads combat events and receipts before the view drains them. It follows committed progress, potion cooldowns, equipment, active pets and mounts. Guild, card and blacksmith callbacks report successful transactions and resolved refinement attempts. Audio never schedules simulation actions.
- `src/audio/voices.ts` contains original waveform, noise, pitch envelope and score data. All sounds are generated locally as mono 22,050 Hz float PCM. There are no external recordings, downloaded melodies, runtime codec requirements or new dependencies.
- One-shot buffers are cached by cue or family. Ordinary sounds stop admitting voices at seven, leaving three slots for important cues up to ten total. Monster reactions share two slots and a 320 ms family/event cooldown. Other cooldowns are 90 ms or 260 ms for rewards. Distance attenuates creatures. Ordinary pitch varies by ±3.4%. Ended sources disconnect.
- Native looping sources crossfade when the region changes. A chasing, attacking or wounded active boss overrides music until disengagement or defeat. Ambience stays regional. These short musical sketches repeat frequently. Use the BGM slider for extended farming.

## Cue IDs

| Source | IDs |
| --- | --- |
| Weapon | profile followed by 0 for swing or 1 for hit |
| Combat | flight, skill, combo, crit, hurt, heal, defeat |
| Monster | family followed by idle, attack, damage, death or roar |
| Inventory | drop, pickup, rare, gold, potion, equip, card |
| Progression | base, job, change, accept, complete, refine, fail, craft, hatch, evolve, mount |
| Menu | confirm, cancel |

Beginner uses punch, wood for wooden_sword and knight for iron. The newspaper slap is registered for future equipment. Knight uses a bright metal slash, warrior a low heavy swing, mage a rising projectile, priest soft chimes, clown a quick knife, craftsman a resonant hammer, hunter an elastic slingshot and pellet, cook a ringing pan. Guard is a buff. The block cue is reserved until actual blocks exist. No miss outcome exists.

Families are selected from existing species IDs independently of ART-019 frames. They include slime, rabbit, spirit, golem, dragon and beast, with chicken reserved. No monster registry edits are necessary.

| Score key | Music and ambience |
| --- | --- |
| silverhaven | Warm plucks and town birds |
| greenleaf_meadow | Bright skipping phrase, birds and breeze |
| whisperwood_forest | Soft minor harmonics, woodland calls |
| crystal_cavern | Bell partials and echoed drops |
| sunscar_desert | Close intervals, drum accents and sand wind |
| frostpeak_mountains | Piano-like decays and high wind |
| dragons_abyss | Low dissonant tones and rumble |
| boss | Fast percussion and bass over existing ambience |

## Replacing voices

Keep the IDs stable. Store future cleared masters and provenance separately. Export short PCM WAV effects to `public/audio/sfx/<id>.wav` and gapless, trimmed tracks to `public/audio/{bgm,ambient}/<score>.wav`. Those directories and a file loader are future work. Only generated AudioBuffers are supported today. For compressed alternatives feature-test decoding on Safari and check padding at the loop boundary.

Add asynchronous fetch and decodeAudioData outside the frame loop. Keep the procedural buffer until decoding succeeds. Check the current map and override before swapping, reuse the channel gains, bound decoded track memory and release superseded sources. Test offline failures, transitions, device interruptions, headphones and prolonged Auto Farm on iPhone and iPad.
