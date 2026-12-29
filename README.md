# GrandMasterLens

**GrandMasterLens** is a web-based chess application that combines an interactive board and visual game analysis interface with Python tools for PGN analysis and chess engines. The project currently includes a multi-page Flask application, locally persisted board settings, and standalone Python analysis services.

## Current Progress

- Set up a Flask application and shared base layout featuring a top bar and sidebar navigation across six tool pages.
- Built an interactive board supporting piece movement, board orientation flipping, and rendering arrows, circles, and position markers.
- Added a settings page to customize board appearance, pieces, coordinates, arrows, and move-input behavior, with display preferences saved in the browser.
- Built pages for the Opening Explorer, Eval Graph, Game Accuracy & Errors, and the Engine & Storage dashboard.
- Implemented Python services for analyzing PGN files using `python-chess` and Stockfish, classifying moves, computing accuracy and game phases, and detecting sacrifices and openings.
- Included real interface screenshots in this document.

## Screenshots

| Game Analysis | Opening Explorer |
| --- | --- |
| ![Game Analysis Interface](docs/screenshots/analysis.png) | ![Opening Explorer Interface](docs/screenshots/opening-explorer.png) |

| Eval Graph | Game Accuracy & Errors |
| --- | --- |
| ![Eval Graph Interface](docs/screenshots/eval-graph.png) | ![Game Accuracy & Errors Interface](docs/screenshots/game-accuracy.png) |

| Engine & Storage | Settings |
| --- | --- |
| ![Engine and Storage Interface](docs/screenshots/cloud-engine.png) | ![Settings Interface](docs/screenshots/settings.png) |

## App Sections & Navigation

The sidebar is visible across the application pages, and each item opens its corresponding tool:

| Sidebar Item | Route | What It Displays |
| --- | --- | --- |
| **Board & Engine** | `/` | Main board, candidate moves, move history, and position evaluation. |
| **Opening Explorer** | `/opening-explorer` | Opening position, candidate moves, statistics, and a list of games. |
| **Eval Graph** | `/eval-graph` | Evaluation curve and turning points; selecting a move from the table updates the active point and move badge in the preview panel. |
| **Game Accuracy & Errors** | `/game-accuracy` | Player accuracy and move classifications; selecting an error shows its details in the preview panel. |
| **Cloud Engine Power** | `/cloud-engine` | Dashboard for engine info, resources, quota, storage, and displayed games. |
| **Board & Arrow Settings** | `/settings` | Customize board, pieces, coordinates, arrows, highlights, and displayed engine settings. |

### How Pages Connect

```text
Sidebar
  ├── Board & Engine          → /
  ├── Opening Explorer        → /opening-explorer
  ├── Eval Graph              → /eval-graph
  ├── Game Accuracy & Errors  → /game-accuracy
  ├── Cloud Engine Power      → /cloud-engine
  └── Board & Arrow Settings  → /settings
```

Board settings saved on the Settings page are also applied when rendering boards on the Opening Explorer, Eval Graph, and Game Accuracy pages. A PGN import modal can be opened from the top bar.

## Application Components

### Web Interface

- **Flask & Jinja:** Running the application, defining page routes, and rendering templates.
- **HTML & CSS:** Building pages, layout, color styling, and responsive design.
- **JavaScript:** Handling board interactions, arrows and highlights, the evaluation chart, position previews, display settings, and menus.
- **Local Assets:** Piece images, fonts, icons, and UI libraries located under `static/`.

`templates/base.html` is the shared layout that renders the sidebar and top bar, while each page adds its own content, styles, and interactive scripts.

### Python Chess Analysis Services

Game processing starts by parsing PGN and converting moves into a position tree using `python-chess`. `services/game_analysis.py` manages analysis and runs Stockfish over UCI, then aggregates move reports, evaluations, and suggestions.

| File | Role |
| --- | --- |
| `services/game_analysis.py` | Reads the game, analyzes positions and moves, suggests alternative lines, classifies moves, and outputs a summary or PGN. |
| `services/game_accuracy.py` | Computes player accuracy, `ACPL`, classification statistics, and weakest moves. |
| `services/chess_phases.py` | Analyzes position characteristics and estimates opening, middlegame, and endgame phases. |
| `services/sacrifice.py` | Checks moves involving sacrifices by evaluating exchanges on the board. |
| `services/opening.py` | Identifies opening metadata, line name, and ECO code using the opening book. |
| `services/move_exploral.py` | Fetches move statistics and sample games for an opening position from the Lichess Masters Explorer. |

### Game Analysis Pipeline

```text
PGN Text
  → python-chess: Game, Move Tree, and Positions
  → Stockfish: Position Evaluation and Candidate Lines
  → Accuracy, Phase, Sacrifice, and Opening Services
  → Move Reports and Game Summary
```

Example usage of the analysis service from Python:

```python
from services.game_analysis import analyses

with analyses(pgn_text, engine_path=r"C:\path\to\stockfish.exe") as game:
    reports = game.analyze(
        progress=lambda done, total: print(f"{done}/{total}")
    )
    print(game.summary())
    print(reports[0])
```

`analyses` manages Stockfish resources inside a `with` context and provides access to moves, positions, suggestions, summary, and PGN export. Search depth, thread count, and engine path can be configured when instantiating the object.

## Running the Project

Python, Flask dependencies, and Stockfish are required to run game analysis. From PowerShell inside the project directory:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install Flask Flask-SocketIO python-chess requests
$env:STOCKFISH_PATH = "C:\path\to\stockfish.exe"
py app.py
```

Live move analysis and PGN analysis use `STOCKFISH_PATH` when configured. Otherwise, on Windows the app detects `C:\stockfish\stockfish-windows-x86-64-universal.exe` if present, then falls back to `stockfish` on `PATH`.

The app prints its address in the terminal and picks an available port between `49173` and `49273` on `127.0.0.1`. Open the printed URL in your browser.

To analyze a PGN, pass the game text to the `analyses` service and specify the path to the Stockfish executable on your machine, as shown in the example above.

## Project Structure

```text
.
├── app.py                  # Flask entry point and port selection
├── instance.py             # Flask and Socket.IO app initialization
├── routes/                 # Application page routes
├── templates/              # Jinja page templates
├── static/
│   ├── css/                # UI stylesheets
│   ├── js/                 # Page and board interactivity
│   └── static/             # Piece images, fonts, and icons
├── services/               # Analysis and opening services
├── test_chess/             # Sample chess files and test data
└── docs/
    └── screenshots/        # Interface screenshots used in this document
```