---
name: swiss-grid
description: Construct modular grids (columns AND rows, tied to the baseline) in the Swiss tradition of Josef Müller-Brockmann, and set layouts on them. Use this whenever the user asks for a grid, raster, layout system, baseline grid, modular or Swiss/International Style layout, or asks to design or tidy a poster, page, report, slide, dashboard, landing page or app screen where alignment matters, even if they never say "grid". Also use it when a layout "feels off", "looks messy" or "doesn't line up". Outputs CSS, a typed React component, SVG and JSON.
---

# Swiss grid

A column grid settles half a layout. Pictures and text still end wherever they happen to end. This skill builds the other half: rows whose depth is a whole number of text lines, so that a picture beside a paragraph starts on its first line and stops on its last.

The arithmetic is done by a script because it has to be exact. The judgement is yours: how many fields, what goes in them, and what stays empty.

## Method

### 1. Study the job
Before any numbers, look at what exists and establish: the format, how much text there is, how many pictures and of what kinds, the typeface, and what has to be read first. Take these from the request or the existing files. Ask only if the format itself is unclear. Total the lines each block of text needs; that decides whether a field of 3 lines or 10 is useful.

Look for a unit in the content itself: a quarter of an hour, a weekday, a year, a table row, one of seven concerts. If there is one, make it a whole line or a whole column first and build the rest around it. This is often the best decision on the page.

### 2. Compare candidates
Do not take the first grid. Run two to four divisions and choose:

```bash
node scripts/grid.mjs --format desktop --compare 4x5,6x5,8x6
```

| Fields | Suits |
|---|---|
| 8 (2 × 4) | leaflets, simple pages |
| 40 (4 × 10), fields 3 lines deep | phone screens, where one field is one control |
| 20 (4 × 5) | most pages and screens |
| 32 (4 × 8) and up | many pictures, dashboards |
| as many as the content counts | calendars, schedules, charts, series (one column per day, room or year) |

Otherwise prefer the fewest fields that hold the content. Fewer sizes of picture make a calmer page. 2 columns subdivide into 4 and 8; 3 into 6 and 12.

### 3. Construct
```bash
node scripts/grid.mjs --format a4 --cols 4 --rows 5 --size 10 --lead 12 --cap 0.7 --out ./raster
```
Writes `raster.css`, `Raster.tsx`, `raster.svg`, `raster.json`. Set `--cap` to the text face's real cap height ÷ size, since field tops are cut to it, and `--display-cap` for the headline face. If you do not know them, the audit prints them as `capHeights` for any page that uses the fonts. Read the output:

- **words**: set running text on a span marked `good` (7 to 10 words a line).
- **type**: the sizes that return to the baseline. Use only these; two or three are usually enough.
- **headline**: the size at which one line fills one row and its capitals are as tall as the field.
- **note**: act on it or say why not. When a division is missed by a line or two, the note says how much margin buys it.

`--divide 59` lists the exact divisions of a line count. For how the numbers are reached, custom margins and long scrolling pages, read `references/method.md`.

### 4. Place
Every element takes whole fields, with a `col`, `row`, `w` and `h`. Plan the placement as a short list before writing markup. Then:

- **Pictures fill fields exactly**, or run to the page edge on purpose. Crop the picture to the field, never the field to the picture.
- **Text hangs from the top of a field** and is set flush left, ragged right. It may stop anywhere. It may not start anywhere.
- **Several sizes side by side** share a baseline, not a cap line: give each the class `stand` and the same `--line`. Text under a larger size needs its own item too, because the larger size leaves the baseline.
- **Captions** stand in the field next to or under their picture, at caption size.
- **Leave fields empty.** White space is a placed element. A page with every field full has no emphasis. Aim for a fifth of the fields or more left open, less for a dense tool.
- **One large contrast** does more than several small ones: a title that fills whole fields against text one line tall. Very large letters need a small negative `margin-left` so that the stem, not its side bearing, meets the column.
- **Group with space and alignment** before reaching for boxes, borders, shadows or centred text. If a panel needs a ground, the ground runs from a cap line to a baseline (class `ground`, `--lines`) and its text is inset by the same amount everywhere.
- **Charts**: one column per category, zero on a field foot or the page edge. Bar heights follow the data and are exempt from the rows.
- **Interfaces**: controls are a whole number of lines tall (2 lines = 48 px at 16/24; class `controls`). Rows in tables and lists are 1, 2 or 3 lines. Navigation takes a column or a row of fields, not an arbitrary width.

#### By kind of page
- **Hero section**: three or four things in all. One picture takes whole fields or bleeds off two or three edges, one headline is large enough to be the second picture, and one column of text hangs from a line that something else also starts on. Facts share the top line of one row. Nothing sits in a card on top of the photograph; give text its own fields, or a calm part of the picture.
- **Content-heavy site, journal, report**: use at most three picture sizes, all multiples of one field, and at most three headline sizes, one per rank. Keep every reading column the same width. Let the lead be clearly larger than all the rest. Separate sections with an empty row, not with boxes, tints and rules together. Run at least one line straight across the page that several blocks start on.
- **Invoice, report, minutes, contract, CV, spreadsheet**: these gain the most, and need the least. Remove the boxes, fills and centred titles. Put labels in one column and their text in the next, start every section on a field with one thin rule above it, set figures flush right with equal-width digits, and let one thing (the title or the total) be large. Two sizes and one accent are enough. No pictures.
- **Slide**: one raster for the whole deck. Title always in the same field, one size for reading text that can be seen from the back, and the number or the chart takes half the fields. Turn bullets into columns or rows that line up.
- **Poster, cover**: one idea at a scale that fills half the fields or more. The geometry of the picture and of the grid should be the same geometry. All small text in one or two rows.
- **Forms, calendars, dashboards, booking flows**: the raster has the least to add here, and forcing it makes them worse. Use the column edges and the line height, keep the controls' usual shape, size and grouping, and leave the composition alone. Say so if someone asks for more.

The grid must not flatten the design. Keep the project's own colour, typeface and imagery. Swiss construction does not oblige red and Helvetica.

### 5. Check
If Playwright is available, look at the plain render first, then measure:

```bash
node scripts/audit.mjs page.html --raster raster/raster.json --viewport 1440x900 --list --shot page.png --overlay overlay.png
```
It reports distinct left edges and how many sit on columns, the share of blocks that meet the raster, and text that collides. `--list` names each miss. Pictures and grounds that run off the page count as placed, and text on a small card counts with its card. It does not look inside an SVG.

Fix what is an accident and keep what is a decision. A page can score 100 and still be dull, or crowded, or wrong. The score never outranks the eye.

Finally ask whether the margins look right against the type area. If they do not, go back to step 2. Restarting is cheap here.

## Report
Tell the user the grid in one line (`4 × 5, 5 × 11 + 4 = 59 lines, text 10/12`), why that division, and anything deliberately set off the raster.
