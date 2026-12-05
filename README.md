# Dicho vs. Hecho — *Said vs. Done*

**English** · [Español](README.es.md)

**Is the Spanish Government keeping its promises?** This site collects the
Government's public promises, checks them against what is actually published in
Spain's Official Gazette (BOE) and shows the result, with the evidence one click
away.

**Live site → https://dichovshecho.markyy.dev/**

[![Screenshot of the site](docs/screenshot.jpg)](https://dichovshecho.markyy.dev/)

## What it does

- **Collects promises automatically** from La Moncloa (the Prime Minister's office):
  press releases, speeches and Council of Ministers records, every 3 hours.
- **Tags each promise** by topic (social, economy, environment, infrastructure,
  institutions, foreign policy, legislative) and records when, where and who made it.
- **Tracks the outcome**: *achieved*, *partial*, *in progress* or *not achieved*,
  each linked to its proof: a law in the BOE, an official statement or news coverage.
- **Shows the economy on arrival vs. now** for each government: GDP, unemployment,
  employment, inflation, minimum wage, house prices, debt, deficit and risk premium,
  from INE, Eurostat and the BOE.
- **Follows the next government before it starts**: after the 29 November 2026
  election, the PP and Vox programme promises are listed (not scored) until a
  government is sworn in.

## How it works

```
 La Moncloa RSS + pages ─┐
 Council of Ministers ───┼─► extract promises ─► tag topic & date ─┐
 Curated promises ───────┘                                         ├─► data.json ─► static site
 BOE open-data API ──────────► match laws & decrees ─► status ─────┤   (GitHub Pages)
 INE + Eurostat APIs ────────► economic indicators ────────────────┘
                 ▲
     GitHub Actions, every 3 hours (free)
```

| Part | Where | Notes |
|---|---|---|
| Collection | `pipeline/sources/` | La Moncloa, BOE, INE, Eurostat. Python standard library only. |
| Extraction | `pipeline/extract.py` | **Bills** (a draft law the Government approves) and **pledges** ("aprobaremos…", "vamos a construir…"). |
| Matching | `pipeline/match.py` | A later BOE law matching a bill marks it *achieved*; a government leaving office or a passed deadline marks it *not achieved*. |
| Site | `site/` | Plain HTML/CSS/JS styled as a broadsheet newspaper: waffle, dumbbell, stacked-bar and small-multiple charts drawn as hand-made SVG from the live data; day and night editions; self-hosted fonts; no build step. Design notes in [`docs/guia-diseno.md`](docs/guia-diseno.md). |
| Schedule | `.github/workflows/update.yml` | Collect → test → commit data → deploy. Running cost: 0 €. |
| Trigger | `scheduler/` | A Cloudflare Worker whose Cron Trigger starts the workflow every 3 hours, because GitHub's own cron often skips runs. Free plan. |

### Setting up the scheduler

```sh
cd scheduler
npx wrangler login
npx wrangler secret put GITHUB_TOKEN   # fine-grained token: this repo only, "Actions: Read and write"
npx wrangler deploy
```

The workflow keeps its own `schedule:` as a backup; a concurrency group stops
two runs from overlapping.

## Design decisions

- **Evidence over opinion.** Every status links to an official document or a
  named news source. No status without a link.
- **Honest labels.** The site says who decided each status: *Estado automático*
  (the algorithm), *Con fuentes · sin revisar* (researched, not yet reviewed by an
  editor) or *Revisada* (checked by a person).
- **Only national evidence.** Regional parliaments' laws also appear in the BOE;
  they are filtered out so they never count as the national Government's work.
- **No scoring before governing.** A projected government's promises are recorded,
  but their clock only starts when it takes office.
- **Neutral economy view.** Figures show their period and source, with plain arrows
  and no good/bad colours, plus a note that the economy is not only the Government's doing.
- **Cheap and simple.** Static site, free scheduled builds, no database, no
  dependencies.

## Limitations

- Promise detection and law matching are keyword rules: they miss things and can
  link the wrong law. That is why every automatic status is labelled and reviewable.
- La Moncloa's feeds only show recent items, so older promises are added by hand
  in `data/curated/promises.json`. Past governments appear on the site once they have any.
- The researched promises (Sánchez III, PP, Vox) come from the original speech text
  and from press coverage of programmes; they still need editorial review.

## Run it locally

```bash
python -m pipeline.run update                  # fetch new data and rebuild site/data/data.json
python -m pipeline.run build                   # rebuild only, from stored data
python -m pipeline.run backfill-boe 2018-06-01 # download BOE history since a date
python -m unittest discover -s tests
python -m http.server 8765 --directory site    # open http://localhost:8765
```

Requires Python 3.12. No packages to install.

## Maintaining the data

- **Correct a status:** add an entry to `data/curated/overrides.json`, keyed by the
  promise id (see `site/data/data.json`), with `status`, `status_reason`, `evidence`,
  `reviewed_by` and `reviewed_on`.
- **Add a promise:** append to `data/curated/promises.json`. Required: `id`, `title`,
  `made_on`, `source.url`. Add `"needs_review": true` if no editor has checked it yet.
- **When a new government is sworn in:** in `pipeline/config.py`, set the outgoing
  government's `end`, the new one's `start`, and remove `projected`.

## Contributing

Spotted a mistake or a missing promise? [Open an issue](https://github.com/markyy8/PoliTruths/issues/new/choose)
using one of the forms. A source link is always required. Pull requests are welcome too.
This is a personal project maintained by [@markyy8](https://github.com/markyy8),
who reviews every change before it goes live.

## License and citation

- **Code:** [MIT](LICENSE) © Marc Carrillos Estévez
- **Data:** [CC BY 4.0](data/LICENSE.md). Free to reuse with credit:
  *Dicho vs. Hecho — Marc Carrillos Estévez, https://dichovshecho.markyy.dev/*

Built with the help of AI tools (Claude Code for the code; Gemini for the engravings and the
design guide); the idea, sources and
editorial choices are the author's. Independent project, not affiliated with the
Spanish Government or any political party.
