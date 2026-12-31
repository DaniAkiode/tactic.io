# Project Build Plan: Ultimate Habit Tracker

The MVP from `project-brief.md`, split into small stages that you do in order.

**How to use this plan**
- Do **one stage at a time**. Don't start the next one until the current stage's **Done when** checklist passes.
- Every stage ends with something working that you can see and test.
- Commit to git at the end of each stage, e.g. `Stage 3: goals CRUD`.

**Build order: interface and functionality first, configuration later.** The plan has three parts:
- **Part A (Stages 0–11): build the interface and make every feature work.** No accounts and no Supabase. Data is saved in the browser's own storage (`localStorage`), so there's nothing to set up. Use plain HTML with only the minimum CSS needed to be usable.
- **Part B (Stages 12–13): accounts and a real database.** Add Supabase, signup and login, and move data from the browser into Supabase.
- **Part C (Stages 14–16): look, launch and polish.** Styling, responsive design, deployment and final polish.

---

## How saving data works in Part A (and why it makes Part B easy)
Until Part B, data is saved in the browser's storage, so you can build every feature without any setup. The catch is that the data only exists in that one browser, and clearing your browser data deletes it. That's fine while building.

To make the later switch to Supabase painless, **all saving and loading goes through one file: `js/store.js`.**
- Page scripts (such as `goals.js`) never touch `localStorage` directly. They only call store functions like `getGoals()` or `createGoal(goal)`.
- Store functions are written as `async` from the start, the same way Supabase calls work. Pages already use `await`, so they won't need changing later.
- Records use the same field names the Supabase tables will have, and IDs are made with `crypto.randomUUID()`, the same ID format Supabase uses.

In Stage 13 you rewrite the insides of `store.js` to talk to Supabase instead. The pages stay the same.

---

## Assumptions (change these before the stage they affect)
I've used my suggested answers to the open questions until you say otherwise.

| Assumption | Affects |
|---|---|
| Every habit is **daily** and can be completed **once per day**. No weekly habits in the MVP. | Stages 4–5 |
| A habit links to **at most one goal**, or to no goal. | Stage 4 |
| Goal progress = linked habit completions over the **last 7 days** ÷ possible completions. Only active (not archived) habits count, and each habit only counts from the day it was created (a habit added today = 1 possible check-in, not 7). | Stage 6 |
| Fixed goal categories: Health & Fitness, Career, Education, Finance, Relationships, Mindset, Creativity, Other. | Stage 3 |
| Each user has **one** Basic Attack. They can edit it, but there is only ever one. | Stage 10 |

---

## Planned folder structure
This builds up over the stages. You don't need to create it all at once.

```
tactic.io/
├── index.html          → Dashboard
├── goals.html
├── habits.html
├── routines.html
├── rules.html
├── tactics.html
├── basic-attack.html
├── login.html          → added in Part B
├── signup.html         → added in Part B
├── css/
│   └── styles.css
├── js/
│   ├── store.js        → ALL saving and loading (browser storage now, Supabase later)
│   ├── utils.js        → shared helpers (today's local date, etc.)
│   ├── ui.js           → shared page helpers (building elements, error messages)
│   ├── habit-checkbox.js → the "done today" checkbox (Habits page + Dashboard)
│   ├── progress.js     → progress calculations (e.g. 7-day goal progress)
│   ├── log-ui.js       → note form + past entries (rule breaks, tactic uses, Basic Attack uses)
│   ├── nav.js          → shared navigation bar + Basic Attack banner
│   ├── dashboard.js
│   ├── goals.js
│   ├── habits.js
│   ├── routines.js
│   ├── rules.js
│   ├── tactics.js
│   ├── basic-attack.js
│   ├── supabase.js     → added in Part B
│   └── auth.js         → added in Part B
└── sql/                → added in Part B
    ├── 01_goals.sql
    └── ...
```

---

# Part A: Interface and functionality

## Stage 0: Setup
**Goal:** An empty project that runs in the browser. No accounts or services needed.

- [x] Install the **Live Server** extension in VS Code. JavaScript modules don't work when you open an HTML file directly from disk, so you need a local server.
- [x] Create the folders: `css/` and `js/`.
- [x] Create a placeholder `index.html` that loads a script. (Done as part of Stage 1: `index.html` loads `js/nav.js`.)
- [x] Push the repo to GitHub.

**Done when:** Opening `index.html` with Live Server shows the page with no errors in the console.

---

## Stage 1: Initial interface and navigation
**Goal:** Every page exists, you can move between them, and the layout of the app is in place. No real data yet.

- [x] `js/nav.js`: one shared navigation bar (Dashboard, Goals, Habits, Routines, Rules, Tactics, Basic Attack), added to every page by script so it lives in one place. A plain list of links is fine.
- [x] Create the pages: `index.html`, `goals.html`, `habits.html`, `routines.html`, `rules.html`, `tactics.html`, `basic-attack.html`. Each shows the nav, a page heading and placeholder sections showing where things will go (e.g. "Goal form here", "Goal list here").
- [x] Add a placeholder **Basic Attack banner** at the top of every page, built by `nav.js`, so it has its place in the layout from the start.
- [x] `css/styles.css`: only the bare minimum to be usable, e.g. spacing so sections aren't cramped.

**Done when:**
- [x] You can reach every page from the nav, and every page shows its placeholder sections and the banner.

---

## Stage 2: The data layer
**Goal:** A single place that saves and loads data, ready for every feature to use.

- [x] `js/utils.js`:
  - `getLocalDate()`: returns today's date in the user's own timezone in the format `YYYY-MM-DD`.
  - `newId()`: returns a new ID using `crypto.randomUUID()`.
- [x] `js/store.js`: helper functions that read and write a list of records in `localStorage`, one list per type of data (goals, habits, etc.). Every function is `async`. Generic functions: `getAll`, `getById`, `insert`, `update`, `remove`.
- [x] Try it out in the browser console: save a test record, reload the page, and load it back.

**Done when:**
- [x] A record saved through `store.js` is still there after a page reload.

---

## Stage 3: Goals
**Goal:** Full create / read / update / delete (CRUD) for goals.

- [x] Data in `store.js`: `getGoals()`, `createGoal()`, `updateGoal()`, `deleteGoal()`.
  - Goal fields: `id`, `title`, `description`, `category` (from the fixed list), `target_date`, `status` (active / completed / archived), `created_at`.
- [x] `goals.html` + `js/goals.js`:
  - Form to create a goal.
  - List of goals with category and target date.
  - Edit a goal (same form, pre-filled).
  - Delete with a confirmation prompt.
  - Change status (mark completed or archived).
  - Filter by category or status (optional).

**Done when:**
- [x] You can create, edit, complete, archive and delete goals, and they're still there after a reload.

---

## Stage 4: Habits
**Goal:** CRUD for daily habits, optionally linked to a goal.

- [x] Data in `store.js`: `getHabits()`, `createHabit()`, `updateHabit()`, `deleteHabit()`, `archiveHabit()`, `unarchiveHabit()`.
  - Habit fields: `id`, `goal_id` (optional), `title`, `description`, `archived_at`, `created_at`.
  - Rule to enforce in `store.js`: **deleting a goal unlinks its habits** (sets their `goal_id` to empty) rather than deleting them.
- [x] `habits.html` + `js/habits.js`:
  - Create, edit and delete habits.
  - Dropdown to link a habit to one of your goals, or to none.
  - Archive and unarchive. Archived habits are hidden by default.
- [x] Optional: on `goals.html`, show how many habits each goal has.
- [x] Shared page helpers moved into `js/ui.js`, so every page script can use them.

**Done when:**
- [x] You can create habits with and without a goal, edit them, archive them and delete them.
- [x] Deleting a goal doesn't delete its habits.

---

## Stage 5: Marking habits as completed
**Goal:** Tick off a habit for today. The app keeps a history of every day.

- [x] Data in `store.js`: `getCompletions()`, `getCompletionsForDate(date)`, `completeHabit(habitId, date)`, `uncompleteHabit(habitId, date)`.
  - Completion fields: `id`, `habit_id`, `completed_on` (a date, from `getLocalDate()`), `created_at`.
  - Rules to enforce in `store.js`: **only one completion per habit per day**, and **deleting a habit deletes its completions**.
- [x] On `habits.html`, add a checkbox next to each active habit:
  - Ticking it saves a completion for today.
  - Unticking it removes today's completion.
  - Show the correct state when the page loads.

**Done when:**
- [x] Ticking a habit, then refreshing, still shows it ticked.
- [x] Ticking the same habit twice in one day doesn't create a duplicate.
- [x] A habit ticked late at night is saved under the right day.

---

## Stage 6: Dashboard (first version)
**Goal:** One page that shows today at a glance.

- [x] `index.html` + `js/dashboard.js`:
  - A greeting and today's date.
  - **Today's habits:** all active habits with checkboxes, reusing the logic from Stage 5.
  - **Today's progress:** "4 of 6 habits done". A plain text count is fine; progress bars come in Part C.
  - **Active goals:** each goal with its category, target date and **7-day progress %** (see Assumptions).
- [x] Empty states, e.g. "No habits yet. Create your first habit →".
- [x] Checkbox logic moved into `js/habit-checkbox.js` (shared with the Habits page), and progress maths into `js/progress.js`.

**Done when:**
- [x] Ticking a habit on the dashboard updates today's progress and the matching goal's progress straight away.
- [x] With no data saved, the dashboard shows helpful empty states, not a blank page.

---

## Stage 7: Routines
**Goal:** Group habits into routines, e.g. a morning routine.

- [x] Data in `store.js`: `getRoutines()`, `getRoutineHabits()`, `createRoutine()`, `updateRoutine()`, `deleteRoutine()`, `addHabitToRoutine()`, `removeHabitFromRoutine()`, `moveHabitInRoutine()`.
  - Routine fields: `id`, `name`, `description`, `created_at`.
  - Routine-habit link fields: `routine_id`, `habit_id`, `position` (to set the order). A habit can be in more than one routine.
  - Rules to enforce in `store.js`: deleting a routine removes its links but **not** its habits, and deleting a habit removes it from every routine.
- [x] `routines.html` + `js/routines.js`:
  - Create, edit and delete routines.
  - Add and remove habits in a routine.
  - Reorder habits with up and down buttons.
- [x] Dashboard: show each routine as a group with its habits' checkboxes and "3 of 5 done".

**Done when:**
- [x] You can build a morning routine of 3+ habits in a chosen order and tick them off from the dashboard.
- [x] Deleting a routine doesn't delete its habits.

---

## Stage 8: Personal rules and logging rule breaks
**Goal:** Create rules, and record honestly when one is broken.

- [x] Data in `store.js`: CRUD for rules, plus `logRuleBreak()`, `getRuleBreaks()` and `deleteRuleBreak()`.
  - Rule fields: `id`, `title`, `description`, `created_at`.
  - Rule-break fields: `id`, `rule_id`, `broken_on` (date), `note`, `created_at`.
  - Rule to enforce in `store.js`: deleting a rule deletes its breaks.
  - Shared log helpers in `store.js` and a shared `js/log-ui.js` (note form + past entries), ready for Stages 9–10.
- [x] `rules.html` + `js/rules.js`:
  - Create, edit and delete rules.
  - An "I broke this rule" button that saves a break for today, with an optional note.
  - For each rule, show how many times it's been broken in the last 7 days and the date of the last break.
  - View or delete past breaks, in case one was logged by mistake.

**Done when:**
- [x] You can create a rule, log a break with a note, see it counted, and delete it.

---

## Stage 9: Tactics and logging tactic use
**Goal:** Create if-then plans, and record when one is used.

- [ ] Data in `store.js`: CRUD for tactics, plus `logTacticUse()`, `getTacticUses()` and `deleteTacticUse()`.
  - Tactic fields: `id`, `trigger` ("If I…"), `action` ("…then I will…"), `created_at`.
  - Tactic-use fields: `id`, `tactic_id`, `used_on` (date), `note`, `created_at`.
  - Rule to enforce in `store.js`: deleting a tactic deletes its uses.
- [ ] `tactics.html` + `js/tactics.js`:
  - Create, edit and delete tactics, shown as "**If** … **then** …".
  - An "I used this tactic" button with an optional note.
  - For each tactic, show how often it's been used and when it was last used.

**Done when:**
- [ ] You can create a tactic, log a use, see it counted, and delete it.

---

## Stage 10: Basic Attack
**Goal:** Set one go-to move for whenever you procrastinate, and keep it in front of you at all times.

A **tactic** is a specific "if this happens, then I'll do that" plan. The **Basic Attack** is the default move for when no tactic fits: "Whenever I procrastinate, I will…"

- [ ] Data in `store.js`: `getBasicAttack()`, `saveBasicAttack()` (creates it the first time, then updates the same one), `logBasicAttackUse()`, `getBasicAttackUses()` and `deleteBasicAttackUse()`.
  - Basic Attack fields: `attack` (the action itself), `why` (optional: a reminder of why it matters), `updated_at`. There is only ever **one**.
  - Use fields: `id`, `used_on` (date), `note`, `created_at`.
- [ ] `basic-attack.html` + `js/basic-attack.js`:
  - If none is set yet, show a form: "Whenever I procrastinate, I will…" plus an optional "Why".
  - If one is set, show it with an Edit button.
  - An "I used my Basic Attack" button with an optional note.
  - A count of uses in the last 7 days, plus a list of recent uses (delete one if it was logged by mistake).
- [ ] **Always visible:** make the banner from Stage 1 show the real Basic Attack on every page, with a one-click "I used it" button. If none is set, the banner says "Set your Basic Attack →" instead.
- [ ] Dashboard: show the Basic Attack near the top.

**Done when:**
- [ ] With no Basic Attack saved, you're prompted to set one, and you can set and edit it.
- [ ] Saving again updates the existing Basic Attack. There's never more than one.
- [ ] The Basic Attack appears on every page, and "I used it" logs a use from any page.

---

## Stage 11: Dashboard (final functional version)
**Goal:** Everything from the brief's Dashboard section, working together on one page.

- [ ] Add a **Rules, Tactics & Basic Attack** summary: rule breaks, tactic uses and Basic Attack uses in the last 7 days.
- [ ] Add **overall progress**: % of habit check-ins completed in the last 7 days across all habits.
- [ ] Quick access to log a rule break or tactic use from the dashboard.

**Done when:**
- [ ] The dashboard shows the Basic Attack, active goals, today's habits and routines, completed habits, overall progress, and the rules, tactics and Basic Attack summary.
- [ ] **Every feature in the brief works** (apart from accounts). Part A is complete.

---

# Part B: Accounts and database
Start these only once Part A is complete.

## Stage 12: Supabase and authentication
**Goal:** Users can sign up, log in and log out, and the app's pages are only for logged-in users.

- [ ] Create a Supabase project. Note its **Project URL** and **anon (public) key** (Settings → API).
- [ ] Create `js/supabase.js`, which loads the Supabase client from a CDN and exports it.
- [ ] In Supabase, go to Authentication → Providers and make sure Email is enabled. Decide whether new users must confirm their email first. Turning confirmation off makes testing easier.
- [ ] `signup.html`: email and password form. Show errors such as "password too short" or "email already used".
- [ ] `login.html`: email and password form. Go to the dashboard when login succeeds.
- [ ] `js/auth.js`:
  - `requireAuth()`: sends visitors who aren't logged in to `login.html`. Call it on every app page.
  - `redirectIfLoggedIn()`: sends logged-in users from the login and signup pages to the dashboard.
  - `logout()`
- [ ] Add a Logout link to the nav.

**Done when:**
- [ ] You can sign up, log out and log back in.
- [ ] Visiting any app page while logged out sends you to `login.html`.
- [ ] Refreshing the page keeps you logged in.

> Note: the anon key is meant to be public, so it's fine in your code. Your data is protected by Row Level Security (RLS), which every table gets in Stage 13. **Never** put the `service_role` key in your code.

---

## Stage 13: Move data into Supabase
**Goal:** Each user's data is stored securely in Supabase instead of the browser.

- [ ] Write the SQL files in `sql/` and run them in the Supabase SQL editor, one per feature, in this order:
  `01_goals.sql`, `02_habits.sql`, `03_habit_completions.sql`, `04_routines.sql`, `05_rules.sql`, `06_tactics.sql`, `07_basic_attack.sql`.
  - Each table uses the same fields as Part A, plus `user_id` (filled in automatically from the logged-in user).
  - The database now enforces the rules `store.js` handled by hand: one completion per habit per day, one Basic Attack per user, and what happens when something is deleted.
  - **RLS on every table**, so users can only see and change their own rows.
- [ ] Rewrite the insides of `js/store.js` to use Supabase instead of `localStorage`. The page scripts shouldn't need changes.
- [ ] Optional: a one-time "Import my data from this browser" button that uploads the `localStorage` data into the logged-in account.

**Done when:**
- [ ] Every feature from Part A works the same as before, with data saved in Supabase.
- [ ] Your data appears after logging in on a different browser.
- [ ] **RLS test:** create a second account. It can't see any of the first account's data on any page.

---

# Part C: Look, launch and polish
Start these only once Part B is complete.

## Stage 14: Styling and responsive design
**Goal:** Make the working app look good on every screen size.

- [ ] Decide the visual design (colours, fonts, overall feel).
- [ ] `css/styles.css`: colours and fonts as CSS variables, plus styles for buttons, forms, cards and lists. Mobile-first.
- [ ] Progress bars for today's progress, goal progress and overall progress.
- [ ] Make the Basic Attack banner stand out. It should be the first thing you notice.
- [ ] Navigation collapses into a menu on mobile.
- [ ] Check every page at phone, tablet and desktop widths.

**Done when:**
- [ ] Every page looks consistent and works well on phone, tablet and desktop.

---

## Stage 15: Deploy to Vercel
**Goal:** The app is live on the internet.

- [ ] Connect the GitHub repo to **Vercel** and deploy.
- [ ] In Supabase, go to Authentication → URL Configuration and add your Vercel URL.

**Done when:**
- [ ] Signup, login and every feature work on the **live Vercel URL**.

---

## Stage 16: Polish and MVP launch
**Goal:** Make it solid and pleasant to use before calling the MVP done.

- [ ] Loading states, so slow requests don't leave a blank page.
- [ ] Friendly error messages when a request fails.
- [ ] Form validation (required fields, sensible lengths).
- [ ] Basic accessibility: labels on all inputs, keyboard navigation, enough colour contrast.
- [ ] **Security check:** confirm RLS is on for every table. Supabase → Database → Advisors flags tables without it. Repeat the two-account test on every page.
- [ ] Optional: a password-reset flow.
- [ ] Optional: drag-and-drop reordering in routines.
- [ ] Final deploy.

**Done when:**
- [ ] A friend can sign up on the live URL and use every feature without help.
- [ ] No table can be read by another user.

---

## After the MVP (not now)
From the brief's long-term vision. Revisit these only once Stage 16 is done:
habit streaks → weekly progress reports → points and badges → accountability partners → leaderboards → AI recommendations.

The completion history from Stage 5 and the logs from Stages 8–10 already store the data that streaks, reports and badges will need. For example, a badge for "Used your Basic Attack 10 times".
