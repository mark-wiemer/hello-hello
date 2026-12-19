export const todoCopy = {
  errorPrefix: "Something went wrong: ",
  pageTitle: "Todo",
  description: "A straightforward app designed for recurring tasks. Enjoy!",
  sandboxNotice: {
    label: "In sandbox mode",
    exitButton: "Exit sandbox mode",
  },
  reorderHelp:
    'Use the "move up" and "move down" buttons or drag the grip on the left of a task row to reorder it.',
  ready: {
    sectionLabel: "Ready tasks",
    regionLabel: "Ready tasks table",
    caption: "Tasks ready to work on",
  },
  loading: "Loading tasks",
  toolbar: {
    newTask: "New task",
  },
  hidden: {
    showButton: "Show hidden tasks",
    hideButton: "Hide hidden tasks",
    heading: "Hidden tasks",
    regionLabel: "Hidden tasks table",
    caption: "Tasks snoozed or recently completed",
  },
  backup: {
    heading: "Move tasks between browsers",
    description:
      "Export tasks to a JSON file, then import that file on another browser or device. Importing replaces your current tasks. Sandbox tasks are not included.",
    exportButton: "Export tasks",
    importLabel: "Import tasks from file",
    filename: "todo-tasks-{date}.json",
  },
  sandbox: {
    heading: "Sandbox mode",
    description: "Sandbox tasks and simulated time are separate from your tasks.",
    enterButton: "Enter sandbox mode",
    simulateNextDayButton: "Simulate next day",
    resetButton: "Reset sandbox",
  },
  form: {
    newTaskHeading: "New task",
    editTaskHeading: "Edit task",
    closeButton: "Close",
    closeDialogAria: "Close task dialog",
    titleLabel: "Title",
    titleHelp: "Up to 60 characters.",
    characterCount: "{count} / {max}",
    recurrenceLegend: "Recurrence",
    every: "Every",
    intervalLabel: "Number of intervals",
    intervalGroupLabel: "Adjust recurrence interval",
    intervalIncreaseAria: "Increase recurrence interval",
    intervalDecreaseAria: "Decrease recurrence interval",
    unitLabel: "Recurrence unit",
    cancelButton: "Cancel",
    saveButton: "Save task",
  },
  units: {
    days: "days",
    weeks: "weeks",
    months: "months",
  },
  deleteDialog: {
    heading: "Delete task?",
    cancelButton: "Cancel",
    confirmButton: "Delete task",
  },
  importDialog: {
    heading: "Import tasks?",
    cancelButton: "Cancel import",
    confirmButton: "Replace tasks",
  },
  table: {
    activeHeaders: {
      reorder: "Reorder",
      complete: "Complete",
      task: "Task",
      recurrence: "Recurrence",
      actions: "Actions",
    },
    hiddenHeaders: {
      task: "Task",
      recurrence: "Recurrence",
      showsAgain: "Shows again",
      status: "Status",
      actions: "Actions",
    },
    actions: {
      snooze: "Snooze",
      markIncomplete: "Mark incomplete",
      unsnooze: "Unsnooze",
      edit: "Edit",
      delete: "Delete",
    },
    status: {
      completed: "Completed",
      snoozed: "Snoozed",
    },
  },
  manual: {
    summary: "Manual",
    tasksHeading: "Tasks and recurrence",
    tasksIntro:
      'Choose "new task", enter a title, and set how often the task should recur: every 1-99 days, weeks, or months. Use "edit" to change a task\'s title or recurrence. Use "delete" to remove the task permanently after confirmation.',
    tasksCompletion:
      'Check the box in the "complete" column left of the task title to finish a task. It moves to "hidden" until its recurrence is due again, calculated from the date you completed it. It returns at midnight on its due date. Snoozing does not change that schedule. For a monthly recurrence completed on the 29th, 30th, or 31st, the task returns on the 28th of the target month.',
    organizingHeading: "Organizing tasks",
    organizingIntro:
      'The tasks table shows items that are ready to work on. Use "snooze" to hide a task until tomorrow. Use "show hidden tasks" to see completed or snoozed items and when they will return. A completed task has the "mark incomplete" action, and a snoozed task has the "unsnooze" action to bring it back right away.',
    organizingReorder:
      'Use the "move up" or "move down" buttons to reorder tasks. Alternatively, drag the grip on the left of a task row to reorder it; a line marks where it will land.',
    sandboxHeading: "Sandbox testing",
    sandboxIntro:
      'Sandbox mode uses a separate task list, so you can experiment without changing your tasks. Use "simulate next day" to advance the sandbox date by one day. Use "reset sandbox" to return the sandbox date to today and mark every sandbox task incomplete. Use "exit sandbox mode" to return to your non-sandbox tasks.',
    savingHeading: "Saving your tasks",
    savingIntro:
      'Tasks are saved in this browser on this device and do not sync to other devices. Clearing this site\'s browser data may remove your saved tasks. Use "export tasks" to download a backup of your tasks as a file. You can share this file with yourself across devices. Then use "import tasks from file" on another device to copy the task list to that device. Importing replaces your tasks. Sandbox tasks are separate and are not exported or affected by import.',
  },
  glossary: {
    summary: "Glossary",
    complete: "Complete",
    completeDefinition:
      'Check the box in the "complete" column left of the task title to mark a task complete. This hides the task until it\'s ready again, based on its recurrence.',
    hidden: "Hidden",
    hiddenDefinition: `A hidden task is not shown by default, but can be viewed by using "show hidden tasks". That button appears just below the "new task" button if at least one task is hidden`,
    recurrence: "Recurrence",
    recurrenceDefinition:
      "Once a task is complete, hide it for this long. Can be set between 1-99 days, weeks, or months.",
    ready: "Ready",
    readyDefinition: "A task is ready when it's due today and not completed or snoozed.",
    snooze: "Snooze",
    snoozeDefinition: "Hide a task until midnight.",
    task: "Task",
    taskDefinition: "A todo item with a title and recurrence.",
    title: "Title",
    titleDefinition: "The name of a task.",
  },
  footer: {
    seeAlso: "See also",
    linkText: "Miscellaneous - markwiemer.com",
  },
  status: {
    noTasksReady: "No tasks are ready right now.",
    noTasksYet: "No tasks yet. Add one to get started.",
    taskCountSingular: "{count} task",
    taskCountPlural: "{count} tasks",
    updatedTask: 'Updated "{title}".',
    addedTask: 'Added "{title}".',
    deletedTask: 'Deleted "{title}".',
    deletedTaskDne: "Task did not exist.",
    exported: "Exported {taskCount}.", // taskCount == "1 task", "2 tasks", etc.
    imported: "Imported {taskCount}.",
    importedInSandbox: "Imported {taskCount}. Exit sandbox mode to view them.",
    importedWithDueTaskError: "Imported {taskCount}, but a due task could not be updated.",
    importContains:
      "This file contains {taskCount} and will replace your current tasks. Sandbox tasks will not be changed. This cannot be undone.",
    importFileUnreadable: "The selected file could not be read.",
    chooseValidImport: "Choose a valid task backup before importing.",
    taskOrderUpdated: "Task order updated.",
    completed: 'Completed "{title}". It will return {date}.',
    snoozed: 'Snoozed "{title}" until {date}.',
    markedIncomplete: 'Marked "{title}" incomplete.',
    unsnoozed: 'Unsnoozed "{title}".',
    expirySaveError: "A task is ready, but its updated state could not be saved.",
    readyCount: "{taskCount} ready to work on.",
    sandboxEnabled: "Sandbox mode enabled. Your tasks are unchanged.",
    sandboxDisabled: "Sandbox mode disabled. Showing your tasks.",
    sandboxDateAdvanced: "Sandbox date advanced to {date}.{readyCount}",
    sandboxReadyCount: " {taskCount} ready.",
    sandboxDate: "Sandbox date: {date}",
    sandboxReset: "Sandbox reset. The date is back to today and all tasks are incomplete.",
  },
  aria: {
    completeTask: "Complete task: {title}",
    snoozeTask: "Snooze until tomorrow: {title}",
    markIncompleteTask: "Mark incomplete: {title}",
    unsnoozeTask: "Unsnooze task: {title}",
    editTask: "Edit task: {title}",
    deleteTask: "Delete task: {title}",
    moveTask: "Move {direction}: {title}",
    directionUp: "up",
    directionDown: "down",
  },
  validation: {
    interval: "Enter a whole number from 1 to 99.",
    title: "Enter a task title.",
    recurrence: "Choose a whole number from 1 to 99 and a recurrence unit.",
    deleteConfirmation: 'Delete "{title}"? This cannot be undone.',
  },
  recurrence: {
    daily: "Daily",
    weekly: "Weekly",
    monthly: "Monthly",
    every: "Every {interval} {unit}",
    rangeError: "Recurrence must be 1-99 days, weeks, or months.",
  },
  storage: {
    loadError:
      "Couldn't load saved tasks. Browser storage may be unavailable or contain invalid data.",
    saveError: "Could not save changes.",
    invalidBackup: "This file is not a valid or supported todo task backup.",
    sandboxModeRestoreError: "Could not restore sandbox mode from this tab.",
    sandboxDateRestoreError: "Could not restore sandbox date. It is using the current date.",
    sandboxModeSaveError: "Could not save sandbox mode.",
    sandboxDateSaveError: "Could not save sandbox date.",
  },
  sync: {
    loggedOut: "Log in again to sync tasks. Your changes stay on this device until then.",
    failed: "Couldn't sync tasks. Your changes stay on this device and sync will retry.",
  },
};

export function fillTodoCopy(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => String(values[key] ?? _match));
}
