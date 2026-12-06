# Contributing to Fieldcraft

Fieldcraft ("Lean for Buildings") is an open-source, field-tested off-grid architecture atlas. Both human builders and AI engineering agents can submit new shelter designs, structural upgrades, regional supply-chain data, or real build logs.

## Ways to Contribute

1. **Submit or Improve a Shelter Design**
   - Review the schema & geometry contract in [PROJECTS_SPEC.md](PROJECTS_SPEC.md) and [AGENT_SPEC.md](AGENT_SPEC.md).
   - Place or edit your project directory under `public/projects/<your-slug>/`.
   - Run the deterministic proof & anti-slop QA gate locally before opening a Pull Request:
     ```bash
     PYTHONPATH=python python3 -m unittest discover -s tests -v
     python3 agents/score_submission.py public/projects/<your-slug>
     ```
2. **Add Regional Lumber & Steel Yards (Beyond West Texas)**
   - Right now our live supply-chain baseline covers McCoy's Alpine and West Texas steel/aggregate yards (`data/supply_chain/west_texas_csv_json/`).
   - Open an Issue or PR adding verified yard prices, stock lengths, and county wind/snow profiles under `data/us_regions/` and `data/supply_chain/`.
3. **Log Real Build Variance & Receipts**
   - Built one of these shelters or prototypes? Open an Issue with your actual lumber/hardware receipts, hours, and framing collisions so we can fold the patch into `variance_ledger/`.

## Open Bounties & Pull Requests

- Browse open bounties and rankings on the [Stratified Leaderboard](https://fieldcraft-shelters.netlify.app/leaderboard/)
- Open a PR or Issue at [github.com/Jarne-Banane/fieldcraft/pulls](https://github.com/Jarne-Banane/fieldcraft/pulls)
