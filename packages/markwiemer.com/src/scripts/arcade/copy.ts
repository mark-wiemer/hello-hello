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
    /** The arcade style picker; names match `ARCADE_STYLES` in `style.ts`. */
    style: {
      label: "Style",
      names: { "bubble-gum": "Bubble Gum", default: "Default" },
    },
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
          definition: 'The colors the arcade wears, like "Default" or pink "Bubble Gum".',
          term: "style",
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
};
