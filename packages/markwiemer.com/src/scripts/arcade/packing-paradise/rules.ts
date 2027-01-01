/** @file Packing Paradise rules: pools, rocks, where a rock fits, and what the tide carries away. */

/** A space on the board, or an offset from a rock's top left corner */
export type Space = { column: number; row: number };

export const MINERALS = ["sandstone", "slate", "quartz"] as const;
export type Mineral = (typeof MINERALS)[number];

const space = (row: number, column: number): Space => ({ column, row });

/** Every rock shape before turning, with how often it washes up compared to the others. */
export const SHAPES = {
  boulder: { spaces: [space(0, 0), space(0, 1), space(1, 0), space(1, 1)], weight: 4 },
  corner: { spaces: [space(0, 0), space(1, 0), space(1, 1)], weight: 2 },
  crag: {
    spaces: [space(0, 0), space(1, 0), space(1, 1), space(2, 0), space(2, 1)],
    weight: 4,
  },
  hook: { spaces: [space(0, 0), space(1, 0), space(2, 0), space(2, 1)], weight: 4 },
  ledge: { spaces: [space(0, 0), space(0, 1), space(0, 2)], weight: 2 },
  pebble: { spaces: [space(0, 0)], weight: 1 },
  ridge: { spaces: [space(0, 1), space(1, 0), space(1, 1), space(1, 2)], weight: 4 },
  slab: { spaces: [space(0, 0), space(0, 1)], weight: 1 },
  step: { spaces: [space(0, 0), space(1, 0), space(1, 1), space(2, 1)], weight: 4 },
} as const satisfies Record<string, { spaces: Space[]; weight: number }>;
export type Shape = keyof typeof SHAPES;
export const SHAPE_NAMES = Object.keys(SHAPES) as Shape[];

/** Quarter turns that bring a rock back to where it began */
export const TURNS = 4;

/** A rock in the hand. `turns` counts clockwise quarter turns. */
export type Rock = { mineral: Mineral; shape: Shape; turns: number };
/** A rock in the pool. `row` and `column` are its top left corner. */
export type PackedRock = Rock & Space;

const POOL_SPACE = "#";

/** Tide pools in the order you visit them, then again from the first. `#` is a space. */
export const POOLS = [
  [".###..", "######", "######", "######", "..####"],
  ["..###..", "######.", "#######", "#######", "..#####", "...###."],
  ["####...", "#####..", "#######", "#######", "..#####", "...####"],
  ["..####", ".#####", "####..", "####..", "######", ".#####"],
  [".###.###", "########", "########", "#######.", "..####.."],
  ["..###..", "#######", "###.###", "###.###", "#######", "..###.."],
];

export const poolMap = (pool: number): string[] => POOLS[pool % POOLS.length];

/** Every space of a pool, left to right, then top to bottom. */
export const poolSpaces = (pool: number): Space[] =>
  poolMap(pool).flatMap((line, row) =>
    [...line].flatMap((mark, column) => (mark === POOL_SPACE ? [space(row, column)] : [])),
  );

/** The spaces a rock covers, measured from its top left corner. */
export function rockSpaces({ shape, turns }: Pick<Rock, "shape" | "turns">): Space[] {
  let spaces: readonly Space[] = SHAPES[shape].spaces;
  for (let turn = 0; turn < turns; turn++) {
    const lastRow = Math.max(...spaces.map(({ row }) => row));
    spaces = spaces.map(({ column, row }) => space(column, lastRow - row));
  }
  return [...spaces];
}

/** The spaces of the board a packed rock covers. */
export const coveredSpaces = (rock: PackedRock): Space[] =>
  rockSpaces(rock).map(({ column, row }) => space(rock.row + row, rock.column + column));

export const sameSpace = (a: Space, b: Space) => a.row === b.row && a.column === b.column;

/** The rock that covers a space, if any. */
export const rockAt = (rocks: PackedRock[], target: Space): PackedRock | undefined =>
  rocks.find((rock) => coveredSpaces(rock).some((covered) => sameSpace(covered, target)));

/** True when the rock lies inside the pool and on top of nothing. */
export const fits = (pool: number, rocks: PackedRock[], rock: PackedRock): boolean =>
  coveredSpaces(rock).every(
    (covered) =>
      poolMap(pool)[covered.row]?.[covered.column] === POOL_SPACE && !rockAt(rocks, covered),
  );

/** Where to pack a rock so it covers `target` with its middle as close as possible, or null. */
export function spotCovering(
  pool: number,
  rocks: PackedRock[],
  rock: Rock,
  target: Space,
): PackedRock | null {
  const spaces = rockSpaces(rock);
  const middle = (pick: (covered: Space) => number) => Math.max(...spaces.map(pick)) / 2;
  const middleRow = middle(({ row }) => row);
  const middleColumn = middle(({ column }) => column);
  const offCenter = ({ column, row }: Space) =>
    Math.hypot(row + middleRow - target.row, column + middleColumn - target.column);
  return (
    spaces
      .map(({ column, row }) => ({
        ...rock,
        column: target.column - column,
        row: target.row - row,
      }))
      .filter((spot) => fits(pool, rocks, spot))
      .sort((a, b) => offCenter(a) - offCenter(b))[0] ?? null
  );
}

/** True when the rock fits somewhere in the pool, turned any way. */
export const fitsAnywhere = (pool: number, rocks: PackedRock[], rock: Rock): boolean =>
  Array.from({ length: TURNS }, (_, turns) => ({ ...rock, turns })).some((turned) =>
    poolSpaces(pool).some((target) => spotCovering(pool, rocks, turned, target)),
  );

/** Rocks of the same mineral that touch this one side to side. */
export function matchingNeighbors(rocks: PackedRock[], rock: PackedRock): PackedRock[] {
  const spaces = coveredSpaces(rock);
  return rocks.filter(
    (other) =>
      other.mineral === rock.mineral &&
      coveredSpaces(other).some((a) =>
        spaces.some((b) => Math.abs(a.row - b.row) + Math.abs(a.column - b.column) === 1),
      ),
  );
}

/** Rocks the tide carries away: every whole rock that touches a full row or column. */
export function carriedRocks(pool: number, rocks: PackedRock[]): PackedRock[] {
  const all = poolSpaces(pool);
  const filled = rocks.flatMap(coveredSpaces);
  const isFilled = (target: Space) => filled.some((covered) => sameSpace(covered, target));
  const isFull = (key: keyof Space, line: number) =>
    all.filter((target) => target[key] === line).every(isFilled);
  return rocks.filter((rock) =>
    coveredSpaces(rock).some(({ column, row }) => isFull("row", row) || isFull("column", column)),
  );
}
