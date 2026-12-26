import { createWriteStream, existsSync } from 'node:fs'
import { copyFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import PDFDocument from 'pdfkit'

const rootDir = path.dirname(fileURLToPath(import.meta.url))
const docsDir = path.resolve(rootDir, '../docs')
const shotDir = path.join(docsDir, 'screenshots')
const outFile = path.join(docsDir, 'Momentum_User_Guide.pdf')
const publicFile = path.resolve(rootDir, '../public/Momentum_User_Guide.pdf')

const sections = [
  { id: 'intro', title: '1. Introduction to Momentum' },
  { id: 'dashboard', title: '2. Dashboard overview' },
  { id: 'tasks', title: '3. Task management' },
  { id: 'views', title: '4. Today, Week and Month views' },
  { id: 'create', title: '5. Creating and editing tasks' },
  { id: 'advanced', title: '6. Advanced task options' },
  { id: 'recurring', title: '7. Recurring tasks and scheduling examples' },
  { id: 'timer', title: '8. Starting, pausing, resuming and stopping the focus timer' },
  { id: 'sessions', title: '9. Understanding saved work sessions and tracked time' },
  { id: 'goals', title: '10. Goals and Projects' },
  { id: 'habits', title: '11. Habit Tracker' },
  { id: 'journal', title: '12. Daily Journal' },
  { id: 'reminders', title: '13. Remember / Reminders' },
  { id: 'calendar', title: '14. Calendar' },
  { id: 'analytics', title: '15. Analytics and productivity reports' },
  { id: 'backup', title: '16. Backup and restore' },
  { id: 'offline', title: '17. Offline and PWA functionality' },
  { id: 'settings', title: '18. Settings and customization' },
  { id: 'workflow', title: '19. Practical daily workflow examples' },
]

const accent = '#0f766e'
const muted = '#4d635e'
const text = '#12211e'

function heading(doc, title) {
  doc.moveDown(0.6)
  doc.font('Helvetica-Bold').fontSize(16).fillColor(accent).text(title)
  doc.moveDown(0.35)
  doc.font('Helvetica').fontSize(11).fillColor(text)
}

function body(doc, content) {
  doc.font('Helvetica').fontSize(11).fillColor(text).text(content, { lineGap: 3 })
  doc.moveDown(0.45)
}

function bullets(doc, items) {
  for (const item of items) {
    doc.font('Helvetica').fontSize(11).fillColor(text).text(`•  ${item}`, {
      indent: 8,
      lineGap: 2,
    })
  }
  doc.moveDown(0.45)
}

function steps(doc, items) {
  items.forEach((item, index) => {
    doc.font('Helvetica').fontSize(11).fillColor(text).text(`${index + 1}. ${item}`, {
      indent: 8,
      lineGap: 2,
    })
  })
  doc.moveDown(0.45)
}

function note(doc, content) {
  doc.font('Helvetica-Oblique').fontSize(10).fillColor(muted).text(content, { lineGap: 2 })
  doc.moveDown(0.5)
}

function screenshot(doc, name, caption) {
  const file = path.join(shotDir, `${name}.png`)
  if (!existsSync(file)) return
  const maxWidth = 480
  const maxHeight = 250
  const captionHeight = 28
  if (doc.y + maxHeight + captionHeight > doc.page.height - 72) {
    doc.addPage()
  }
  const imageY = doc.y
  doc.image(file, 56, imageY, { fit: [maxWidth, maxHeight], align: 'center' })
  doc.y = imageY + maxHeight + 8
  doc.font('Helvetica-Oblique').fontSize(9).fillColor(muted).text(caption, {
    align: 'center',
  })
  doc.moveDown(0.5)
  doc.font('Helvetica').fontSize(11).fillColor(text)
}

await mkdir(docsDir, { recursive: true })

const doc = new PDFDocument({
  size: 'A4',
  margins: { top: 64, bottom: 64, left: 56, right: 56 },
  bufferPages: true,
  info: {
    Title: 'Momentum User Guide',
    Author: 'Momentum',
    Subject: 'How to use the Momentum offline productivity app',
  },
})

const stream = createWriteStream(outFile)
doc.pipe(stream)

const tocPages = new Map()

doc.rect(0, 0, doc.page.width, doc.page.height).fill('#0b1211')
doc.fillColor('#2dd4bf').font('Helvetica').fontSize(12).text('OFFLINE PRODUCTIVITY', 56, 180)
doc.fillColor('#eef6f4').font('Helvetica-Bold').fontSize(36).text('Momentum', 56, 210)
doc.font('Helvetica').fontSize(20).text('User Guide', 56, 258)
doc.fillColor('#9bb0aa').fontSize(12).text(
  'A practical guide to tasks, recurring schedules,\nthe focus timer, habits, notes, backup, and offline use.',
  56,
  310,
  { lineGap: 4 },
)
doc.fillColor('#9bb0aa').fontSize(11).text('Version matching the implemented application', 56, 700)
doc.fillColor('#9bb0aa').text('December 2026', 56, 718)

doc.addPage()
doc.fillColor(accent).font('Helvetica-Bold').fontSize(20).text('Contents')
doc.moveDown(0.8)
const tocRows = sections.map((section) => {
  const y = doc.y
  doc.font('Helvetica').fontSize(11).fillColor(text).text(section.title, 56, y, {
    width: 430,
  })
  doc.moveDown(0.45)
  return { id: section.id, y }
})

function startSection(id) {
  doc.addPage()
  tocPages.set(id, doc.bufferedPageRange().start + doc.bufferedPageRange().count - 1)
}

startSection('intro')
heading(doc, '1. Introduction to Momentum')
body(
  doc,
  'Momentum is an offline-first personal productivity app. Tasks, habits, notes, timer sessions, and settings stay in IndexedDB on this device. There is no account and no server copy of your data.',
)
body(
  doc,
  'Use Momentum to plan today’s work, keep a weekly and monthly overview, track habits, write notes, and measure focus time. The app installs as a Progressive Web App and continues to work after the first load when the network is unavailable.',
)
body(doc, 'This guide describes only the features that exist in the current application.')

startSection('dashboard')
heading(doc, '2. Dashboard overview')
body(
  doc,
  'The Dashboard is the home screen. It greets you, shows today’s date, and summarizes live data from local storage.',
)
bullets(doc, [
  'Today, Completed, Pending, and Completion percentage for today’s tasks.',
  'Today’s high-priority tasks, with links into the task editor.',
  'Upcoming deadlines in the next 7 days.',
  'Habit completion for today.',
])
steps(doc, [
  'Open Momentum. The Dashboard loads automatically.',
  'Read the four summary numbers first.',
  'Open a priority task or deadline from the lists.',
  'Use the sidebar on desktop, or the bottom bar on a phone, to move to Tasks, Calendar, Habits, or More.',
])
screenshot(doc, 'dashboard', 'Dashboard with live local metrics.')

startSection('tasks')
heading(doc, '3. Task management')
body(
  doc,
  'Tasks are the core of Momentum. Each task can have a title, optional description, due date and time, priority, category, status, estimate, scheduled date, subtasks, and a focus timer.',
)
body(doc, 'Statuses are pending, completed, and archived. Priorities are low, medium, and high.')
steps(doc, [
  'Open Tasks. The page is titled My Tasks and defaults to the Today view.',
  'Search with the Search tasks field. Search looks across stored tasks.',
  'Tick a task to complete or reopen it.',
  'Open a task title to edit details, subtasks, recurrence, and the timer panel.',
  'Use New task to create work.',
])
note(
  doc,
  'Kanban boards, task dependencies, urgent priority, and a dedicated trash view are not implemented in this version.',
)

startSection('views')
heading(doc, '4. Today, Week and Month views')
body(
  doc,
  'The Tasks page has a simple switcher: Today, Week, and Month. Today is the default whenever you start a new browser session. If you switch to Week or Month, that choice is remembered while you stay in the current session.',
)
heading(doc, 'Today')
bullets(doc, [
  'Shows tasks scheduled for today, due today, and pending work with no date.',
  'Overdue tasks appear in a separate Overdue section.',
  'Completed tasks stay in a collapsible Completed section.',
  'Each card shows priority, duration when estimated, due time when present, and a timer action.',
  'A progress bar reports how many of today’s items are complete.',
])
heading(doc, 'Week')
bullets(doc, [
  'Shows Monday through Sunday for the current week.',
  'Each day shows a task count. Today is highlighted.',
  'Use Previous and Next to move between weeks.',
  'Select a day to see that day’s tasks.',
])
heading(doc, 'Month')
bullets(doc, [
  'Shows a monthly calendar.',
  'Pending and completed indicators appear on dates that have tasks, including recurring occurrences.',
  'Select a date to list that day’s tasks.',
  'Use Previous and Next to change months.',
])
screenshot(doc, 'tasks-today', 'Today view with progress, open tasks, and completed work.')
screenshot(doc, 'tasks-week', 'Week view with Monday-to-Sunday counts.')
screenshot(doc, 'tasks-month', 'Month view with task indicators.')
screenshot(doc, 'tasks-today-mobile', 'Today view on a phone-sized screen.')

startSection('create')
heading(doc, '5. Creating and editing tasks')
steps(doc, [
  'From Tasks, choose New task.',
  'Enter a title. Description is optional.',
  'Set a due date and time if the work has a deadline.',
  'Choose priority and, if useful, a category such as Work, Personal, or Health.',
  'Choose Save task. Cancel returns to the task list.',
  'To edit, open the task, change fields, and choose Save task.',
  'Delete uses a confirmation dialog. Recurring tasks also ask which occurrences to remove.',
])
body(
  doc,
  'If you save a task without a scheduled date, Momentum places it on today so it appears in Today’s tasks. If you set a due date, that local date is used for scheduling when no scheduled date is given.',
)
body(
  doc,
  'On the edit screen you can add subtasks, start the focus timer, and add manual minutes. Repeat settings appear only while creating a new task.',
)
screenshot(doc, 'task-create', 'The default create form keeps recurrence out of the way.')
screenshot(doc, 'task-create-mobile', 'The create form on a phone, with full-width fields.')

startSection('advanced')
heading(doc, '6. Advanced task options')
body(
  doc,
  'Advanced options is collapsed by default. Open it when you need scheduling details that are used less often.',
)
bullets(doc, [
  'Status: pending, completed, or archived.',
  'Estimated duration in minutes.',
  'Scheduled date for calendar placement.',
  'Repeat, on new tasks only: Never, Daily, Weekly, Selected days, Every N days, Monthly, or Custom.',
])
body(
  doc,
  'Repeat is available only when creating a task. Editing an existing task does not show recurrence configuration. Repeat fields appear only after you choose a repeating option:',
)
bullets(doc, [
  'Weekly or Selected days: weekday selectors.',
  'Every N days: an interval field.',
  'Monthly: day of month, or a weekday pattern such as the first Monday.',
  'Custom: interval plus days or weeks.',
  'All repeating tasks can set a start date and timezone. Ends is Never, On date, or After occurrences. Only one end condition can be selected.',
])
screenshot(doc, 'task-advanced', 'Advanced options expanded with Every N days selected.')

startSection('recurring')
heading(doc, '7. Recurring tasks and scheduling examples')
body(
  doc,
  'A repeating task creates a series and separate occurrences. Completing today’s occurrence does not complete future occurrences. Set Repeat while creating the task. After the task exists, recurrence options and series details are not shown on the edit screen. Task cards show a small repeat mark instead of the full recurrence rule.',
)
body(doc, 'Examples:')
bullets(doc, [
  'Daily: Exercise, Repeat Daily. A new occurrence appears each day.',
  'Weekly: Team review every Monday. Choose Weekly and select Mon.',
  'Selected days: Study DSA on Monday, Wednesday, and Friday.',
  'Every N days: Water plants every 3 days.',
  'Monthly: Pay rent on day 1, or on the last Friday of the month.',
  'End conditions: choose Ends, then either an end date such as 30 June or a maximum such as 12 occurrences.',
])
steps(doc, [
  'Create a task and open Advanced options.',
  'Set Repeat to the pattern you need and fill only the fields that appear.',
  'Save the task. Momentum generates nearby occurrences, including a short catch-up window.',
  'Complete the occurrence you are working on. Future occurrences stay pending.',
  'Edit an existing occurrence to change only that task. Repeat settings stay as they were created.',
])

startSection('timer')
heading(doc, '8. Starting, pausing, resuming and stopping the focus timer')
body(
  doc,
  'The timer records focus time for one task at a time. Elapsed time is calculated from stored timestamps, so it continues across page changes and refresh. A visual clock only redraws the display.',
)
steps(doc, [
  'On Today’s tasks, use the play control on a card, or open the task and choose Start timer.',
  'A compact timer appears. On desktop it floats at the bottom-right. On a phone it sits above the bottom navigation.',
  'Choose Pause to freeze elapsed time. The clock stays at the saved time.',
  'Choose Resume to continue today’s session for the current task from the saved time.',
  'Choose Stop to save the current task time and hide the floating timer. Open the task and choose Resume to continue.',
  'Starting a timer on another task pauses the previous task and starts the new one. Momentum does not ask you to stop the current timer first.',
  'Choose Reset only when you want today’s clock for the current task to return to 00:00:00.',
  'When the date changes, yesterday’s timer is saved to history and is not shown or carried into the new day.',
])
body(
  doc,
  'Click the compact timer to expand it. The panel shows the current task, elapsed focus time, session start time, pause or resume, stop, reset, today’s total focus time, and recent work sessions. Full screen opens a larger clock. Zoom out returns to the expanded panel. Minimize collapses the timer. Opening Calendar, Habits, Dashboard, or another primary tab also collapses an expanded or fullscreen timer.',
)
body(
  doc,
  'If a task is deleted while its timer is still running, Momentum saves the session and clears the stopwatch so a new timer can start.',
)
screenshot(doc, 'timer-compact', 'Compact floating timer while a session is active.')
screenshot(doc, 'timer-expanded', 'Expanded timer panel with session details.')

startSection('sessions')
heading(doc, '9. Understanding saved work sessions and tracked time')
body(
  doc,
  'Each task keeps its stopwatch time in IndexedDB. Stopping a timer saves that task’s elapsed time without resetting it. Manual entries on the task editor append extra minutes without replacing history.',
)
bullets(doc, [
  'Each session stores start time, stop time, duration, and whether it came from the timer or a manual entry.',
  'The task editor lists work sessions for that task.',
  'Analytics uses stored sessions for focus totals and time by task or category.',
  'Reset clears today’s clock for the selected task after confirmation. Other tasks and previous days keep their saved time.',
])
body(
  doc,
  'Example: start Backend development, pause, then start another task. Backend development keeps its saved time. Open it again and Resume to continue. Reset is required to clear that clock.',
)

startSection('goals')
heading(doc, '10. Goals and Projects')
note(
  doc,
  'Not implemented yet. Goals, projects, milestones, and goal progress are planned. This version has no Goals screen and no project assignment on tasks.',
)
body(
  doc,
  'Until that module ships, group related work with categories and keep the outcome in the task title or description. Do not expect a Goals item in navigation.',
)

startSection('habits')
heading(doc, '11. Habit Tracker')
body(
  doc,
  'Habits track daily or weekly routines. Completions are stored per local date. Streaks use the stored history and are not rewritten when you edit a habit.',
)
steps(doc, [
  'Open Habits.',
  'Enter a habit name, optional description, and daily or weekly frequency.',
  'For weekly habits, set how many days per week count as success.',
  'Choose Add habit.',
  'Choose Mark complete when you finish the habit today.',
  'Open the habit to see the current streak, edit details, review history, or archive it.',
])
body(
  doc,
  'Daily streaks count consecutive completed days backward from today. If today is still open, yesterday can keep the streak alive. Weekly streaks count consecutive weeks that met the target.',
)
screenshot(doc, 'habits', 'Habit list with completion actions.')

startSection('journal')
heading(doc, '12. Daily Journal')
note(
  doc,
  'Not implemented yet. There is no date-based journal with tags or pinned entries.',
)
body(
  doc,
  'Notes are available instead. Notes are undated records with a title, content, search, and an optional linked task. They are not journal entries.',
)
steps(doc, [
  'Open Notes from the desktop sidebar, or from More on a phone.',
  'Choose New note, add a title and content, and optionally link a task.',
  'Save the note, then search from the Notes list.',
])
screenshot(doc, 'notes', 'Notes list used for undated writing.')

startSection('reminders')
heading(doc, '13. Remember / Reminders')
note(
  doc,
  'Not implemented yet. There is no Remember module, reminder list, or browser notification setting in this version.',
)
body(
  doc,
  'Use task due dates and the Calendar to keep deadlines visible. Closed-app reminder delivery is also outside the current product scope.',
)

startSection('calendar')
heading(doc, '14. Calendar')
body(
  doc,
  'Calendar shows scheduled tasks in Day, Week, and Month views. Recurring occurrences appear on their occurrence dates.',
)
steps(doc, [
  'Open Calendar.',
  'Switch between Day, Week, and Month.',
  'Use Previous and Next to move the selected period.',
  'Select a date to list that day’s tasks, then open a task to edit it.',
])
screenshot(doc, 'calendar', 'Calendar with scheduled tasks.')

startSection('analytics')
heading(doc, '15. Analytics and productivity reports')
body(doc, 'Analytics reads stored tasks, habits, and timer sessions. It does not invent sample data.')
bullets(doc, [
  'Pending and overdue task counts.',
  'Focus minutes today and this week.',
  'Completed, missed, and skipped recurring occurrences.',
  'Daily completion rate, weekly completion trends, and tasks completed over time.',
  'Daily focus time, time by task, time by category, estimate versus actual duration, and habit consistency.',
])
steps(doc, [
  'Open Analytics from the desktop sidebar or More.',
  'Read the summary cards first, then the charts.',
  'Use the lists to see which tasks consumed focus time.',
])
note(
  doc,
  'Date-range filters, project time, goal progress, and activity heatmaps are not implemented yet.',
)
screenshot(doc, 'analytics', 'Analytics reports built from local records.')

startSection('backup')
heading(doc, '16. Backup and restore')
body(
  doc,
  'Settings can export a JSON backup of tasks, categories, habits, habit logs, notes, subtasks, recurring series, and timer sessions. Version 2 backups include the newer stores. Version 1 backups can still be imported and are migrated on read.',
)
steps(doc, [
  'Open Settings.',
  'Choose Export JSON and save the downloaded file somewhere safe.',
  'To restore, choose Import JSON and select a backup file.',
  'Confirm the replacement. Import replaces the current local records on this device.',
])
note(doc, 'Clearing browser site data deletes IndexedDB. Export a backup first if you need the records.')

startSection('offline')
heading(doc, '17. Offline and PWA functionality')
body(
  doc,
  'After the first successful load, Momentum can run offline. The service worker caches the application shell. Your records remain in IndexedDB and are not copied into the cache.',
)
steps(doc, [
  'Open the deployed HTTPS site, or the local preview build.',
  'Install the app from the browser install prompt or menu when offered.',
  'Create a task, then reload. The task should still be present.',
  'Turn off the network, reload, and confirm the shell and local data still open.',
])
body(
  doc,
  'Refreshing routes such as /tasks is supported by the static host rewrite rules. User data is never stored on Vercel or Netlify.',
)

startSection('settings')
heading(doc, '18. Settings and customization')
bullets(doc, [
  'Theme: Light, Dark, or System. The preference stays on this device.',
  'Help: open this guide from Help or Settings and download the PDF.',
  'Data: export or import a JSON backup.',
])
steps(doc, [
  'Open Settings from the desktop sidebar, or from More on a phone.',
  'Choose a theme.',
  'Choose Download user guide to save this PDF.',
  'Export a backup before changing devices or clearing site data.',
])
note(doc, 'Notification opt-in is not implemented because reminders are not implemented yet.')
screenshot(doc, 'settings', 'Settings with theme, help, and backup controls.')
screenshot(doc, 'help', 'Help page with the user guide download.')

startSection('workflow')
heading(doc, '19. Practical daily workflow examples')
heading(doc, 'Morning plan')
steps(doc, [
  'Open Tasks. Confirm Today is selected.',
  'Review Overdue, then Today’s tasks.',
  'Create any missing work with New task. Add an estimate in Advanced options if you want duration on the card.',
  'Start the timer on the first focus task.',
])
heading(doc, 'Study block')
steps(doc, [
  'Create “DSA practice” with a 45 minute estimate.',
  'Start the timer from the task card.',
  'Pause if you are interrupted. Resume when you return.',
  'Stop. Confirm the saved time on the task editor, then Resume if you continue later.',
])
heading(doc, 'Recurring exercise')
steps(doc, [
  'Create “Exercise”, open Advanced options, set Repeat to Daily, and save.',
  'Complete today’s occurrence only. Tomorrow’s occurrence remains pending.',
  'Use Month view to confirm later dates show the recurring indicator.',
])
heading(doc, 'End of day')
steps(doc, [
  'Mark remaining finished tasks complete and collapse or review Completed.',
  'Mark habits complete.',
  'Open Analytics to see completion and focus time.',
  'Export a JSON backup if you changed a lot of data.',
])

const range = doc.bufferedPageRange()
for (let i = 0; i < range.count; i += 1) {
  doc.switchToPage(range.start + i)
  if (i === 0) continue
  const bottomMargin = doc.page.margins.bottom
  doc.page.margins.bottom = 0
  doc.font('Helvetica').fontSize(9).fillColor(muted)
  doc.text('Momentum User Guide', 56, 32, { lineBreak: false })
  doc.text(String(i + 1), doc.page.width - 80, doc.page.height - 36, {
    lineBreak: false,
  })
  doc.page.margins.bottom = bottomMargin
}

doc.switchToPage(1)
for (const row of tocRows) {
  const pageNumber = (tocPages.get(row.id) ?? 0) + 1
  doc.font('Helvetica').fontSize(11).fillColor(muted)
  doc.text(String(pageNumber), 56, row.y, {
    width: doc.page.width - 112,
    align: 'right',
    lineBreak: false,
  })
}

doc.end()

await new Promise((resolve, reject) => {
  stream.on('finish', resolve)
  stream.on('error', reject)
})

await copyFile(outFile, publicFile)
console.log(`Wrote ${outFile}`)
console.log(`Copied ${publicFile}`)
