# StepGuard GitHub Action (`tanssor/stepguard-action`)

Audit exported Jira Automation rules JSON in CI for per-step billing burn, rule-loop risk, trigger collisions, and leaked secrets (webhook URLs, API tokens) hardcoded in rule actions.

Powered by [StepGuard](https://stepguard.tanssor.com) (`https://stepguard.tanssor.com`).

Export your rules from Jira (Project settings → Automation → Export rules, or the global Automation export) and commit the JSON file to your repository, then gate changes to it in CI.

## Usage

```yaml
name: StepGuard Automation Gate
on: [pull_request]

jobs:
  stepguard-audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: tanssor/stepguard-action@v1
        with:
          file: "./jira-automation-rules.json"
          monthly_issue_events: "50000"
          usd_per_10k_steps: "1.0"
          fail_on_errors: "true"
```

## Inputs

| Input | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `file` | Yes | — | Path to exported Jira Automation rules JSON file |
| `monthly_issue_events` | No | `50000` | Estimated monthly issue events for step-cost projection |
| `usd_per_10k_steps` | No | `1.0` | USD cost per 10,000 automation steps for savings projection |
| `fail_on_errors` | No | `true` | Fail CI if critical errors are detected (leaked secrets always fail) |
| `endpoint` | No | `https://stepguard.tanssor.com/api/audit` | StepGuard API endpoint |

## Data Leaving Your CI Runner

This Action sends an HTTP `POST` request to `https://stepguard.tanssor.com/api/audit` containing:
- The JSON contents of the file specified by `file` (`payload`)
- Numeric `monthly_issue_events` and `usd_per_10k_steps` settings

No repository source code, git credentials, environment variables, or GitHub tokens are transmitted.

**Warning:** if your exported rules contain leaked secrets, this Action transmits the file contents to the StepGuard API to detect them. Review the export before committing it to a public repository — a committed secret is already exposed regardless of this Action.

## Limitations

- Step and cost figures are estimates from rule structure and your `monthly_issue_events` input, not Atlassian billing data; actual per-step charges depend on your Jira plan and usage.
- Secret detection is static pattern matching (known token/webhook formats); it does not guarantee absence of other credential types.
- Loop-risk and trigger-collision checks are static heuristics over the exported rules; they do not simulate live rule execution.

## Links

- Web Auditor & Documentation: https://stepguard.tanssor.com
- Per-Step Billing Calculator: https://stepguard.tanssor.com/jira-per-step-billing-calculator
- Secret Scanner: https://stepguard.tanssor.com/jira-automation-secret-scanner
- Loop Detector: https://stepguard.tanssor.com/jira-automation-loop-detector
