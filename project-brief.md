# Project Brief: Ultimate Habit Tracker

## 1. What are we building?
A habit tracker and goal-setting application that helps ambitious people achieve their goals by building habits, routines, personal rules and contingency tactics.

The philosophy is simple: **Stop relying on motivation. Build systems that encourage consistency.**

## 2. Target Audience
Young and ambitious people who struggle with procrastination, consistency and following through with their goals.

## 3. MVP Features

### User Authentication
- Sign up, log in and log out.
- Personal user accounts.

### Goals
- Create, edit and delete goals.
- Add descriptions and target dates.
- Categorise goals.

### Habits
- Create, edit and delete habits.
- Link habits to specific goals.
- Set daily or weekly frequencies.
- Mark habits as completed.

### Routines
- Create routines (e.g. morning or evening routines).
- Add habits to routines.

### Personal Rules
- Create personal rules and non-negotiable standards.
- Example: No social media before completing morning tasks.

### Tactics
- Create contingency plans for dealing with procrastination and distractions.
- Example: If I don't feel motivated to code, I'll code for at least 10 minutes.

### Basic Attack
- Each user writes one **Basic Attack**: their go-to move whenever they catch themselves procrastinating, in any situation.
- Tactics are specific "if this happens, then I'll do that" plans. The Basic Attack is the default fallback for when nothing more specific applies.
- Example: "Stand up, put my phone in another room, and do the next task for 5 minutes."
- It is always visible in the app, so the user remembers it at the moment they need it.
- Users log each time they use their Basic Attack.

### Dashboard
- Display active goals.
- Show daily habits and routines.
- Track completed habits.
- Display overall progress.
- Display the user's Basic Attack prominently.

## 4. Tech Stack
- HTML
- CSS
- Vanilla JavaScript
- Supabase (authentication and database)
- Vercel (hosting and deployment)

## 5. Long-Term Vision
Future features may include:
- Habit streaks.
- Points and achievement badges.
- Leaderboards and user competition.
- Accountability partners.
- Weekly progress reports.
- AI-powered recommendations.

## 6. Development Guidelines
- Keep the application simple and user-friendly.
- Use clean, maintainable code.
- Make the interface responsive for desktop and mobile.
- Use Supabase for persistent data storage.
- Implement proper authentication and database security using Row Level Security.
- Focus on building the MVP before introducing advanced features.
- Avoid unnecessary dependencies and frameworks.

## 7. Decisions (agreed 2026-12-27, updated 2026-12-29)
- **Build order:** Functionality first. All features are built and working with minimal styling before styling, responsive design, deployment and polish.
- **Basic Attack:** One per user, editable at any time, shown on every page, with uses logged.
- **Name:** Ultimate Habit Tracker (working title).
- **Habit frequency:** Daily only for the MVP. A habit can be completed once per day.
- **Completions:** Every completion is stored as its own row, with the user's local date, so streaks and reports can be added later.
- **Goal progress:** Worked out from completions of the habits linked to the goal.
- **Goal categories:** A fixed list chosen by the app, not created by users.
- **Rules and tactics:** Users log when they break a rule and when they use a tactic (until further notice).
- **Authentication:** Email and password only to start.
- **Build setup:** Plain HTML/CSS/JS, no build tool. The Supabase client is loaded from a CDN.
- **Design:** Not decided yet.

**Important:** Do not build everything at once. Start with the project structure and core functionality, then develop each feature incrementally. Discuss the implementation before making major architectural decisions.