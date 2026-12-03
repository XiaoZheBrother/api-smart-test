import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

export async function execute(cases, collection, env) {
  const results = [];
  for (const c of cases) {
    const r = {
      id: c.id,
      title: c.title,
      check: c.check,
      status: "not-run",
      steps: [],
    };
    results.push(r);
    if (c.blocked) {
      r.reason = c.blocked;
      continue;
    }
    const folder = collection.item.find((f) => f.name === c.id);
    const available = new Set(
      Object.keys(env).filter((k) => env[k] != null && env[k] !== ""),
    );
    const missing = new Set();
    for (const [i, item] of folder.item.entries()) {
      for (const m of JSON.stringify(item.request).matchAll(/{{([^{}]+)}}/g))
        if (!available.has(m[1])) missing.add(m[1]);
      for (const key of Object.keys(c.steps[i].extract ?? {})) {
        if (Object.hasOwn(env, key))
          throw Error("Extracted variable shadows environment: " + key);
        available.add(key);
      }
    }
    if (missing.size) {
      r.reason = "Missing variables: " + [...missing].join(", ");
      continue;
    }
    if (!/^https?:\/\/[^/?#]+/i.test(env.baseUrl)) {
      r.reason = "Invalid HTTP baseUrl";
      continue;
    }
    let newman;
    try {
      newman = require("newman");
    } catch {
      throw Error(
        "Install newman@6 locally for the skill or set NODE_PATH to its node_modules directory",
      );
    }
    const summary = await new Promise((resolve, reject) =>
      newman.run(
        {
          collection,
          folder: c.id,
          environment: {
            values: Object.entries(env).map(([key, value]) => ({
              key,
              value,
              type: "default",
              enabled: true,
            })),
          },
          reporters: [],
          ignoreRedirects: true,
          timeoutRequest: 15000,
          timeoutScript: 5000,
          bail: true,
        },
        (error, value) => (error ? reject(error) : resolve(value)),
      ),
    );
    const failures = summary.run.failures;
    const executions = summary.run.executions;
    for (const s of c.steps) {
      const hit = executions.find((e) => e.item.name === s.id);
      const assertions = (s.assert ?? []).map((a) => {
        const test = hit?.assertions?.find((x) => x.assertion === a.id);
        return {
          id: a.id,
          status: test
            ? test.error || test.skipped
              ? "failed"
              : "passed"
            : "not-run",
        };
      });
      const failed = failures.some(
        (f) => f.source?.name === s.id || f.parent?.name === s.id,
      );
      const status = !hit
        ? "not-run"
        : !hit.response ||
            failed ||
            assertions.some((a) => a.status !== "passed")
          ? "failed"
          : "passed";
      r.steps.push({ id: s.id, status, code: hit?.response?.code, assertions });
    }
    r.status =
      failures.length || r.steps.some((s) => s.status !== "passed")
        ? "failed"
        : "passed";
    if (r.status === "failed")
      r.reason =
        failures
          .map((f) => [f.at, f.error?.name].filter(Boolean).join(" "))
          .join(", ") || "Incomplete execution";
  }
  return results;
}
