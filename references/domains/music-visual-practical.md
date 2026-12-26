# Domain Guide: Music, Visual Arts & Practical Skills

Load this file only for music theory/ear training, visual art/design, photography, cooking, crafts, clinical/physical skills, or tool-based practical domains.

## Principles for perceptual & practical skills

- **Train the ear and the eye with many cases:** Experience changes what people pick out of what they hear and see, and a review argues that teaching has neglected this (Kellman & Massey 2013). Comparing cases helps learning in general [53]. So let learners compare and classify *many* slightly different examples with immediate feedback, instead of only reading how something sounds or looks. Pair every concept with concrete perceptual discrimination (`sound`, `FIG`, `spots`, `sort`).
- **Mechanism over recipe:** Explain *why* a technique works (e.g., gluten hydration + temperature in baking; tension/resolution of leading tones in harmony; aperture vs depth-of-field geometry in photography) so the learner can troubleshoot when real conditions vary, rather than memorizing fragile rules of thumb.
- **Deliberate practice outside the browser (`TRY`):** A website cannot hear your violin intonation, taste your sauce, or inspect your weld. Treat interactive browser exercises as *perceptual and diagnostic training* (spotting errors, predicting outcomes, choosing adjustments), and pair them with structured `TRY` tasks using the learner's real instrument, kitchen, camera, or tool—asking them what to observe, modify, and measure.
- **Vary what does not matter.** In a drill of perception, change every feature that is not the point (register, timbre, timing, the instrument, the lighting), so that the learner learns the interval or the defect, not one recording of it. When the user wants daily practice, keep which pairs they confuse across days (the review does this for questions; a lab keeps it only if it saves it).
- **Anchors inside the site.** A tune, a recording or a picture that hints and feedback lean on is playable or visible in the site (a public-domain opening synthesised with the same sound, a drawing), not only named: a learner who does not know “Greensleeves” has no anchor.
- **Spell notes by letter.** A chord or an interval is spelled with the letters it needs: C minor is C, E♭, G, never C, D♯, G. Compute names from letters and steps, not from semitones alone.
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

## Sources

Their abstracts were read on 26 December 2026. `[n]` stands for entry n in the skill’s research notes, `docs/learning-science.md` in the repository. What has no source here is teaching practice or a choice of this skill, not a finding: do not present it as research.

- Kellman & Massey (2013). Perceptual learning, cognition, and expertise. ERIC ED547678 (a review by people who develop such trainings)
