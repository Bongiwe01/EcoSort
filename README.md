# EcoSort — Don't Guess. Sort It Right.

A lightweight waste-sorting helper that makes everyday disposal decisions easier. EcoSort uses a JSON dataset and a responsive HTML, CSS and JavaScript interface.

## Features

- Search for waste items by name, partial word, plural form or alias.
- Browse Recycle, Compost, Trash, Hazardous and Donate categories.
- Read short educational articles from the Learn cards.
- Play a ten-question sorting game with score, streak, progress, answer feedback and replay.
- Track unique items explored in My Impact.
- Use the responsive mobile navigation and mobile-friendly hero layout.

## Tech Stack

- HTML5
- CSS3
- JavaScript
- JSON data
- Lucide icons

## Run Locally

Because the app loads its item list with `fetch`, run it through a local web server rather than opening `index.html` directly. For example:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Data

Waste item records are stored in `data/waste-items.json`. Each record contains an item name, category, disposal method, tip, explanation and optional aliases. Add new donation suggestions by adding records with the `Donate` category.
