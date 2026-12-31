/**
 * @file Finds the fewest moves that solve a Blocked Up board, and every other board on the way.
 * Making one level explores hundreds of boards, so this uses bits and typed arrays for speed.
 */
import { HEART, SIZE, squaresOf, type Block } from "./rules";

/** Every arrangement you can slide a board into. */
export type Exploration = {
  /** Number of arrangements; the first is the starting board */
  count: number;
  /** Fewest moves from each arrangement to a solved one, or -1 if there's no way */
  distances: Int16Array;
  /** Block positions of one arrangement */
  positionsOf: (arrangement: number) => number[];
};

/** Boards with more arrangements than this take too long to explore */
const MAX_ARRANGEMENTS = 4000;
/** Most blocks on a board, limited by the bits in an arrangement's two keys */
const MAX_BLOCKS = 16;

/** Bits a position takes in a key */
const POSITION_BITS = 3;
/** Blocks per key: 8 positions of 3 bits fit easily in a 32-bit integer */
const BLOCKS_PER_KEY = 8;
/** The board splits into two halves of 18 squares, so each half fits in an integer */
const HALF = (SIZE * SIZE) / 2;

/** Bits for the squares a block covers, in one half of the board */
const mask = (block: Block, half: number) =>
  squaresOf(block)
    .filter((square) => Math.floor(square / HALF) === half)
    .reduce((bits, square) => bits | (1 << (square % HALF)), 0);

/**
 * Visits every arrangement reachable from `blocks`, then walks back from the solved ones
 * to measure each arrangement's fewest moves. Returns null past `limit` arrangements.
 */
export function explore(blocks: Block[], limit = MAX_ARRANGEMENTS): Exploration | null {
  if (blocks.length > MAX_BLOCKS) throw new Error(`Can't solve ${blocks.length} blocks`);
  // masks[half][block * SIZE + position]
  const masks = [0, 1].map((half) =>
    Int32Array.from({ length: blocks.length * SIZE }, (_, i) => {
      const block = blocks[Math.floor(i / SIZE)];
      const position = i % SIZE;
      return position + block.length <= SIZE ? mask({ ...block, position }, half) : 0;
    }),
  );
  const [topMasks, bottomMasks] = masks;

  // Each arrangement is a pair of keys holding block positions, three bits per block
  const keys = [new Int32Array(limit), new Int32Array(limit)];
  const [lowKeys, highKeys] = keys;
  // Hash table from keys to arrangement number plus one; 0 is an empty slot
  const tableSize = 2 ** Math.ceil(Math.log2(limit * 2 + 1));
  const table = new Int32Array(tableSize);
  let count = 0;

  /** The number of the arrangement with these keys, added if new, or -1 when over the limit */
  function numberOf(low: number, high: number): number {
    let hash = Math.imul(low ^ Math.imul(high, 0x9e3779b1), 0x85ebca6b);
    hash ^= hash >>> 15;
    let slot = hash & (tableSize - 1);
    while (table[slot]) {
      const found = table[slot] - 1;
      if (lowKeys[found] === low && highKeys[found] === high) return found;
      slot = (slot + 1) & (tableSize - 1);
    }
    if (count === limit) return -1;
    lowKeys[count] = low;
    highKeys[count] = high;
    table[slot] = ++count;
    return count - 1;
  }

  const shiftOf = (block: number) => (block % BLOCKS_PER_KEY) * POSITION_BITS;
  const positionIn = (arrangement: number, block: number) =>
    (keys[block < BLOCKS_PER_KEY ? 0 : 1][arrangement] >> shiftOf(block)) & 7;

  const startKeys = [0, 0];
  blocks.forEach(({ position }, b) => {
    startKeys[b < BLOCKS_PER_KEY ? 0 : 1] |= position << shiftOf(b);
  });
  numberOf(startKeys[0], startKeys[1]);

  // Neighbors of arrangement n are links[linkStarts[n]] up to links[linkStarts[n + 1]]
  const links: number[] = [];
  const linkStarts = [0];
  for (let current = 0; current < count; current++) {
    const low = lowKeys[current];
    const high = highKeys[current];
    let top = 0;
    let bottom = 0;
    for (let b = 0; b < blocks.length; b++) {
      const at = b * SIZE + positionIn(current, b);
      top |= topMasks[at];
      bottom |= bottomMasks[at];
    }
    for (let b = 0; b < blocks.length; b++) {
      const from = positionIn(current, b);
      const topRest = top & ~topMasks[b * SIZE + from];
      const bottomRest = bottom & ~bottomMasks[b * SIZE + from];
      const last = SIZE - blocks[b].length;
      const shift = shiftOf(b);
      for (let direction = -1; direction <= 1; direction += 2) {
        for (let to = from + direction; to >= 0 && to <= last; to += direction) {
          const at = b * SIZE + to;
          if (topMasks[at] & topRest || bottomMasks[at] & bottomRest) break;
          const change = (to - from) << shift;
          const next =
            b < BLOCKS_PER_KEY ? numberOf(low + change, high) : numberOf(low, high + change);
          if (next === -1) return null;
          links.push(next);
        }
      }
    }
    linkStarts.push(links.length);
  }

  // Every slide can be reversed, so walking back from the solved boards measures them all
  const solvedAt = SIZE - blocks[HEART].length;
  const distances = new Int16Array(count).fill(-1);
  const queue: number[] = [];
  for (let n = 0; n < count; n++) {
    if (positionIn(n, HEART) !== solvedAt) continue;
    distances[n] = 0;
    queue.push(n);
  }
  for (const n of queue) {
    for (let link = linkStarts[n]; link < linkStarts[n + 1]; link++) {
      const next = links[link];
      if (distances[next] !== -1) continue;
      distances[next] = distances[n] + 1;
      queue.push(next);
    }
  }
  return { count, distances, positionsOf: (n) => blocks.map((_, b) => positionIn(n, b)) };
}
