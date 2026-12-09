/**
 * @file Every piece of user-facing text in Katherine's Arcade, in one place for quick review.
 * Includes visible text, screen reader labels and announcements.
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
      'Add this site to your home screen to play offline. On Android, open the browser menu and use "add to home screen" (or similar). On iPhone, use Safari, "share," then "add to Home Screen."',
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
};
