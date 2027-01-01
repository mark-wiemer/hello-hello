/**
 * @file Draws rocks as SVG markup, one unit per space.
 * packing-paradise.css colors each mineral; each also has its own marks, so color is never the only cue.
 */
import { rockSpaces, type Mineral, type Rock, type Space } from "./rules";

/** Gap between a rock and the edge of its spaces */
const INSET = 0.07;
/** Smallest corner chip, and how much bigger others get */
const CHIP = 0.16;
const CHIP_RANGE = 0.16;

/** A repeatable number in [0, 1), so a rock keeps its chips each time it is drawn */
function chipNoise(row: number, column: number, corner: number): number {
  const wave = Math.sin(row * 12.9898 + column * 78.233 + corner * 37.719) * 43758.5453;
  return wave - Math.floor(wave);
}

const points = (list: [number, number][]) =>
  list.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");

/** One space of a rock: a square with four uneven chipped corners */
function chunk({ column: x, row: y }: Space): string {
  const chip = (corner: number) => INSET + CHIP + CHIP_RANGE * chipNoise(y, x, corner);
  const [near, far] = [INSET, 1 - INSET];
  const outline: [number, number][] = [
    [x + chip(0), y + near],
    [x + 1 - chip(1), y + near],
    [x + far, y + chip(2)],
    [x + far, y + 1 - chip(3)],
    [x + 1 - chip(4), y + far],
    [x + chip(5), y + far],
    [x + near, y + 1 - chip(6)],
    [x + near, y + chip(7)],
  ];
  return `<polygon points="${points(outline)}"/>`;
}

const block = (x: number, y: number, width: number, height: number) =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}"/>`;

/** Fills the gaps between a rock's spaces */
function joints(spaces: Space[]): string {
  const has = (row: number, column: number) =>
    spaces.some((other) => other.row === row && other.column === column);
  const thick = 1 - 2 * INSET;
  return spaces
    .map(({ column: x, row: y }) => {
      const right = has(y, x + 1);
      const below = has(y + 1, x);
      return [
        right ? block(x + 0.5, y + INSET, 1, thick) : "",
        below ? block(x + INSET, y + 0.5, thick, 1) : "",
        right && below && has(y + 1, x + 1) ? block(x + 0.5, y + 0.5, 1, 1) : "",
      ].join("");
    })
    .join("");
}

/** Marks inside one space: layers in sandstone, cracks in slate, crystals in quartz */
const MARKS: Record<Mineral, string> = {
  quartz: '<path d="M.3 .62l.12-.3.14.28zM.56 .72l.1-.22.12.24z"/>',
  sandstone: '<path d="M.24 .42q.14-.1.27 0t.25 0M.24 .64q.14-.1.27 0t.25 0"/>',
  slate: '<path d="M.3 .28l.18.2-.06.16.2.14M.48 .48l.22-.1"/>',
};

/** SVG markup for a rock with its top left corner at the origin. */
export function rockArt(rock: Rock): string {
  const spaces = rockSpaces(rock);
  const body = spaces.map(chunk).join("") + joints(spaces);
  const marks = spaces
    .map(
      ({ column, row }) => `<g transform="translate(${column} ${row})">${MARKS[rock.mineral]}</g>`,
    )
    .join("");
  return (
    `<g class="packing-paradise-rock" data-mineral="${rock.mineral}">` +
    `<g class="packing-paradise-rock__edge">${body}</g>` +
    `<g class="packing-paradise-rock__face">${body}</g>` +
    `<g class="packing-paradise-rock__marks">${marks}</g></g>`
  );
}
