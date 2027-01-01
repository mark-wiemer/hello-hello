/**
 * @file Every piece of user-facing text in Katherine's Arcade, in one place for quick review.
 * Includes visible text, screen reader labels, and announcements.
 * Source citations live in `credits.ts` because they quote other people's titles.
 */
export const copy = {
  activity: {
    empty: "No moves yet",
    heading: "Activity",
    redid: (description: string) => `Redid: ${description}`,
    redo: "Redo",
    undid: (description: string) => `Undid: ${description}`,
    undo: "Undo",
    undoneEntry: (description: string) => `${description}, undone`,
  },
  app: {
    backToArcade: "Back to Katherine's Arcade",
    backToSiteGames: "Games - markwiemer.com",
    errorPrefix: "Something went wrong: ",
    gamesHeading: "Games",
    installBody:
      'Add this site to your home screen to play offline. On Android, open the browser menu and use "add to home screen" (or similar). On iPhone, use "share," then "add to Home Screen."',
    installHeading: "Play offline",
    loading: "Loading your game",
    noGames: "No games available right now, check again later.",
    prototypeBody: "Katherine's Arcade may have bugs. A feedback form is coming soon!",
    prototypeTitle: "Early prototype",
    /** The only description of the arcade, here and on the "games" page */
    tagline: "Quick games without any strings attached!",
    title: "Katherine's Arcade",
  },
  credits: {
    heading: "Credits",
    intro: "Katherine's Arcade builds on these sources.",
  },
  armyCapture: {
    againstRobot: "Play the robot",
    backToGame: "Continue last game",
    board: "Army Capture board",
    chooseMode: "Choose how to play",
    description: "Hide your army, then capture the other side's flag.",
    glossary: {
      heading: "Glossary",
      terms: [
        { definition: "An attack on a piece. It shows both pieces to everyone.", term: "battle" },
        {
          definition: "A piece that never moves. Only a miner survives attacking it.",
          term: "bomb",
        },
        {
          definition: "The piece you protect. You lose when the other side captures it.",
          term: "flag",
        },
        { definition: "One of the two 2 by 2 areas no piece can enter or cross.", term: "lake" },
        {
          definition: "Any piece with the number 3. Only a miner can defuse a bomb.",
          term: "miner",
        },
        { definition: "A piece's number. The higher rank wins a battle.", term: "rank" },
        { definition: "The computer player.", term: "robot" },
        { definition: "A piece that moves any distance in a straight line.", term: "scout" },
        { definition: "Where you place your pieces before the game starts.", term: "setup" },
        { definition: "The lowest rank. It beats the marshal when the spy attacks.", term: "spy" },
      ],
    },
    handoff: (side: string) => `Pass the device to ${side}`,
    help: "Select one of your pieces, then a marked square. During setup, select two of your pieces to swap them. Use arrow keys to move around the board.",
    howToPlay: {
      heading: "How to play",
      steps: [
        'Each side has 40 pieces. Swap pieces to arrange your army, then use "ready".',
        "Red moves first. On your turn, move one piece one square up, down, left, or right. A scout can go farther.",
        "Move onto an enemy piece to attack. The lower rank leaves the board; equal ranks both leave.",
        "The miner (number 3) is the only piece that can defuse a bomb. A spy that attacks the marshal wins.",
        "You can't move between the same two squares three turns in a row.",
        "Capture the flag, or leave the other side with no move, to win.",
      ],
    },
    log: {
      battle: (
        side: string,
        attacker: string,
        defender: string,
        result: "attacker" | "defender" | "neither",
      ) => {
        const outcome = { attacker: "won", defender: "lost", neither: "tied, both left" }[result];
        return `${side} ${attacker} attacked ${defender} and ${outcome}`;
      },
      moved: (side: string, from: string, to: string) => `${side} moved ${from} to ${to}`,
      ready: (side: string) => `${side} is ready`,
      swapped: (side: string, from: string, to: string) => `${side} swapped ${from} and ${to}`,
    },
    newGame: "New game",
    pieces: {
      bomb: "Bomb",
      captain: "Captain",
      colonel: "Colonel",
      flag: "Flag",
      general: "General",
      lieutenant: "Lieutenant",
      major: "Major",
      marshal: "Marshal",
      miner: "Miner",
      scout: "Scout",
      sergeant: "Sergeant",
      spy: "Spy",
    },
    ready: "Ready",
    show: "Show my pieces",
    sides: { blue: "Blue", red: "Red" },
    square: {
      empty: "empty",
      hidden: (side: string) => `${side} hidden piece`,
      lake: "lake",
      piece: (side: string, piece: string, rank: number) =>
        rank ? `${side} ${piece}, rank ${rank}` : `${side} ${piece}`,
      target: "you can move here",
    },
    status: {
      draw: "Draw: neither side can move",
      over: (side: string) => `${side} won`,
      setup: (side: string) => `${side}: arrange your pieces`,
      turn: (side: string) => `${side}'s turn`,
    },
    title: "Army Capture",
    twoPlayers: "2 players",
  },
  blockedUp: {
    backToGame: "Continue last level",
    /** Names of blocks inside a sentence or label */
    block: {
      heart: "heart block",
      lettered: (letter: string) => `block ${letter}`,
    },
    board: "Blocked Up board",
    chooseDifficulty: "Choose a difficulty",
    description: "Slide the wooden blocks aside to free the heart block.",
    difficulties: {
      beginner: "Beginner",
      easy: "Easy",
      expert: "Expert",
      grandmaster: "Grandmaster",
      hard: "Hard",
      master: "Master",
      medium: "Medium",
      tricky: "Tricky",
    },
    directions: { down: "down", left: "left", right: "right", up: "up" },
    glossary: {
      heading: "Glossary",
      terms: [
        {
          definition: "A wooden piece that slides along its length, never sideways.",
          term: "block",
        },
        { definition: "The 6 by 6 tray that holds the blocks.", term: "board" },
        { definition: "The gap in the right side of the board.", term: "exit" },
        { definition: "The red block. Slide it to the exit to win.", term: "heart block" },
        { definition: "One puzzle. Each difficulty has endless levels.", term: "level" },
        {
          definition:
            "Sliding one block any distance. Sliding the same block again right away is still the same move.",
          term: "move",
        },
      ],
    },
    help: "Drag a block, or select it and then select a marked square. With a keyboard, use Tab to pick a block and arrow keys to slide it. Use Ctrl+Z to undo and Ctrl+Y to redo.",
    howToPlay: {
      heading: "How to play",
      steps: [
        "Slide blocks along their length to clear a path. Blocks can't turn, jump, or leave the board.",
        "Bring the red heart block to the exit on the right to win.",
        "Harder difficulties need more moves.",
      ],
    },
    level: (difficulty: string, level: number) => `${difficulty}, level ${level}`,
    levelNumber: (level: number) => `Level ${level}`,
    log: {
      restarted: "Started over",
      slid: (block: string, direction: string, distance: number) =>
        `Moved ${block} ${direction} ${distance}`,
    },
    making: "Making your level",
    moves: (moves: number) => `Moves: ${moves}`,
    newGame: "New game",
    nextLevel: "Next level",
    /** Where a block sits, e.g. "row 3, columns 1 to 2" */
    place: {
      horizontal: (row: number, first: number, last: number) =>
        `row ${row}, columns ${first} to ${last}`,
      vertical: (column: number, first: number, last: number) =>
        `column ${column}, rows ${first} to ${last}`,
    },
    restart: "Start over",
    slide: (block: string, direction: string, distance: number) =>
      `Slide ${block} ${direction} ${distance}`,
    title: "Blocked Up",
    won: (moves: number) => `You did it in ${moves} moves!`,
  },
  packingParadise: {
    best: (best: number) => `Best: ${best}`,
    board: "Packing Paradise pool",
    description: "Pack rocks into tide pools and let the tide carry them away.",
    glossary: {
      heading: "Glossary",
      terms: [
        { definition: "The three rocks you can pack next.", term: "hand" },
        {
          definition: "What a rock is made of: sandstone, slate, or quartz.",
          term: "mineral",
        },
        { definition: "Put a rock from your hand into the pool.", term: "pack" },
        { definition: "The board. Each pool has its own shape.", term: "pool" },
        { definition: "A piece that covers 1 to 5 spaces. Rocks never break.", term: "rock" },
        {
          definition: "Carries away every rock that touches a full row or column.",
          term: "tide",
        },
        { definition: "Swap a rock in your hand for a new one.", term: "toss" },
      ],
    },
    hand: "Your hand",
    handRock: (rock: string, spaces: number) =>
      `${rock}, ${spaces === 1 ? "1 space" : `${spaces} spaces`}`,
    help: "Drag a rock into the pool, or select it and then select a space. Select it again to turn it. With a keyboard, use arrow keys to move around the pool, Enter to pack, and R to turn. Use Ctrl+Z to undo and Ctrl+Y to redo.",
    howToPlay: {
      heading: "How to play",
      steps: [
        "Pack any of the three rocks in your hand. A new rock takes its place right away.",
        "Fill a whole row or column of the pool to bring in the tide. It carries away every rock that touches that line, even the parts outside it.",
        "Carry away enough rocks to move on to the next pool and earn a toss.",
        "Touch a rock of the same mineral for 5 extra points.",
        "The game ends when none of your rocks fit and you have no tosses left.",
      ],
    },
    level: (pool: number, carried: number, goal: number) =>
      `Pool ${pool}: ${carried} of ${goal} rocks carried away`,
    log: {
      finishedPool: (packed: string, pool: number) => `${packed}. On to pool ${pool}!`,
      packed: (rock: string, row: number, column: number) =>
        `Packed ${rock} at row ${row}, column ${column}`,
      tide: (packed: string, rocks: number) =>
        `${packed}. The tide carried away ${rocks === 1 ? "1 rock" : `${rocks} rocks`}`,
      tossed: (rock: string) => `Tossed ${rock}`,
      turned: (rock: string) => `Turned ${rock}`,
    },
    minerals: { quartz: "quartz", sandstone: "sandstone", slate: "slate" },
    newGame: "New game",
    noFit: "That rock doesn't fit there",
    over: (score: number) => `Game over. You scored ${score}`,
    rock: (mineral: string, shape: string) => `${mineral} ${shape}`,
    score: (score: number) => `Score: ${score}`,
    shapes: {
      boulder: "boulder",
      corner: "corner",
      crag: "crag",
      hook: "hook",
      ledge: "ledge",
      pebble: "pebble",
      ridge: "ridge",
      slab: "slab",
      step: "step",
    },
    space: (row: number, column: number, rock: string | null) =>
      `Row ${row}, column ${column}, ${rock ?? "empty"}`,
    stuck: 'None of your rocks fit. Select one and use "toss".',
    title: "Packing Paradise",
    toss: (left: number) => `Toss (${left} left)`,
    turn: "Turn",
  },
  sudoku: {
    backToGame: "Continue last puzzle",
    board: "Sudoku board",
    /** Cell labels read value first, then position, e.g. "5, given, box 1, row 1, column 1". */
    cell: {
      box: (box: number) => `box ${box}`,
      column: (column: number) => `column ${column}`,
      conflict: "conflict",
      empty: "Empty",
      given: "given",
      notes: (digits: string) => `notes ${digits}`,
      row: (row: number) => `row ${row}`,
    },
    chooseDifficulty: "Choose a difficulty",
    description: "Fill the grid so every row, column, and box has 1 through 9.",
    difficulties: { easy: "Easy", hard: "Hard", medium: "Medium" },
    enterDigit: (digit: number) => `Enter ${digit}`,
    erase: "Erase",
    /**
     * Words the page, its code, and its tests all use for the same things,
     * so players and developers share one vocabulary. Sorted by term.
     */
    glossary: {
      heading: "Glossary",
      terms: [
        { definition: "The 9 by 9 grid of cells you fill in.", term: "board" },
        { definition: "One of the nine 3 by 3 squares outlined on the board.", term: "box" },
        { definition: "One square on the board that holds a digit or notes.", term: "cell" },
        {
          definition: "A digit that repeats in its row, column, or box. Conflicts show in red.",
          term: "conflict",
        },
        { definition: "A digit that comes with the puzzle. You can't change it.", term: "given" },
        { definition: "The 1 to 9 buttons beside the board.", term: "keypad" },
        {
          definition: "Small digits you jot in a cell to track what could go there.",
          term: "notes",
        },
        {
          definition: 'A button that turns something on or off, like "Notes: On".',
          term: "switch",
        },
      ],
    },
    help: "Use arrow keys to move, 1 to 9 to fill a cell, 0 or Backspace to erase, and N to toggle notes mode. Use Ctrl+Z to undo and Ctrl+Y to redo.",
    /** Activity log entries; `cell` is copy.sudoku.log.position(...). */
    log: {
      addedNote: (digit: number, cell: string) => `Added note ${digit} in ${cell}`,
      erased: (cell: string) => `Erased ${cell}`,
      placed: (digit: number, cell: string) => `Placed ${digit} in ${cell}`,
      position: (row: number, column: number) => `row ${row}, column ${column}`,
      removedNote: (digit: number, cell: string) => `Removed note ${digit} in ${cell}`,
    },
    newGame: "New game",
    noteDigit: (digit: number) => `Note ${digit}`,
    notes: "Notes",
    notesOff: "Notes: Off",
    notesOn: "Notes: On",
    settings: {
      heading: "Options",
      highlightMatches: "Highlight matching digits",
      showConflicts: "Show conflicts",
    },
    title: "Sudoku",
    won: "You did it!",
  },
  fiveDice: {
    againstRobot: "Play the robot",
    backToGame: "Continue last game",
    columns: { lower: "Lower", upper: "Upper" },
    bankedRolls: "Banked rolls",
    bankRule: "Bank rolls: unused rolls carry over to your later turns",
    chooseMode: "Choose how to play",
    description: "Roll five dice and fill your score card, solo, with friends, or against a robot.",
    dice: "Dice",
    die: (position: number, value: number) => `Die ${position}: ${value}`,
    dieBlank: (position: number) => `Die ${position}: not rolled`,
    glossary: {
      heading: "Glossary",
      terms: [
        { definition: "An unused roll saved for a later turn.", term: "banked roll" },
        { definition: "One of the 13 rows you can score, used once each.", term: "category" },
        { definition: "A die you keep while you roll the others.", term: "held" },
        {
          definition:
            "An extra five of a kind after you fill that category. Its upper category comes first; if filled, any open lower category scores in full.",
          term: "joker",
        },
        { definition: "The seven categories for combinations of dice.", term: "lower section" },
        { definition: "The computer player.", term: "robot" },
        { definition: "A table of each player's points.", term: "score card" },
        {
          definition:
            "An optional rule. After a five of a kind, the dice merge into one super die. A match earns 150 points.",
          term: "super five of a kind",
        },
        {
          definition: "Ones through sixes. Reach 63 points there for a 35 point bonus.",
          term: "upper section",
        },
        {
          definition: "Your points in the upper section so far, before the bonus.",
          term: "upper sum",
        },
      ],
    },
    help: 'Use "roll" up to three times each turn. Select dice to hold them; held dice move left when you roll. Then select points in your column to score. Use Ctrl+Z to undo and Ctrl+Y to redo.',
    log: {
      held: (player: string, value: number) => `${player} held a ${value}`,
      released: (player: string, value: number) => `${player} released a ${value}`,
      rolled: (player: string, dice: string) => `${player} rolled ${dice}`,
      superDie: (value: number, matched: boolean) =>
        matched ? `Super die ${value}: 150 points!` : `Super die ${value}: no match`,
      scored: (player: string, points: number, category: string) =>
        `${player} scored ${points} in ${category}`,
    },
    names: {
      chance: "Chance",
      fives: "Fives",
      fourOfAKind: "Four of a kind",
      fours: "Fours",
      fullHouse: "Full house",
      largeStraight: "Large straight",
      ones: "Ones",
      sixes: "Sixes",
      smallStraight: "Small straight",
      threeOfAKind: "Three of a kind",
      threes: "Threes",
      twos: "Twos",
      fiveOfAKind: "Five of a kind",
    },
    howToPlay: {
      heading: "How to play",
      steps: [
        'Each game has 13 turns. On your turn, use "roll" up to three times.',
        "Between rolls, select the dice you want to keep. The others roll again.",
        "Then select the points for one row in your score card. You use each row once, even if it scores 0.",
        "Upper rows add up the matching number. Reach 63 there for 35 extra points.",
        "Lower rows score combinations: three or four of a kind add all dice, full house 25, small straight (four in a row) 30, large straight (five in a row) 40, five of a kind (all five match) 50, chance adds all dice.",
        "Optional rules: bank rolls saves the rolls you don't use. Super five of a kind rolls one bonus die after a five of a kind, and a match earns 150.",
        "Each extra five of a kind after a 50 earns 100 points. The highest total wins.",
      ],
    },
    nameLabel: (number: number) => `Player ${number} name`,
    namesHeading: "Names (optional)",
    newGame: "New game",
    player: (number: number) => `Player ${number}`,
    players: (count: number) => (count === 1 ? "Solo" : `${count} players`),
    roll: (left: number) => `Roll (${left} left)`,
    robot: "Robot",
    scoreAction: (points: number, category: string) => `Score ${points} in ${category}`,
    scoreCard: "Score card",
    sections: { lower: "Lower section", upper: "Upper section" },
    status: {
      over: (winners: string, total: number) => `${winners} won with ${total}`,
      soloOver: (total: number) => `Game over. You scored ${total}`,
      turn: (player: string) => `${player}'s turn`,
      yourTurn: "Your turn",
    },
    superRule: "Super five of a kind: a bonus die after each five of a kind",
    title: "Five Dice",
    totals: {
      bonus: "Upper bonus",
      bonusNote: (points: number) => `${points} points`,
      total: "Total",
      upper: "Upper sum",
      upperNote: (threshold: number) => `${threshold}+ for bonus`,
      superBonus: "Super bonus",
      fiveOfAKindBonus: "Five of a kind bonus",
    },
    you: "You",
  },
};
