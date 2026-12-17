# UI design

What the interface shows, why, and the rules to keep when changing it. Screenshots of the agreed design are in `docs/screenshots/`.

| File | Shows |
|---|---|
| `desktop.png` | first view at 1440 px |
| `saved-plan-and-tooltip.png` | an opened plan, chart tooltip, table, saved plans |
| `mobile.png` | 390 px |
| `invalid-input.png` | rejected fields |
| `server-down.png` | API unreachable on load |

## How we got here

1. **Green side panel with stacked columns.** Worked, but looked like a template.
2. **Full-width staircase chart behind the headline.** Striking, but Frank rejected it: it had no value axis and read as decoration.
3. **Current:** inputs on top, answer and line chart below. Based on what established calculators show.

Do not bring back 1 or 2.

## What an investor needs to see

| Question | Element | Reason |
|---|---|---|
| How much will I have? | Large number in a sentence | The main answer, readable without the chart |
| How sure is that? | Range at ±2 points, in text and as a band | One number looks more certain than it is |
| How much is my own money? | Split bar, two figures, principal line | Separates saving from growth |
| When does compounding take over? | "กำไรสะสมแซงเงินที่ลงเองในปีที่ N" | Makes the long-term effect concrete |
| What happens each year? | Tooltip and yearly table | Exact values, and a text alternative to the chart |

References:
- [Investor.gov](https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator) lets users set a range above and below the rate.
- [Snowball Analytics](https://snowball-analytics.com/tools/calculator/compound-interest) shows a principal/contribution/interest breakdown and a tipping point.
- [Bank of England Staff Working Paper 1,196 (July 2026)](https://www.bankofengland.co.uk/-/media/boe/files/working-paper/2026/anchors-aweigh-the-effect-of-communicating-forecast-uncertainty.pdf) found that the public understands fan charts well, while single-point forecasts suggest too little uncertainty. Our band borrows the form only: it is two what-if cases, not a probability fan.

## Layout

- **Top band (green):** brand, four inputs, calculate button, assumptions.
- **Results:** summary on the left (4 parts), chart on the right (8 parts). Form, answer and chart fit in the first view at 1440 x 900.
- **Details:** yearly table on the left, saved plans on the right.
- **1000 px and below:** one column, inputs two by two. **360 px and below:** inputs stack.

## Colour

Defined in `:root` in `styles.css`.

| Variable | Value | Use |
|---|---|---|
| `--principal` | `#0c4f3d` | top band, main buttons |
| `--gold` | `#f6b93b` | calculate button and focus ring in the top band only |
| `--series-value` | `#0b8f5a` | expected value and profit |
| `--series-principal` | `#4a63d9` | money paid in |
| `--range-fill` | `#bfe3d2` | range band |
| `--ink` / `--muted` | `#08291f` / `#4a6259` | text |
| `--danger` | `#a8321c` | errors and delete |

- A series keeps its colour everywhere: chart, split bar, saved plans.
- Text never uses a series colour. A small key beside it carries the colour.
- The green/blue pair passed a colour-blindness and contrast check on white. Gold fails contrast on white, so it is not used for data.

## Type

Anuphan (self-hosted through `@fontsource-variable/anuphan`), because it covers Thai and Latin in one family. Base size 17 px, weights 400 to 700, tabular figures for amounts. The headline number shrinks through `--fit` when it has more than 9 characters.

## Chart

- One value axis starting at 0, four to six round ticks, horizontal hairlines only.
- Starts at "วันนี้" (year 0) with the lump sum.
- Drawn in real pixels from a `ResizeObserver`, so text never scales.
- End labels are placed in priority order (expected, principal, high, low), and one that would overlap is skipped. On narrow charts there are none: legend and tooltip cover them.
- Tooltip on hover, touch and arrow keys.

## States

| State | Behaviour |
|---|---|
| First load | calculates the default example straight away, so the page is never empty |
| Calculating | results dim, button reads "กำลังคำนวณ" and is disabled |
| Form edited | note asks the user to recalculate; the old chart stays |
| Invalid field | message under the field after leaving it or submitting; first bad field gets focus |
| Server down | alert by the form, typed values stay, saved plans offer "โหลดใหม่" |
| No plans | one line saying how to save the first |
| Delete | second click to confirm, in place |

## Copy

Plain spoken Thai. Buttons say what happens. Errors say what is wrong and what to do, with no apology. Always "ประมาณ" for projections, never a promise.

## Avoid

Pie charts, two value axes, gradients, shadows on every card, emoji, all-caps labels, decorative animation.
