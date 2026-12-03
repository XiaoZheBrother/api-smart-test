import { createHash } from "node:crypto";

export const hash = (value) => createHash("sha256").update(value).digest("hex");
export const json = (value) => JSON.stringify(value, null, 2) + "\n";
const quote = (value) => "'" + value.replaceAll("'", "'\\''") + "'";
const identifier = /^[a-zA-Z][a-zA-Z0-9_-]*$/;

function unique(value, seen) {
  if (typeof value !== "string" || !identifier.test(value) || seen.has(value))
    throw Error("Invalid or duplicate ID: " + value);
  seen.add(value);
}

export function render(cases, checklist) {
  const ids = new Set(
    [...checklist.matchAll(/^### (CHK-[\w-]+)\s/gm)].map((m) => m[1]),
  );
  if (!ids.size || !Array.isArray(cases) || !cases.length)
    throw Error("Checklist and case list must contain entries");
  const covered = new Set(),
    caseIds = new Set();
  const md = [
    "# API cases",
    "",
    "cURL uses POSIX quoting. Replace {{variables}} for shell replay; Postman resolves them from its environment.",
    "",
  ];
  const folders = [];
  for (const c of cases) {
    unique(c.id, caseIds);
    if (!ids.has(c.check) || !c.title)
      throw Error("Missing checklist reference or title: " + c.id);
    covered.add(c.check);
    md.push(
      "## " + c.id + " · " + c.title,
      "",
      "Checklist: " + c.check,
      "",
      "Preconditions: " + (c.preconditions || "None"),
      "",
    );
    if (c.blocked) {
      md.push("Blocked: " + c.blocked, "");
      continue;
    }
    if (!c.steps?.length) throw Error("No steps: " + c.id);
    const folder = { name: c.id, description: c.title, item: [] };
    const steps = new Set(),
      assertions = new Set();
    for (const s of c.steps) {
      unique(s.id, steps);
      if (
        !s.title ||
        !/^[A-Z]+$/.test(s.method) ||
        !/^\/(?!\/)/.test(s.path) ||
        /[\\\r\n]/.test(s.path)
      )
        throw Error("Invalid HTTP step: " + s.id);
      const url = "{{baseUrl}}" + s.path;
      const headers = { ...s.headers };
      const hasBody = Object.hasOwn(s, "body");
      if (
        hasBody &&
        !Object.keys(headers).some((k) => k.toLowerCase() === "content-type")
      )
        headers["Content-Type"] = "application/json";
      const header = Object.entries(headers).map(([key, value]) => {
        if (typeof value !== "string" || /[\r\n]/.test(key + value))
          throw Error("Invalid header: " + key);
        return { key, value };
      });
      const request = { method: s.method, header, url };
      const curl = ["curl", "-X", s.method, quote(url)];
      for (const { key, value } of header)
        curl.push("-H", quote(key + ": " + value));
      if (hasBody) {
        request.body = { mode: "raw", raw: JSON.stringify(s.body) };
        curl.push("--data-raw", quote(request.body.raw));
      }
      md.push(
        "### " + s.id + " · " + s.title,
        "",
        "~~~sh",
        curl.join(" "),
        "~~~",
        "",
      );
      const exec = [];
      for (const a of s.assert ?? []) {
        unique(a.id, assertions);
        if (
          !Object.hasOwn(a, "equals") ||
          !(
            a.path === "status" ||
            (Array.isArray(a.path) &&
              a.path.every((k) => typeof k === "string" || Number.isInteger(k)))
          )
        )
          throw Error("Invalid assertion: " + a.id);
        const actual =
          a.path === "status"
            ? "pm.response.code"
            : "pm.response.json()" +
              a.path.map((k) => "[" + JSON.stringify(k) + "]").join("");
        exec.push(
          "pm.test(" +
            JSON.stringify(a.id) +
            ", function () { pm.expect(" +
            actual +
            ").to.deep.equal(" +
            JSON.stringify(a.equals) +
            "); });",
        );
        md.push(
          "- " +
            a.id +
            ": " +
            (a.path === "status" ? "HTTP status" : JSON.stringify(a.path)) +
            " = " +
            JSON.stringify(a.equals),
        );
      }
      for (const [name, path] of Object.entries(s.extract ?? {})) {
        if (
          !identifier.test(name) ||
          name === "baseUrl" ||
          !Array.isArray(path) ||
          !path.every((k) => typeof k === "string" || Number.isInteger(k))
        )
          throw Error("Invalid extraction: " + name);
        const expr =
          "pm.response.json()" +
          path.map((k) => "[" + JSON.stringify(k) + "]").join("");
        exec.push(
          "var extracted = " +
            expr +
            '; if (extracted == null) throw Error("Missing extracted value"); pm.collectionVariables.set(' +
            JSON.stringify(name) +
            ", String(extracted));",
        );
        md.push("- Extract " + name + " from " + JSON.stringify(path));
      }
      md.push("");
      folder.item.push({
        name: s.id,
        request,
        event: [{ listen: "test", script: { type: "text/javascript", exec } }],
      });
    }
    if (!assertions.size) throw Error("Missing case assertion: " + c.id);
    folders.push(folder);
  }
  for (const id of ids)
    if (!covered.has(id)) throw Error("Uncovered checklist item: " + id);
  return {
    "cases.md": md.join("\n") + "\n",
    "cases.postman_collection.json": json({
      info: {
        name: "API test cases",
        schema:
          "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
      },
      item: folders,
    }),
  };
}
