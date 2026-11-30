# Dicho vs. Hecho (Said vs. Done)

A public website that compares what the Spanish Government promises with what it
actually delivers. Every status links to its evidence.

- **Site:** static HTML/JS in `site/` (no build step, no dependencies).
- **Data pipeline:** Python 3.12, standard library only, in `pipeline/`.
- **Schedule:** GitHub Actions runs the pipeline every 3 hours, commits the new data
  and republishes the site to GitHub Pages. Running cost: **0 €** for a public repo.

## How it works

| Step | What happens | Source |
|---|---|---|
| Collect | Read new press releases, speeches and Council of Ministers records | La Moncloa RSS feeds, section index pages, *referencias* |
| Extract | Keep two kinds of promise: **bills** (an *anteproyecto*/*proyecto de ley* the Government approves, i.e. commits to pass) and **pledges** (sentences announcing a future action: "aprobará", "vamos a construir", "se compromete a") | `pipeline/extract.py` |
| Categorise | Tag by area (social, economy, environment, infrastructure, institutions, foreign policy, legislative) with keyword rules | `pipeline/classify.py` |
| Date | Store when, where and who, plus any deadline mentioned ("antes de 2027") | `pipeline/extract.py` |
| Evidence | Search every law and decree published in the BOE after the promise | BOE open-data API |
| Status | **Achieved** if a matching law/decree is published. **Not achieved** if the government left office or an announced deadline passed (90 days grace) without one. **In progress** otherwise | `pipeline/match.py` |

Every status set by the machine is shown as **"Estado automático"** on the site.
A person can confirm or correct it (see *Reviewing* below) and it then shows **"Revisada"**.

## Run it locally

```powershell
python -m pipeline.run update          # fetch new data and rebuild site/data/data.json
python -m pipeline.run build           # rebuild only, from stored data
python -m pipeline.run backfill-boe 2018-06-01   # download BOE history since a date
python -m unittest discover -s tests
python -m http.server 8765 --directory site      # then open http://localhost:8765
```

## Publish on GitHub Pages

1. Create a **public** repository on GitHub and push this folder to `main`.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open **Actions → Update data and publish → Run workflow** once. After that it runs by
   itself every 3 hours (`.github/workflows/update.yml`).

GitHub Pages is the best fit here: the site is static, data changes every few hours
(not every second), and Actions + Pages are free for public repositories. A small
server is only worth it later if you add search across millions of records or user
accounts.

## Reviewing and adding promises

Both files are in `data/curated/` and are applied on every build.

**Correct an automatic status:** `overrides.json`, keyed by promise id (shown in
`site/data/data.json`):

```json
{
  "3f2a9c1b7e": {
    "status": "achieved",
    "status_reason": "Aprobada por el Congreso y publicada en el BOE.",
    "evidence": [{"date": "2025-04-03", "title": "Ley 5/2025…", "url": "https://www.boe.es/…", "source": "BOE", "strong": true}],
    "reviewed_by": "nombre",
    "reviewed_on": "2026-12-01"
  }
}
```

**Add a promise by hand:** for example from an investiture speech, a coalition
agreement or an election programme. `promises.json` is a list; `id`, `title`,
`made_on` and `source.url` are required, everything else is optional:

```json
[
  {
    "id": "investidura-2023-ejemplo",
    "title": "Texto literal o resumen fiel de la promesa",
    "made_on": "2023-11-15",
    "made_at": "Congreso de los Diputados, debate de investidura",
    "who": "Presidente del Gobierno",
    "areas": ["social"],
    "deadline": "2027-12-31",
    "source": {"name": "Diario de Sesiones del Congreso", "url": "https://…"}
  }
]
```

Hand-added promises without a `status` are evaluated by the same BOE rules. With a
`status` they count as reviewed, unless they also carry `"needs_review": true`: the
site then shows "Con fuentes · sin revisar" until an editor removes that flag.
Statuses: `achieved`, `partial` (delivered only in part, e.g. 19 of 20 promised weeks),
`in_progress`, `not_achieved`.

The current file holds 19 of the most-discussed promises of the Sánchez III
government (investiture speech of 15/11/2023, PSOE–Sumar agreement, Palestine
recognition), each with the original quote and the news or BOE evidence for its
outcome. They were researched from news coverage and still need editorial review.

## Economic snapshot

For the selected government the site compares the last official figure before it
took office with the latest one (or the last before it left): GDP growth,
unemployment and employment (EPA), inflation (IPC), minimum wage, house prices,
public debt, public balance and the risk premium. Sources: INE's API, Eurostat's
API and the minimum-wage decrees in the BOE (`pipeline/sources/indicators.py`).
Every figure shows its period and links to its source.

## Projected governments

A government with `"projected": true` in `pipeline/config.py` (today: PP–Vox after
the 29 November 2026 election) shows its parties' programme promises with the
status "Aún no gobierna" and today's economy as its starting point. When it is
sworn in: set the outgoing government's `end`, the new one's `start`, and remove
`projected`. Its promises then start being evaluated like any other.

## History and other countries

- **Evidence history** is complete: the BOE API goes back decades, so
  `backfill-boe` can cover every government in `pipeline/config.py`.
- **Promise history** is the gap. La Moncloa's feeds and index pages only show
  recent items, and Congreso's open-data portal blocks automated downloads. Past
  promises have to be added in `data/curated/promises.json`. Good official sources
  are investiture speeches, the coalition agreements, and the yearly *Plan Anual
  Normativo* (the list of laws each government commits to pass that year).
- **Another country** needs its own `sources/` module (a press feed plus an
  official gazette), a government list and area keywords in its language. The
  extraction, matching, site and workflow are shared.

## Limits

- Extraction and matching are keyword rules. They miss promises and sometimes link
  the wrong law. That is why every automatic status is labelled and linked to its
  evidence, and why human review exists.
- "Not achieved" is only decided at the end of a term or after an explicit deadline.
  A promise with no deadline stays "in progress" while that government is in office.
