# swiss-grid

A Claude skill for constructing modular grids the way Josef Müller-Brockmann did: from the line of text up. Rows are a whole number of text lines deep, so a picture starts on the first line beside it and stops on the last.

## Install

```bash
npx skills add kvisuri/ruutu-skill
```

Or copy `skills/swiss-grid` into `~/.claude/skills/`.

## Use

Ask in plain words: "Set this annual report on a grid", "This dashboard doesn't line up". The skill compares a few divisions, constructs one, places the content and checks the result.

The scripts also run alone, on Node 20 or later with no dependencies:

```bash
node skills/swiss-grid/scripts/grid.mjs --format a4 --cols 4 --rows 5 --out ./raster
```

That writes `raster.css`, `Raster.tsx`, `raster.svg` and `raster.json`. The optional audit of a rendered page needs Playwright.

## Test

```bash
node --test skills/swiss-grid/scripts/engine.test.mjs
```

## Source

swiss-grid comes from ruutu, a project by Kerkko Visuri. Ruutu is Finnish for a square, a window pane, a box to tick. The method is paraphrased from Josef Müller-Brockmann, *Grid systems in graphic design / Raster systeme für die visuelle Gestaltung* (Niggli, 1981). This project is not affiliated with the author's estate or the publisher.

## Licence

[MIT](LICENSE)
