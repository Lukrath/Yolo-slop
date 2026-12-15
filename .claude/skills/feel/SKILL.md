---
name: feel
description: Diagnose and fix something that feels off in a game, such as weak hits, floaty jumps, sluggish controls or a cheap look. Use when feedback is about feel rather than a clear bug.
---
Find the cause before adding effects. The first answer is usually timing.

1. Restate the complaint as something measurable. "Hits feel weak" becomes: which frame does damage land on, where is the weapon on that frame, how long is the freeze, how far does the foe move?
2. Measure it by stepping time by hand (`__k.G.manual = true`, then `__k.tick(1/60)`). Write down the numbers.
3. Film it: `python3 tools/film.py <hero number>` saves every attack as a strip of frames.
4. Fix in this order: timing, then reaction (flinch, knockback, freeze), then camera, then sound, then particles.
5. Measure again and report before and after in plain words.
6. Name one or two things to try first, and ask whether it is too much, too little or still off.

Rough targets that worked in Kitebound: light weapon lands by frame 6 to 9, heavy by 20 to 32; freeze 3 frames light, 5 or more heavy.
