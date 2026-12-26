# Domain Guide: Music, Visual Arts & Practical Skills

Load this file only for music theory/ear training, visual art/design, photography, cooking, crafts, clinical/physical skills, or tool-based practical domains.

## Evidence-based principles for perceptual & practical skills

- **Perceptual learning via contrasting cases (Gibson, Kellman):** Learners develop an "ear" or "eye" by comparing *many* slightly varied exemplars side by side and classifying them with immediate feedback, not by reading verbal descriptions of how something sounds or looks. Pair every concept with concrete perceptual discrimination (`sound`, `FIG`, `spots`, `sort`).
- **Mechanism over recipe:** Explain *why* a technique works (e.g., gluten hydration + temperature in baking; tension/resolution of leading tones in harmony; aperture vs depth-of-field geometry in photography) so the learner can troubleshoot when real conditions vary, rather than memorizing fragile rules of thumb.
- **Deliberate practice outside the browser (`TRY`):** A website cannot hear your violin intonation, taste your sauce, or inspect your weld. Treat interactive browser exercises as *perceptual and diagnostic training* (spotting errors, predicting outcomes, choosing adjustments), and pair them with structured `TRY` tasks using the learner's real instrument, kitchen, camera, or tool—asking them what to observe, modify, and measure.
- **Visual/audio first, jargon second:** Let the learner *hear* the interval or *see* the compositional imbalance before introducing the Italian/technical name.

## Mapping to Stickwell blocks

| Perceptual / practical idea | Best block(s) |
|---|---|
| Ear training, rhythm, chords, timbre, auscultation | `sound` (Web Audio synthesizer function or local audio files) + `opts` or `text` (note: `q.sound` is one stimulus per question, not per-item in `sort`) |
| Anatomy, apparatus, composition, score, schematic | `FIG` (with labels inside the drawing) + `spots` (with 4th-element spatial hint for screen readers) |
| Parameter interaction (exposure triangle, EQ/harmonics, dough hydration/temp, color harmony) | Custom visual/audio `mount(host, opts)` `LAB` where moving every control **visibly** transforms the diagram/waveform/spectrum/staff (alongside any audio) and crosses a failure threshold |
| Troubleshooting real-world defects | `TABS` ("all look plausible; each shows a different defect") + `CASES` with progressive symptoms |
| Hands-on execution with real tools/materials | `TRY` (*Predict → Do → Observe → Modify*) with observable diagnostic cues |

## What good `REAL` cases look like

- Named musical works/recordings (composer, piece, measure/section), artworks/buildings/photographs (artist, title, year), or documented craft/culinary/clinical techniques where the exact principle is heard or seen—backed by reliable references in `claims`.
