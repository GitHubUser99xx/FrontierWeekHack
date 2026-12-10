<img width="990" height="150" alt="Microsoft Agent-a-thon_banner_WEB_990x150" src="https://github.com/user-attachments/assets/5f550061-077d-421c-bba2-4a5820e72fad" />

# Build and Scale AI Agents with Microsoft Foundry- Architect level 
 
# Aviation Predictive AI Analytics

Aviation Predictive AI Analytics is an agentic maintenance triage prototype. It detects abnormal pressure readings, routes flagged cases for evidence-based diagnosis, and gives engineers a draft they can inspect before making a decision. The design adapts the **ClaimSight pattern of triage followed by specialist review** to aviation: screen every case, investigate only when warranted, and leave final approval with a human.

## How the workflow works

**Readings → Input Validation → Anomaly Detection → Conditional Diagnosis → Draft Report → Human Review**

1. **Anomaly Detection Agent:** Checks validated readings against a deterministic threshold and identifies the qualifying sample. A **Normal Case** ends here; diagnosis is skipped.
2. **Fault Diagnosis Agent:** Receives the flagged reading, units, severity, and threshold result rather than reprocessing the entire case. Its job is to assess whether the available evidence supports a cause. If it does not, the **Critical** status is preserved and the draft reports **Cause Unconfirmed**.
3. **Orchestration and Human Review:** The orchestrator controls validation, routing, handoffs, and report assembly. Invalid or contradictory results are routed for review rather than classified as normal. The demo shows **Pending Engineer Review**; in production, a qualified engineer would verify the readings and supporting evidence and approve the specific report version. Neither agent can authorize maintenance.
4. ** Test and verify the workflow

Open the dashboard and check both cases:

| Case | Expected result |
| --- | --- |
| **Normal** | The workflow skips the Fault Diagnosis Agent. |
| **Critical — missing evidence** | Sample 4 at 10.0 bar is the first reading to meet the demo threshold (≥ 10.0 bar). The case stays **Critical**, reports **Cause Unconfirmed**, and remains **Pending Engineer Review**. |

Check the sensor chart, workflow replay, and engineer handoff—not just the final status. These checks verify the exported results shown in the dashboard; they do not invoke live Microsoft Foundry agents or test an approval action.

## Automated dashboard tests

From the repository root, run:

```bash
cd web
npm install
npm test
```

**Verification: All 13 dashboard tests passed, the Vite production build succeeded, and the deployed dashboard served both the Normal and Critical cases.”
## Technology stack

| Technology | Role |
| --- | --- |
| Python | Runs the scripted workflow, applies the threshold and routing rules, and exports results to `web/public/cases.json`. |
| React | Displays the sensor chart, workflow replay, and engineer handoff by loading `/cases.json`. |
| Vite | Runs the React development server with fast updates during editing and builds the static frontend for deployment. It does not run the agents. |
| Vercel | Hosts the built dashboard. The hosted app replays exported results rather than invoking live models. |
| Microsoft Foundry | Provides the architectural patterns and the planned path for live agent execution, knowledge retrieval, tracing, and evaluation. |

## Why the architecture is efficient and reliable

The workflow uses deterministic logic for numerical checks and reserves AI reasoning for evidence assessment. Normal Cases skip diagnosis entirely, while flagged cases pass a focused finding to diagnosis so it does not repeat detection. A shared case ID connects the readings, routing decision, and review status so the workflow can be inspected as one case. The prototype demonstrates two expected outcomes: **Normal → Diagnosis Skipped** and **Critical with insufficient evidence → Cause Unconfirmed → Pending Engineer Review**.

The separation between orchestration, agent roles, and presentation lets each part be tested or changed independently. The dashboard can scale separately from live agent execution, and the same expected outcomes can be checked again when prompts, rules, or models change. The replay demonstrates routing and uncertainty handling; production readiness still requires repeatable live runs, evaluation of retrieved evidence, monitoring of failures and latency, and authenticated engineer approval.

