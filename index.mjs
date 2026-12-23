#!/usr/bin/env node
import fs from "node:fs";

const filePath = process.env.INPUT_FILE || process.argv[2];
const monthlyIssueEvents = Number(process.env.INPUT_MONTHLY_ISSUE_EVENTS || 50000);
const usdPer10kSteps = Number(process.env.INPUT_USD_PER_10K_STEPS || 1.0);
const failOnErrors = String(process.env.INPUT_FAIL_ON_ERRORS || "true").toLowerCase() === "true";
const endpoint = process.env.INPUT_ENDPOINT || "https://stepguard.tanssor.com/api/audit";

if (!filePath || !fs.existsSync(filePath)) {
  console.error(`StepGuard Action: file not found: ${filePath || "<missing>"}`);
  process.exit(1);
}

const payload = JSON.parse(fs.readFileSync(filePath, "utf8"));
const res = await fetch(endpoint, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ payload, monthly_issue_events: monthlyIssueEvents, usd_per_10k_steps: usdPer10kSteps })
});

const data = await res.json();
if (!res.ok) {
  console.error("StepGuard API error:", data.error || res.statusText);
  process.exit(1);
}

const s = data.summary;
const badge = `![StepGuard](https://stepguard.tanssor.com/badge.svg?grade=${s.grade}&rules=${s.total_rules})`;
console.log(`StepGuard Grade: ${s.grade} (${s.score}/100) | Rules: ${s.total_rules} | Secret leaks: ${s.secret_leaks_found} | Loop-risk rules: ${s.loop_risk_rules} | Est. monthly steps: ${s.estimated_monthly_steps} | Est. wasted: ${s.estimated_wasted_steps} | Errors: ${s.errors} | Warnings: ${s.warnings}`);
console.log(`README Badge: ${badge}`);

if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `### StepGuard Audit Report\n${badge}\n\n- **Grade:** ${s.grade} (${s.score}/100)\n- **Rules:** ${s.total_rules} (${s.enabled_rules} enabled)\n- **Secret leaks:** ${s.secret_leaks_found}\n- **Loop-risk rules:** ${s.loop_risk_rules}\n- **Estimated monthly steps:** ${s.estimated_monthly_steps} (wasted: ${s.estimated_wasted_steps})\n- **Errors / Warnings:** ${s.errors} / ${s.warnings}\n`
  );
}

if (s.secret_leaks_found > 0) {
  console.error(`FAIL: ${s.secret_leaks_found} leaked secret(s) detected in Jira Automation rules. Rotate them and move to secure storage.`);
  process.exit(1);
}
if (failOnErrors && s.errors > 0) {
  console.error(`FAIL: ${s.errors} critical Jira Automation error(s) detected.`);
  process.exit(1);
}
