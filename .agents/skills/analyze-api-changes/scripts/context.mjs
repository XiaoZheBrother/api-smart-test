import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const [source, branch, dir, doc, explicitBase] = process.argv.slice(2);
if (!doc)
  throw Error(
    "Usage: node context.mjs <GitHub-url|directory> <branch> <task-directory> <repo:path|file:path|-> [base]",
  );
fs.mkdirSync(dir, { recursive: true });
const opts = {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "pipe"],
  maxBuffer: 64 * 1024 * 1024,
};
const run = (cmd, args) => execFileSync(cmd, args, opts).trimEnd();
const optional = (cmd, args) => {
  try {
    return run(cmd, args);
  } catch {
    return "";
  }
};
const remote = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/i.test(source);
let repo = path.resolve(source);
if (remote) {
  repo = path.resolve(dir, "repository.git");
  if (!fs.existsSync(repo)) run("git", ["clone", "--bare", "--", source, repo]);
  else {
    if (run("git", ["-C", repo, "remote", "get-url", "origin"]) !== source)
      throw Error("Task repository source changed");
    run("git", [
      "-C",
      repo,
      "fetch",
      "--prune",
      "origin",
      "+refs/heads/*:refs/heads/*",
    ]);
  }
}
const args = (...a) => ["-C", repo, ...a];
const git = (...a) => run("git", args(...a));
const maybe = (...a) => optional("git", args(...a));
git("check-ref-format", "--branch", branch);
const resolve = (ref) =>
  maybe("rev-parse", "--verify", "--end-of-options", ref + "^{commit}");
const head =
  resolve("refs/heads/" + branch) || resolve("refs/remotes/origin/" + branch);
if (!head) throw Error("Target branch not available: " + branch);
const origin = maybe("remote", "get-url", "origin");
const github = origin.match(
  /github\.com[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/i,
)?.[1];
let base = explicitBase;
if (!base && github) {
  const raw = optional("gh", [
    "pr",
    "list",
    "--repo",
    github,
    "--head",
    branch,
    "--state",
    "open",
    "--json",
    "baseRefName,isCrossRepository",
  ]);
  const bases = new Set(
    (raw ? JSON.parse(raw) : [])
      .filter((pr) => !pr.isCrossRepository)
      .map((pr) => pr.baseRefName),
  );
  if (bases.size === 1) base = [...bases][0];
}
if (!base) {
  base = maybe("symbolic-ref", "--short", "refs/remotes/origin/HEAD");
  if (!base && remote) base = git("symbolic-ref", "--short", "HEAD");
  if (!base && origin)
    base = maybe("ls-remote", "--symref", "origin", "HEAD").match(
      /^ref: refs\/heads\/([^\t\n]+)/,
    )?.[1];
  if (!base) {
    const defaults = ["main", "master"].filter((n) =>
      resolve("refs/heads/" + n),
    );
    if (defaults.length === 1 && defaults[0] !== branch) base = defaults[0];
  }
}
if (!base) throw Error("Supply the comparison base branch or commit");
const baseline = resolve(base) || resolve("refs/remotes/origin/" + base);
if (!baseline) throw Error("Base is unavailable: " + base);
const start = git("merge-base", baseline, head);
let markdown;
if (doc === "-") markdown = fs.readFileSync(0, "utf8");
else if (doc.startsWith("repo:"))
  markdown = git("show", head + ":" + doc.slice(5));
else if (doc.startsWith("file:"))
  markdown = fs.readFileSync(doc.slice(5), "utf8");
else throw Error("Use repo:path, file:path, or stdin (-) for Markdown");
if (!markdown.trim()) throw Error("Empty technical document");
const evidence = {
  source,
  repository: repo,
  branch,
  head,
  base,
  baseline,
  start,
  document: doc,
  files: git("diff", "--name-only", start, head, "--")
    .split("\n")
    .filter(Boolean),
};
fs.writeFileSync(path.join(dir, "technical.md"), markdown);
fs.writeFileSync(
  path.join(dir, "repository-context.json"),
  JSON.stringify(evidence, null, 2) + "\n",
);
console.log(JSON.stringify(evidence, null, 2));
