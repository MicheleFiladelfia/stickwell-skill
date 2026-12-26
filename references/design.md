# The look of a site

Read this once, when you give a new site its look. The engine brings the structure: reading column, spacing, contrast, both themes, phone. You bring the point of view: `css/theme.css` is the only file to edit for it.

If the `frontend-design` skill is available, read it too. Where the two differ about the lessons, this file wins: people read here for hours.

## 1. From the subject to the theme

Write four lines in the plan before you touch the file:

1. **What does this subject look like in the world?** Its instruments, maps, materials, notation. Nautical charts, a circuit board, a herbarium, court records, a score.
2. **One dominant colour** that comes from there, and the reason. Not blue because it is safe.
3. **One face for the headlines** that belongs there.
4. **The one memorable thing.** In the starter it is the line of the path: lessons are stops, they fill when they are done, and the same line runs beside each lesson and through each worked example. Keep it, or replace it with something from the subject. One is enough.

The starter comes in a Cartographic Teal-Slate palette (`--hue: 205`, `--tint: .45`, `--r: 4px`, old-style serif headings) that works out of the box, but every course should still pick a look that fits its own subject. Ask: would I have chosen the same for any other subject? If yes, choose again.

| Variable | What it does |
|---|---|
| `--hue` | the colour, 0 to 360. Accent, greys, washes and code follow it at fixed lightness, so the contrast holds for every hue |
| `--tint` | how much of it reaches the greys: 0 neutral, 1 a trace, 2 clearly |
| `--vivid` | strength of the accent: .3 sober, 1 normal, 1.2 bright |
| `--r` | corners: 0px to 4px for instruments, law, engineering; 14px neutral; 20px for children. Always with `px` |
| `--display`, `--display-weight`, `--display-track` | the headline face, its weight, its letter spacing |

Examples, to show the way of thinking and not to copy:

| Subject | Theme | Reason |
|---|---|---|
| Tides and navigation | hue 215, tint 1.5, r 4px, DIN-like face | the blue of deep water on charts, lettering of instruments |
| Contract law | hue 285, vivid .5, r 2px, old-style serif | the violet black of old ink, the page |
| Plant identification | hue 145, tint 1.5, slab face | herbarium labels |
| Music theory | hue 330, vivid .8, r 0px, high-contrast serif | engraved scores |

Avoid hues 10 to 40: they are the red of wrong answers. With a warm hue (40 to 110) keep `--tint` at .5 or below, or the page turns cream, which is the look of half the generated web.

After every change: `node <skill>/scripts/check_theme.mjs <site>`, and change the colour in `icon.svg`.

## 2. The headline face

Installed fonts load at once, work offline and tell nobody who is reading. Good stacks:

| Character | `--display` |
|---|---|
| geometric, open | `"Avenir Next",Avenir,Montserrat,Corbel,"URW Gothic",system-ui,sans-serif` |
| technical, narrow | `Bahnschrift,"DIN Alternate","Franklin Gothic Medium","Nimbus Sans Narrow",sans-serif` |
| old-style serif | `"Iowan Old Style","Palatino Linotype","URW Palladio L",P052,serif` |
| high contrast | `Didot,"Bodoni MT","Noto Serif Display","URW Palladio L",P052,serif` |
| slab | `Rockwell,"Rockwell Nova","Roboto Slab","DejaVu Serif","Sitka Small",serif` |
| sturdy, bookish | `Superclarendon,"Bookman Old Style","URW Bookman","URW Bookman L",Georgia,serif` |
| round | `ui-rounded,"Hiragino Maru Gothic ProN",Quicksand,Comfortaa,Manjari,"Arial Rounded MT Bold",sans-serif` |

Serifs want less weight (600) and less negative tracking (-.01em). Leave `--text` alone unless you have looked at a whole lesson in it, symbols included (π, ∂, ≤).

**A font of your own.** Only with a licence that allows it, stored in the site, never linked from another server:

```css
@font-face{font-family:"Name";src:url(../fonts/name.woff2) format("woff2");font-weight:400 800;font-display:swap}
```

One file, used for the headlines only, below about 60 KB.

## 3. The home page

One sentence says what people will be able to do. Then the engine shows the learning path, also to people who return: you write the names of the lessons, `short` and `SITE.map`. No statistics about the site, no list of features, no picture of a laptop.

`SITE.preview`, in `js/labs.js`, is a short film for whoever is new: it shows what the course is about. **Make it for the whole course. Never take a simulation of a lesson:** out of its lesson, with its sliders and terms, it looks like a random piece of the site.

- **It shows the thing itself**, the object or the event that people come to understand, as somebody sees it who knows no term of the course: not a chart, not boxes with words, not a list of the lessons.
- **It plays by itself in 5 to 9 seconds**, with one movement that the eye can follow, and nothing to operate. The engine adds “Pause”, the rest at the end and the still picture for people who want less motion: `still` names that moment, and it has to make sense alone.
- **It ends on the question that the course answers**, and `caption` asks it in one plain sentence. It must not settle a prediction of a lesson.
- It is an illustration: no invented numbers, no text in the drawing beyond a label or two.

Make it with lesson 1. When the last lesson is done, look again: does it still show the whole course, or only its beginning? The test: somebody who sees only the drawing and the caption says what the course teaches. The example in the starter shows the form, not an idea to copy.

The title says plainly what the site teaches (“How tides work, and how to read a tide table”), at most ten words, without the answer to a question of the lessons. Not “Welcome” or “Master X”, no slogan and no invented name: [plan.md](plan.md), section 3.

## 4. Colour with a meaning

- `--t0` to `--t7` belong to lanes and to “thing number i” in simulations. Their order is tested for colour-blind readers. Decide in the plan what each stands for, and keep it in every lesson.
- Green and red mean right and wrong, nothing else. They always come with a word or a sign.
- The accent means “you can act here” or “this is where you are”.
- **One idea, one colour.** Where a text, a formula and a drawing speak of the same parts, `{#1|true positives}` and `\\hue{1}{\\pi s}` underline the part in the colour that `TC(1)` has in the drawing. The learner finds it without a legend. Two or three parts in a lesson, each with one colour in all of it, at the places where words and drawing meet, not at every mention. Leave it out where the names are enough.
- The letters stay in ink: the lane colours are too light for text. Colour never says something alone: the part is also named, in the drawing too.
- Drawings use the variables, so that they follow the theme: `var(--ink)` for text, `var(--ink2)` for quieter text, `var(--rule)` for lines, `var(--bg2)` for areas, `var(--accent)`, `var(--t0)`. A name that does not exist (`--muted`) comes out black, also in the dark. Quieter never means `opacity` on text: it becomes too pale to read. What has a colour or a brightness of its own, an overexposed photo, the colours of a flag, litmus, keeps it in both themes: `var(--ink)` is white in the dark one, and the picture says the opposite. Give it a name of its own in `css/theme.css` (`--board-dark:#86a58c`) and use that.

## 5. What not to do

What makes a page look generated, whatever the subject: a cream background with a serif and terracotta; near-black with one acid colour; purple gradients; every piece of text in its own rounded card with the same grey shadow; a coloured bar on the left of boxes; small tracked capitals above every heading; numbers 01, 02, 03 where nothing is a sequence; emoji as icons; one word of the headline in another colour; sections that fade in as you scroll.

If one of these is right for the subject, use it on purpose and only once.

When you change more than the theme: [engine.md](engine.md), section 3.
