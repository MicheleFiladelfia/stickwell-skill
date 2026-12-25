# The look of a site

Read this when you give a new site its look, or when you change the interface. The engine brings the structure: reading column, spacing, contrast, both themes, phone. You bring the point of view: `css/theme.css` is the only file to edit for it.

If the `frontend-design` skill is available, read it too. Where the two differ about the lessons, this file wins: people read here for hours.

Contents
1. From the subject to the theme
2. The headline face
3. The home page
4. Colour with a meaning
5. What not to do
6. When you change or extend the interface

## 1. From the subject to the theme

Write four lines in the plan before you touch the file:

1. **What does this subject look like in the world?** Its instruments, maps, materials, notation. Nautical charts, a circuit board, a herbarium, court records, a score.
2. **One dominant colour** that comes from there, and the reason. Not blue because it is safe.
3. **One face for the headlines** that belongs there.
4. **The one memorable thing.** In the starter it is the line of the path: lessons are stops, they fill when they are done, and the same line runs beside each lesson and through each worked example. Keep it, or replace it with something from the subject. One is enough.

The starter comes in a plain blue on neutral greys, which stands for no subject. Then ask: would I have chosen the same for any other subject? If yes, choose again.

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

One sentence says what people will be able to do. Then comes the learning path, always, also for people who return: every lesson in order, where they are, what is done. The engine draws it; you write the names of the lessons, `short` and `SITE.map`. Above it, whoever returns finds today’s work in one button; beside the title on desktop (and right below it on smaller screens), whoever is new finds the simulation named in `SITE.heroLab`: one that shows the subject at work, in an interesting but neutral state, and that somebody understands who knows no term of the course yet. If there is none, leave it empty. Right below the learning path, `IDEAS` sits as the recurring conceptual compass for multi-lesson courses. Do not build a simulation only for this page. The one named in `heroLab` must not settle a prediction of the first lesson: leave out that control when `mount` gets `{ hero: true }`, as the example does, or use another simulation. `STEPS` and `SLIDERS` do not know `hero`: with these, leave `heroLab` empty if a control would settle it. No statistics about the site, no list of features, no picture of a laptop.

The title says plainly what the site teaches (“How tides work, and how to read a tide table”), at most ten words, without the answer to a question of the lessons. Not “Welcome” or “Master X”, no slogan and no invented name: [lesson-design.md](lesson-design.md), “Titles”.

## 4. Colour with a meaning

- `--t0` to `--t7` belong to lanes and to “thing number i” in simulations. Their order is tested for colour-blind readers. Decide in the plan what each stands for, and keep it in every lesson.
- Green and red mean right and wrong, nothing else. They always come with a word or a sign.
- The accent means “you can act here” or “this is where you are”.
- **One idea, one colour.** Where a text, a formula and a drawing speak of the same parts, `{#1|true positives}` and `\\hue{1}{\\pi s}` underline the part in the colour that `TC(1)` has in the drawing. The learner finds it without a legend. Two or three parts in a lesson, each with one colour in all of it, at the places where words and drawing meet, not at every mention. Leave it out where the names are enough.
- The letters stay in ink: the lane colours are too light for text. Colour never says something alone: the part is also named, in the drawing too.
- Drawings use the variables, so that they follow the theme: `var(--ink)` for text, `var(--ink2)` for quieter text, `var(--rule)` for lines, `var(--bg2)` for areas, `var(--accent)`, `var(--t0)`. A name that does not exist (`--muted`) comes out black, also in the dark. Quieter never means `opacity` on text: it becomes too pale to read. What has a colour or a brightness of its own, an overexposed photo, a white and a black piece, litmus, keeps it in both themes: `var(--ink)` is white in the dark one, and the picture says the opposite. Give it a name of its own in `css/theme.css` (`--board-dark:#86a58c`) and use that.

## 5. What not to do

What makes a page look generated, whatever the subject: a cream background with a serif and terracotta; near-black with one acid colour; purple gradients; every piece of text in its own rounded card with the same grey shadow; a coloured bar on the left of boxes; small tracked capitals above every heading; numbers 01, 02, 03 where nothing is a sequence; emoji as icons; one word of the headline in another colour; sections that fade in as you scroll.

If one of these is right for the subject, use it on purpose and only once.

## 6. When you change or extend the interface

The starter follows the [Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines) and Chrome’s [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance). Keep to this:

**Structure**
- Real elements: `button` acts, `a` goes somewhere, one `h1`, no skipped heading levels, `label` for every field.
- `css/style.css` is in layers (base, shell, blocks, pages, util). New blocks go into `blocks`, so that no selector has to fight.
- Colours only through variables. A pair is `var(--L,light) var(--D,dark)`: unlike `light-dark()` it also works in browsers from before mid 2024. Sizes: `--s1` to `--s6`, `clamp()` for headings.
- A filled surface asks for an answer, an outlined one is there to explore. What is only read stands on the page without a box, at the same left edge. One filled button per screen: the next step.

**Every screen**
- A block keeps its purpose on every screen. What exists to compare, to order, to relate or to show a trend still does it on a phone at a glance: the things to compare stay side by side or under each other on one edge, names and units stay in view and are said once. Breaking such a block into a list of cards loses the one thing it was for.
- In this order: let the words wrap, take less space, set it a little smaller, and at last let it scroll sideways, with its names fixed and a shadow at the edge that shows there is more (`sideways()` does it for tables and formulas).
- A control and what it changes fit on the screen together.
- On desktop, prose stays at `--txt` (around 70 characters) for reading comfort, while simulations, walkthroughs, tables, diagrams, and code expand to `--wide`/`--wide-card`. Fill that width with two parts beside each other (`.split`), not with one wide drawing: a `viewBox` 800 wide leaves letters of 5 pixels on a phone.

**Behaviour**
- Everything works with the keyboard. After an action the focus goes to what appeared. What is hidden is `inert` or `hidden`.
- A visible focus ring, targets of at least 24 pixels, 44 for the main actions, fields with letters of at least 16 pixels.
- A button stays active until it cannot work, says what it does, and an error says how to correct it, next to the field.
- Links keep their address: every page, section and case can be shared and opened in a new tab.
- Empty states say what will appear here, and offer the first step.

**Motion**
- Only as an answer to an action, or started by the learner, only `opacity`, `translate`, `scale`, below 300 milliseconds, inside `@media (prefers-reduced-motion: no-preference)`. Never `transition: all`.

**Speed and privacy**
- No framework, no fonts or scripts from other servers. Pictures with `w` and `h`, as WebP or AVIF, no wider than 1600 pixels.

Then run `browser_check.mjs` ([starter.md](starter.md), section 11), and look at the pictures yourself: it measures contrast and size, not beauty.
