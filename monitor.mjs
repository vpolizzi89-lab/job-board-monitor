#!/usr/bin/env node
// Read the public job boards listed in boards.json with the Apify Actor
// classical_warbler/job-board-feed and print a short report of open jobs.
//
// Usage:
//   export APIFY_TOKEN=...
//   node monitor.mjs --keywords engineer,data --max 20 --per-board 5 --out report.md
//   node monitor.mjs --only-new      # monitor mode: only jobs not returned by an earlier monitor run
import { readFileSync, writeFileSync } from "node:fs";
import { ApifyClient } from "apify-client";

const ACTOR = "classical_warbler/job-board-feed";

function parseArgs(argv) {
  const args = { boards: "boards.json", keywords: [], max: 20, out: "report.md", json: "jobs.json", onlyNew: false, remoteOnly: false, maxCost: 0.05, perBoard: 0 };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--boards") args.boards = argv[++i];
    else if (a === "--keywords") args.keywords = argv[++i].split(",").map((s) => s.trim()).filter(Boolean);
    else if (a === "--max") args.max = Number(argv[++i]);
    else if (a === "--per-board") args.perBoard = Number(argv[++i]);
    else if (a === "--out") args.out = argv[++i];
    else if (a === "--json") args.json = argv[++i];
    else if (a === "--max-cost") args.maxCost = Number(argv[++i]);
    else if (a === "--only-new") args.onlyNew = true;
    else if (a === "--remote-only") args.remoteOnly = true;
    else throw new Error("Unknown option: " + a);
  }
  return args;
}

const args = parseArgs(process.argv);
const token = process.env.APIFY_TOKEN;
if (!token) {
  console.error("Set the APIFY_TOKEN environment variable first.");
  process.exit(2);
}

const boards = JSON.parse(readFileSync(args.boards, "utf8"));
const input = {
  boards,
  titleKeywords: args.keywords,
  remoteOnly: args.remoteOnly,
  onlyNewSinceLastRun: args.onlyNew,
  maxItems: args.max,
  ...(args.perBoard ? { maxItemsPerBoard: args.perBoard } : {}),
};

const client = new ApifyClient({ token });
const run = await client.actor(ACTOR).call(input, { maxTotalChargeUsd: args.maxCost, log: null });
console.log("Run " + run.id + " finished with status " + run.status);

const { items } = await client.dataset(run.defaultDatasetId).listItems();
const jobs = items.filter((i) => i.recordType === "data" && i.jobStatus === "open");
for (const e of items.filter((i) => i.recordType === "error")) {
  console.error("  error row: " + e.errorCode + " " + e.errorMessage);
}
if (jobs.length === 0) {
  console.log("No open jobs matched.");
  process.exit(args.onlyNew ? 0 : 1);
}

writeFileSync(args.json, JSON.stringify(jobs, null, 2));

const byCompany = new Map();
for (const j of jobs) {
  const key = j.company || j.boardToken;
  if (!byCompany.has(key)) byCompany.set(key, []);
  byCompany.get(key).push(j);
}
let md = "# Open jobs (" + jobs.length + ")\n\n";
for (const [company, list] of byCompany) {
  md += "## " + company + " (" + list.length + ")\n\n";
  for (const j of list) {
    const where = [j.location, j.isRemote ? "remote" : j.workplaceType].filter(Boolean).join(", ");
    md += "- [" + j.title + "](" + j.jobUrl + ")" + (j.department ? " - " + j.department : "") + (where ? " - " + where : "") + "\n";
  }
  md += "\n";
}
writeFileSync(args.out, md);
console.log("Wrote " + jobs.length + " jobs to " + args.json + " and " + args.out);
