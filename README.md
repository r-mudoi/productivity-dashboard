# Focus — Productivity Dashboard

A minimal, modern, **local-first** productivity dashboard. Track your **tasks, goals,
notes, and habits**, and get an **AI-assisted daily plan** that suggests what to focus on.

No build step, no backend, no accounts. It's plain HTML/CSS/JS that runs by opening a file
and deploys to **GitHub Pages** with a single `git push`.

![sections](https://img.shields.io/badge/sections-Dashboard%20·%20Tasks%20·%20Goals%20·%20Habits%20·%20Notes-4f46e5)

## Features

- **Dashboard ("Today")** — quick stats, a generated daily plan, and goal snapshots.
- **Tasks** — priority, due date, notes, completion, plus filter & sort (incl. smart priority sort).
- **Goals** — target dates and a progress bar that auto-fills from linked tasks (or set it manually).
- **Habits** — daily check-off with current/best **streaks** and a last-7-days grid.
- **Notes** — quick notes you can pin.
- **AI daily planning** — works out of the box with a built-in heuristic prioritizer;
  optionally plug in your **own Anthropic API key** for richer, Claude-generated plans.
- **Light / dark theme**, fully responsive, and **JSON export/import** for backups.

## How the "AI" works (and the key tradeoff)

GitHub Pages serves static files only — there's no server to hide a secret on. So:

- **By default** the daily plan uses a **local heuristic** (urgency from due dates,
  priority, task age, goal-linkage). No key, no network, fully private.
- **Optionally**, open **Settings → AI** and paste your **own** Anthropic API key. It's
  stored only in *your* browser's `localStorage` and sent directly from your machine to
  Anthropic. The app falls back to the heuristic plan if the call fails.

> ⚠️ **Never commit an API key to the repo.** On a public static site any embedded secret
> is visible to everyone. The "bring-your-own-key" model keeps each user's key in their own
> browser — that is the only safe shape for this kind of site.

Get a key at <https://console.anthropic.com/>.

## Run it locally

**Easiest:** just double-click `index.html` — it opens in your browser and works offline.
(This app intentionally avoids ES-module imports so `file://` works without a server.)

**Optional local server** (nice for testing the GitHub Pages setup):

```sh
# Python 3
python -m http.server 8000
# then open http://localhost:8000

# …or with Node
npx serve .
```

## Deploy to GitHub Pages

From inside this folder:

```sh
git init
git add .
git commit -m "Initial commit: Focus productivity dashboard"
git branch -M main

# Create an empty repo on GitHub first (e.g. "productivity-dashboard"), then:
git remote add origin https://github.com/<your-username>/productivity-dashboard.git
git push -u origin main
```

Then enable Pages:

1. Go to your repo on GitHub → **Settings** → **Pages**.
2. Under **Build and deployment**, set **Source** = **Deploy from a branch**.
3. Choose branch **`main`** and folder **`/ (root)`**, then **Save**.
4. Wait ~1 minute. Your site goes live at:
   `https://<your-username>.github.io/productivity-dashboard/`

No GitHub Actions or build is needed — it's static. The included `.nojekyll` file ensures
every file (including `js/`) is served as-is.

## Project structure

```
productivity-dashboard/
├── index.html        # markup shell + script tags (loaded in order)
├── styles.css        # theme (CSS variables), light/dark, responsive
├── .nojekyll         # serve files verbatim on GitHub Pages
├── js/
│   ├── store.js      # localStorage persistence + CRUD (PD.state)
│   ├── ui.js         # DOM helpers: el(), modal, toast, dates
│   ├── ai.js         # heuristic scoring + optional Claude API call
│   ├── tasks.js      # tasks view
│   ├── goals.js      # goals view
│   ├── habits.js     # habits view
│   ├── notes.js      # notes view
│   ├── dashboard.js  # "Today" home view
│   └── app.js        # boot, navigation, theme, settings
└── README.md
```

All modules attach to a single global namespace, `window.PD`. State lives in `PD.state`
and every change is persisted through `PD.store.save()`.

## Data & privacy

Your data never leaves your browser (except the optional, direct-to-Anthropic AI call you
trigger). Back it up anytime via **Settings → Data → Export JSON**.

## License

MIT — do whatever you like.
