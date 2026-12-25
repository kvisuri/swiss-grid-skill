# How the numbers are reached

Paraphrased from the construction chapter of Josef Müller-Brockmann, *Grid systems in graphic design* (Niggli, 1981). Page numbers are the book's.

## The column of text comes first (pp. 58–59)
1. Choose size and leading. Count how many lines the page holds inside its margins. This is the draft: say 57.
2. Choose the number of field rows, say 4, with 1 empty line between them. That needs 3 empty lines: 57 − 3 = 54.
3. 54 ÷ 4 = 13.5. There are no half lines, so take 13.
4. Correct the draft: 4 × 13 + 3 = 55 lines. The two spare lines go to the bottom margin.

`lines = rows × field + (rows − 1) × gap`

An exact division exists when `rows` divides `lines + gap`. With one empty line, good line counts are therefore one less than a number with many divisors: 47, 53, 59, 71. The book lists five divisions of 59 lines (p. 67).

## Field edges
The first line touches the top of its field and the last stands on the foot (p. 58). So a field runs from a cap line to a baseline:

`field height = cap height + (field lines − 1) × leading`

The visible space between fields is slightly more than the empty line, because it also takes in the part of the line above the capitals. In CSS `text-box: trim-both cap alphabetic` does the trimming (Chrome 133+, Safari 18.2+). Without it, text sits a little low: about half of (leading − cap height). Where older browsers matter, take that off the top margin with `@supports not (text-box: trim-both cap alphabetic)`.

Trim applies to the first and last line of the *grid item*. Separate stacked paragraphs inside one item by a whole line and leave them untrimmed. Do not nest trimmed blocks.

## Mixed sizes (p. 59)
Sizes share the raster if their leading meets it after a whole number of lines. 6/6 captions: two to each 10/12 line. 20/24 titles: one to every two. The script derives equivalents.

Equal leading is not enough on its own. A 40/48 line hung from a cap line has its baseline between two text baselines, because its capitals are taller. So hang one block from the cap line, and stand a mixed row on a baseline with the class `stand`, which moves each item by the difference in cap height. Figures in some faces are shorter than capitals; align a large numeral to the field foot instead.

## Columns (pp. 30, 57)
About 7 to 10 words a line for running text. A narrow column needs smaller type to reach that count. The script assumes 6 characters a word at half an em each; condensed or wide faces shift this.

The horizontal gutter defaults to the empty line. Widen it for large type.

## Margins (p. 39)
The book asks for margins that are not too narrow and are in clear, unequal proportion. It gives no single formula. The print default here is this skill's own: inner 2, top 3, outer 4, bottom 6 lines plus the remainder. Screens default to equal sides. Override with `--margin`.

## Long and fluid pages
The columns stretch and the rows do not. Extra content continues in `grid-auto-rows` of the same field height. Give sections heights of whole pitches (`field + row gap`), and keep every vertical margin and padding a multiple of the leading. Below 640 px the CSS halves the columns.

## Solid colour (p. 101)
Text on a colour field cannot share its edge. Either the field keeps the raster and the text moves in, or the text keeps the raster and the field extends past it. Choose one for the whole piece.

## Not covered yet
Spreads with a wider inner margin. Construct one page and mirror it, or use an even number of columns so that the fold falls in a gutter, and keep text at least two gutters from it.
