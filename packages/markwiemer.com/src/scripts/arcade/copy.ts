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
    homeSubtitle: "Pick a game 💖",
    installBody:
      'Add this site to your home screen to play offline. On Android, open the browser menu and use "add to home screen" (or similar). On iPhone, use "share," then "add to Home Screen."',
    installHeading: "Play offline",
    loading: "Loading your game",
    noGames: "No games available right now, check again later.",
    prototypeBody: "Katherine's Arcade may have bugs. A feedback form is coming soon!",
    prototypeTitle: "Early prototype",
    title: "Katherine's Arcade",
  },
  credits: {
    heading: "Credits",
    intro: "Katherine's Arcade builds on these sources.",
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
  yahtzee: {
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
            "An extra Yahtzee after you fill that category. Its upper category comes first; if filled, any open lower category scores in full.",
          term: "joker",
        },
        { definition: "The seven categories for combinations of dice.", term: "lower section" },
        { definition: "The computer player.", term: "robot" },
        { definition: "A table of each player's points.", term: "score card" },
        {
          definition:
            "An optional rule. After a Yahtzee, the dice merge into one super die. A match earns 150 points.",
          term: "super yahtzee",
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
      yahtzee: "Yahtzee",
    },
    howToPlay: {
      heading: "How to play",
      steps: [
        'Each game has 13 turns. On your turn, use "roll" up to three times.',
        "Between rolls, select the dice you want to keep. The others roll again.",
        "Then select the points for one row in your score card. You use each row once, even if it scores 0.",
        "Upper rows add up the matching number. Reach 63 there for 35 extra points.",
        "Lower rows score combinations: three or four of a kind add all dice, full house 25, small straight (four in a row) 30, large straight (five in a row) 40, Yahtzee (all five match) 50, chance adds all dice.",
        "Optional rules: bank rolls saves the rolls you don't use. Super Yahtzee rolls one bonus die after a Yahtzee, and a match earns 150.",
        "Each extra Yahtzee after a 50 earns 100 points. The highest total wins.",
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
    superRule: "Super Yahtzee: a bonus die after each Yahtzee",
    title: "Yahtzee",
    totals: {
      bonus: "Upper bonus",
      bonusNote: (points: number) => `${points} points`,
      total: "Total",
      upper: "Upper sum",
      upperNote: (threshold: number) => `${threshold}+ for bonus`,
      superBonus: "Super bonus",
      yahtzeeBonus: "Yahtzee bonus",
    },
    you: "You",
  },
};
