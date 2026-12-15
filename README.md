# Jumbled

A modern, full-featured word scramble web game where players unscramble jumbled anagrams. Built with a **React 19 + Vite** frontend, a **Node.js + Express** backend, and a real-time **Dictionary API** engine providing unlimited vocabulary, authentic definitions, and grammatical category hints.

---

## Key Features

### Interface & Layout
- **Three-Zone Game Workspace:**
  - **Collapsible Left Mode Menu:** Select game modes, timer presets, word counts, difficulty levels, and Hardcore rules from a compact left sidebar that collapses into a slim status rail on demand.
  - **Centered Play Stage:** Features the multicolor `J U M B L E D` tile emblem title, ready-to-play lobby card, live scoreboard, scrambled letter tiles, dynamically scaled answer boxes, and round summary cards.
  - **Right-Side Hints Panel:** Positions all four hint controls and revealed clue cards beside the puzzle on desktop so players can view clues without scrolling.
- **Tactile Controls & Theme:** Styled on a `#fff5fc` background with `#048604` primary actions, paired with complementary Plum, Teal, Marigold, and Coral accents, including a full-sized **Quit Mode** button.
- **Native `<dialog>` Overlays:** Accessible Pause/Quit confirmation (which pauses active countdown clocks) and Word Tries Breakdown modals with keyboard `Esc` dismissal and scroll containment.

### Dynamic Dictionary API Engine
- **Infinite Vocabulary:** Dynamic real-time queries to the **Datamuse API** and **Free Dictionary API** (`dictionaryapi.dev`).
- **Authentic Definitions & Categories:** Real dictionary definitions and grammatical categories (e.g., `Noun • Science & Discovery`, `Adjective • Art & Culture`) are fetched and enriched dynamically for hints.
- **Self-Reference Sanitization:** Definitions are filtered and sanitized so target words, inflections, stems, and compounds are never leaked in definition clues.
- **Smart Difficulty Calibration:**
  - **Easy:** 4–6 letters (common everyday words).
  - **Medium:** 7–8 letters.
  - **Hard:** 9–12 letters.
  - **Random:** Randomized difficulty per word with difficulty badges and point multipliers.
- **Fisher-Yates Jumble Algorithm:** Generates randomized anagrams and guarantees the scrambled letters never match the solution.
- **Zero-Latency In-Memory Pool:** Pre-warms word pools in the background so words load instantaneously ($< 5\text{ ms}$), backed by a 53-word offline seed bank.

---

### Game Modes

| Mode | Rules & Mechanics |
| :--- | :--- |
| **Timed** | Countdown gameplay with selectable sub-modes: **Speed (20s)**, **Blitz (10s)**, **30s**, **60s**, or **Custom (5–300s)**. Includes speed bonuses ($\ge 50\%$ time remaining), per-submode streak tracking, configurable word goals (3–100 words), and green letter assistance on Easy and Medium difficulties. |
| **Casual** | Relaxed, untimed gameplay with no streak tracking. Wordle-style letter-position feedback (correct letters turn green in place across all difficulties). |
| **Endless** | Play continuously without word limits. Choose between **Untimed**, **1 Min**, **2 Mins**, or **Custom (10–600s)**. In timed Endless runs, each solved word adds `+5s` and each skip subtracts `-5s`. |

---

### Hardcore Modifier

Hardcore is an optional high-stakes rule set available for **Timed** and **Endless** modes:

- **Toggle Control:** Accessible directly in the left mode menu (`Hardcore Rules` switch).
- **Strict Skip Quota:** Limited to **3 skips** for the entire run.
- **Run-Scoped Hint Inventory:** Hints do **not** refresh each word. Players receive a fixed inventory for the entire run:
  - **Category Hint:** 1 use per run.
  - **Definition Hint:** 1 use per run.
  - **1st Letter Hint:** 1 use per run.
  - **Reveal Letter Hint:** 1 use per run on Easy/Medium/Random difficulty, or 2 uses per run on Hard difficulty.
- **No Letter-Position Assistance:** Green letter-position checks are disabled across all difficulties when Hardcore is active.
- **Score Bonus:** Earn `+5` bonus points for every word solved while Hardcore is active.

---

### Green Check Mark (Letter Assistance)

- **Casual Mode:** Enabled on all difficulties (Easy, Medium, Hard, Random).
- **Timed Mode (Speed, Blitz, Presets & Custom):** Enabled on **Easy** and **Medium** difficulties; disabled on **Hard** difficulty.
- **Hardcore Modifier:** Disabled on all difficulties to preserve the pure jumble challenge.

---

### Hints System

1. **Category:** Displays the part of speech and topic context (e.g., `Noun • Animals & Wildlife`).
2. **Definition:** Displays a sanitized dictionary definition without revealing the answer word.
3. **1st Letter:** Reveals, places, and locks the starting letter into the first box (index 0) for the active word.
4. **Reveal Letter:** Reveals and locks a randomly selected unrevealed or incorrect non-first letter (never overlapping with the 1st Letter box).
   - **Letter Locking & Release:** Revealed letters are locked in place (`readOnly` and `.box-locked`) so they cannot be deleted, backspaced, or overwritten during the active word. All locks automatically release when the word is solved, skipped, or timed out.
   - **Standard Play (Non-Hardcore):** Up to **2 Reveal Letter uses per word**.
   - **Hardcore Play:** Run-scoped inventory (1 use on Easy/Medium/Random difficulty; 2 uses on Hard difficulty).

---

### Performance & Tries Tracking

- **Attempt Tracking:** Records every submitted attempt per word.
- **Round Accuracy:** Calculates solve accuracy based on $\frac{\text{Correct Solves}}{\text{Total Tries}} \times 100\%$.
- **Word Tries Breakdown Dialog:** Interactive modal accessible from the round summary displaying:
  - Word index and answer in uppercase.
  - Difficulty badge.
  - Number of tries taken (with a star icon for first-try solves).
  - Outcome status (`Solved`, `Skipped`, or `Time Up`).
  - Summary footer: Total Words, Total Tries, Average Tries per Word, and Accuracy %.

---

### Controls & Accessibility
- **Pause & Quit Dialog:** Safely pauses active countdown clocks when confirming to quit a run, resuming smoothly if canceled.
- **Wordle-Style Keyboard Navigation:** Auto-advancing focus, end-of-word backspace deletion across unlocked boxes, left/right arrow navigation, paste support, and a global typing listener.
- **Custom Goals & Timers:** Adjustable target word count (3–100 words) and custom countdown durations.

---

## Project Structure

```text
Jumble-Word-Game-main/
├── client/                     # Frontend (React 19 + Vite)
│   ├── src/
│   │   ├── App.jsx             # Main game logic, state, and UI components
│   │   ├── index.css           # Layered CSS design system, responsive grid, modals
│   │   └── main.jsx            # React root entry point
│   ├── index.html              # HTML shell
│   ├── package.json            # Client dependencies & scripts
│   └── vite.config.js          # Vite build configuration & API proxy
├── server/                     # Backend (Node.js + Express)
│   ├── index.js                # Express API server & routes
│   ├── words.js                # Dictionary API client, sanitization, caching & jumble engine
│   └── package.json            # Server dependencies & scripts
├── package.json                # Root package for workspace orchestration
└── README.md                   # Project documentation
```

---

## Getting Started

### Prerequisites
- **Node.js** (v18 or higher recommended)
- **npm** (v8 or higher)

### Installation
1. From the root directory, install all dependencies for both client and server:
   ```bash
   npm run install:all
   ```
   *(Or manually run `npm install` in both `client/` and `server/`)*

2. Copy `.env.example` to `.env` in the root directory and configure your external dictionary API endpoints (`.env` is gitignored so your API configuration stays private when pushing to GitHub):
   ```bash
   cp .env.example .env
   ```

---

### Running the Application

To run both the backend server and frontend client concurrently:
```bash
npm run dev
```

Or run them individually:
1. **Start the Express API server:**
   ```bash
   npm run server
   ```
   *Runs at `http://localhost:5001`*

2. **Start the Vite frontend development server:**
   ```bash
   npm run client
   ```
   *Runs at `http://localhost:5173` with proxying to port 5001*

---

### Production Build
To create an optimized production build of the frontend:
```bash
npm run build:client
```
The Express backend automatically serves the static build files from `client/dist` when accessed directly at `http://localhost:5001`.

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health-check endpoint returning server status and timestamp. |
| `GET` | `/api/words/random?difficulty=easy\|medium\|hard\|random` | Retrieves a dynamic jumbled word from the Dictionary API pool. |
| `POST` | `/api/words/check` | Validates a player's submitted answer (`{ id, answer }`). |
| `POST` | `/api/words/hint` | Retrieves a hint (`category`, `definition`, or `first-letter`) for a word by ID. |
| `POST` | `/api/words/reveal` | Reveals the correct answer for a word by ID upon timeout or skip. |
| `GET` | `/api/words/stats` | Returns total words overview. |

---

## Technical Highlights & Architecture

- **Dictionary API Pipeline:** Combines **Datamuse API** (for frequency-scored, topic-categorized vocabulary queries) with the **Free Dictionary API** (for Wiktionary definition enrichment).
- **Graceful Fallback:** Includes a 53-word seed dictionary ensuring instant cold start ($<5\text{ ms}$) and uninterrupted gameplay during network dropouts or offline environments.
- **Oxlint & Vite Validated:** Fast, clean builds using modern ES modules and CSS cascade layers.
- **Responsive Design:** Adapts cleanly across wide desktops (three-column layout), tablets, and mobile screens.
