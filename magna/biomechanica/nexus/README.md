# PUGILATUS MAGNA XV · NEXUS

NEXUS extends CERTAMEN XIV with a renderer-only articulated pair. The authoritative gameplay rules, timer, collisions, input, character IDs, GLBs and experience/training systems are unchanged. No new discipline, score, action, damage or learning is installed. No skill is associated with a specific HUMANUM.

## Validation
Open `magna/biomechanica/nexus/index.html` through the same HTTP server as OFFICINA. Select either HUMANUM A/B, role, pose/capture, view and playback speed. Both panels use the same timeline; XIV is the unmodified ArenaAnimator, XV adds its pair correction. Reviews are stored locally and exportable as semicolon CSV. Real reference playback shows the same paired source twice; it is not an artificial before/after. The comparison is a visual engineering workbench, not an assertion of correct sport technique.

- NEX-01: 2 synchronized CMU trials, four tracks, common time and shared root origin. These are arm-pull resistance and assisted rising from an unmodelled seat, **not BJJ, wrestling or judo captures**. True sport pair recordings are still missing.
- NEX-02: per-actor capsule proxies, distances, contact residual measurements; not skin collision nor force estimation.
- NEX-03: complementary procedural standing grip slots, underhook/overhook previews. Not validated as proper sports-technique executions.
- NEX-04: closed/open guard layouts; ankle crossings and hand targets remain imperfect.
- NEX-05: half guard layout, residual intersections; needs correction.
- NEX-06: side control pose and mat-post targets; visual offset and residual overlap still present.
- NEX-07: mount/back role layouts; hands can be unreachable, particularly mount.
- NEX-08: early pass trajectory and state-driven transition, no full independent guard-pass recording.
- NEX-09: escape/reverse layout, role transition; no full captured sequences.
- NEX-10: sole, torso, knee, hand proxy floor clamps; no dynamic support force or real mass distribution.
- NEX-11: distinct procedural standing levels and progression for throw/sweep/sprawl, plus existing ground/rise transitions. No certified judo/wrestling technique.
- NEX-12: contact targets/grip finger approximation; residual reported even when unreachable.
- NEX-13: iterative interbody capsule separation; not complete. Some scenarios regress.
- NEX-14: side-by-side interactive comparison, review CSV and video generated from renderer.
- NEX-15: all eight real characters in cyclic pairs, both roles; not all 64 possible ordered pairs. No human expert validation. `qualification.csv/json` provides individual results.

The maximum horizontal displacement of the **visual pelvis** relative to the gameplay origin is reported (not a change to the authoritative collision centre). Large residuals should not be hidden. A zero floor-proxy penetration values only the samples; it is not a guarantee of animated skin geometry. The code creates no new gameplay actions. PUGNA already changes ground positions and roles according to its rules.

## Data provenance

CMU Motion Capture Database, http://mocap.cs.cmu.edu/ and http://mocap.cs.cmu.edu/search.php — capture 18_05 / 19_05 (arm pull and resistance); 22_01 / 23_01 (assisted rise). Converted BVH data: https://github.com/Shriinivas/cmubvh (Bruce Hahne conversion). CMU permits use in commercial products but prohibits direct sale of the motion data; only derived HUMANUM reference metadata and pose pack are included, not original BVH files. Source hashes are in catalog and pairs files. Each pair was recorded at 120 Hz, downsampled at 30 Hz; shared root trajectories are retained with average leg length normalization. Exact actor skin contact and floor calibration are not recoverable. Source reference playback is separate from the gameplay solver. No unlicensed sports-game animation or video was extracted.

Reproduce with existing `transitio/tools/export.py`, NEXUS `corpus/spec.json` and `tools/export-pairs.py` (Python/Numpy/Scipy) after obtaining source BVH files. Run `node --test magna/biomechanica/nexus/tests/nexus.test.mjs` with Three installed. Browser qualification harness `tests/qualify.html` exposes `qualify(id,other)`. Results are from real LOD2 GLBs, using approximate capsules, final frame per scenario; floor, bone translations and frame invariants checked across eight time steps per scenario.
