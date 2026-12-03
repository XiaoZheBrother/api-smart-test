import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import {
  render,
  hash,
  json,
} from "../../generate-api-cases/scripts/render.mjs";
import { execute } from "../../run-api-cases/scripts/newman.mjs";

const [command, directory, arg] = process.argv.slice(2);
const commands = [
  "init",
  "approve-checklist",
  "render",
  "approve-cases",
  "run",
  "report",
  "status",
];
if (!commands.includes(command) || !directory) {
  console.error(
    "node workflow.mjs <" +
      commands.join("|") +
      "> <task-directory> [review|cases|auto or environment.json]",
  );
  process.exit(2);
}
fs.mkdirSync(directory, { recursive: true });
const file = (name) => path.join(directory, name);
const read = (name) =>
  fs.readFileSync(file(name), "utf8").replace(/^\uFEFF/, "");
const parse = (name) => JSON.parse(read(name));
function write(name, content) {
  const tmp = file("." + randomUUID() + ".tmp");
  fs.writeFileSync(tmp, content, { mode: 0o600 });
  fs.renameSync(tmp, file(name));
}
const lock = file(".workflow.lock");
let locked = false;
try {
  fs.closeSync(fs.openSync(lock, "wx"));
  locked = true;
  await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  if (locked) fs.unlinkSync(lock);
}

async function main() {
  const stateFile = "workflow.json";
  if (command === "init") {
    if (fs.existsSync(file(stateFile))) throw Error("Task already initialized");
    if (!["review", "cases", "auto"].includes(arg ?? "review"))
      throw Error("Unknown review mode");
    write(stateFile, json({ mode: arg ?? "review" }));
    return;
  }
  const state = parse(stateFile);
  if (command === "status") {
    console.log(json(state));
    return;
  }
  const checklist = read("checklist.md");
  const scope = hash(json([read("change-context.json"), checklist]));
  if (command === "approve-checklist") {
    state.checklistApproval = scope;
    write(stateFile, json(state));
    return;
  }
  if (state.mode === "review" && state.checklistApproval !== scope)
    throw Error("Waiting for checklist approval");
  const cases = parse("cases.json");
  const views = render(cases, checklist);
  const version = hash(json([scope, cases, views]));
  if (command === "render") {
    for (const [name, body] of Object.entries(views)) write(name, body);
    state.rendered = version;
    write(stateFile, json(state));
    return;
  }
  if (state.rendered !== version)
    throw Error("Cases or checklist changed. Review changes and render.");
  for (const [name, body] of Object.entries(views))
    if (read(name) !== body)
      throw Error(
        "Edited view: " + name + ". Reconcile with cases.json and render.",
      );
  if (command === "approve-cases") {
    state.caseApproval = version;
    write(stateFile, json(state));
    return;
  }
  if (state.mode !== "auto" && state.caseApproval !== version)
    throw Error("Waiting for case approval");
  if (command === "run") {
    const env = arg
      ? JSON.parse(fs.readFileSync(arg, "utf8").replace(/^\uFEFF/, ""))
      : {};
    const collection = JSON.parse(views["cases.postman_collection.json"]);
    state.lastRun = null;
    write(stateFile, json(state));
    const results = await execute(cases, collection, env);
    const runId = randomUUID();
    write("execution-results.json", json({ runId, version, results }));
    state.lastRun = runId;
    write(stateFile, json(state));
    fs.rmSync(file("report.md"), { force: true });
    if (results.some((r) => r.status === "failed")) process.exitCode = 1;
    console.log(results.map((r) => r.id + " " + r.status).join("\n"));
    return;
  }
  const result = parse("execution-results.json");
  if (
    !state.lastRun ||
    result.runId !== state.lastRun ||
    result.version !== version
  )
    throw Error("Stale execution results");
  const counts = ["passed", "failed", "not-run"].map(
    (status) =>
      status + ": " + result.results.filter((r) => r.status === status).length,
  );
  const lines = [
    "# API test report",
    "",
    "Case version: " + version,
    "",
    counts.join(" | "),
    "",
  ];
  for (const r of result.results) {
    lines.push(
      "## " + r.id + " · " + r.status + " · " + r.check,
      "",
      r.title,
      "",
    );
    if (r.reason) lines.push(r.reason, "");
    for (const s of r.steps) {
      lines.push(
        "- " +
          s.id +
          ": " +
          s.status +
          (s.code ? " (HTTP " + s.code + ")" : ""),
      );
      for (const a of s.assertions) lines.push("  - " + a.id + ": " + a.status);
    }
    lines.push("");
  }
  const report = lines.join("\n") + "\n";
  write("report.md", report);
  console.log(report);
}
