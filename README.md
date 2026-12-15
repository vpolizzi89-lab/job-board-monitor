# job-board-monitor

List the **open jobs of companies on Greenhouse, Lever and Ashby** from a small JSON file of boards, and write a Markdown report and a JSON file. It uses the Apify Actor [Greenhouse, Lever & Ashby Job Board Scraper & Feed](https://apify.com/classical_warbler/job-board-feed), which reads the public job-board endpoints and returns metadata and the posting link only (no descriptions or pay).

## Setup

```bash
npm install
export APIFY_TOKEN="<your Apify API token>"
```

Edit `boards.json`. Each board needs the ATS and the token from the company's job-board URL (`boards.greenhouse.io/<token>`, `jobs.lever.co/<token>`, `jobs.ashbyhq.com/<token>`).

## Run

```bash
node monitor.mjs --keywords engineer,data --max 20 --per-board 5 --out report.md
```

Options: `--keywords a,b` (title contains any), `--remote-only`, `--max N`, `--per-board N` (so one big board cannot use up the limit), `--only-new` (monitor mode: only jobs that an earlier monitor run did not return; the Actor keeps its memory in a named key-value store in your Apify account), `--max-cost USD` (hard spending cap, default 0.05), `--out`, `--json`.

## Tested

One live run on Dec 14, 2026 ET with `node monitor.mjs --keywords engineer --max 6 --per-board 2` (apify-client 2.26.1 for JavaScript, Node 24): status SUCCEEDED, 3 boards read, 6 open jobs returned (2 each from Airbnb, Palantir and Ramp), exit code 0. Output is in `example-output/` (`report.md`, `jobs.json`, `run.log`). The `--only-new` option was **not** run in this test.

Report excerpt (real):

```markdown
## palantir (2)

- [Backend Software Engineer - Application Development](https://jobs.lever.co/palantir/10dfc8bc-99ad-4ca2-ab76-853cb90a92c2) - London, United Kingdom, hybrid
```

## Notes

- A Lever, Greenhouse or Ashby board can be empty or removed at any time. While testing, the Lever board for Spotify returned no open jobs (the public Lever API itself answered an empty list), so the sample file uses Palantir instead. The Actor's run summary shows how many jobs each board had.
- Descriptions, pay data and recruiter contacts are not returned, on purpose.

## Cost

$0.004 per open job ($4 per 1,000) plus a small start event (about $0.0002 at the default 4 GB). The test above returned 6 jobs. Closed-job rows and error rows are not charged.

## License

MIT, see LICENSE.
