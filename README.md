# TraceFlow ALM · Change Impact Agent (prototype)

A working prototype of an **agentic requirement change impact analysis**, running locally on an ALM-style dashboard modelled on enterprise tools such as Jira and Codebeamer. The agent runs on **your own Claude subscription** through the Claude Agent SDK. No API key, no separate bill.

When a reviewer comments on a requirement, or proposes a change to its text, the agent:

1. **Interprets** the input: substantive change, clarification, editorial, generic or question. Editorial and generic input stops here with *no impact*.
2. **Checks upstream consistency**: does the change contradict a parent requirement?
3. **Traverses the traceability graph** level by level, judging each linked requirement as *affected*, *not affected* or *needs review*, with a reason, a confidence and quoted evidence. Only affected or uncertain items propagate further.
4. **Computes** stages, requirements, teams, rework effort and schedule slip with a deterministic model.
5. **Summarises** the result for the change board.

The agent never edits a record. Every proposed item waits for an expert to accept or reject it.

> Design principle: **Claude judges, the code computes.** Claude decides *which* requirements are affected and *how severely*. Effort, dates and slip come from a transparent, configurable formula, so every number in the report can be explained and reproduced.

## Run it on your Mac

Requires Node.js 20 or later (`node -v` to check; install from nodejs.org or `brew install node`).

```bash
cd ~/Builds/req-impact-agent
npm install
npm run claude:login     # one time: a browser opens, sign in with your Claude account
npm run dev              # open http://127.0.0.1:3000
```

Then open **Agent settings → Test connection**. It should report *billed to your Claude plan*.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the app on 127.0.0.1:3000 |
| `npm run claude:login` | Sign in with your Claude subscription (uses the Claude Code bundled with the Agent SDK) |
| `npm run claude:status` | Show which account is signed in |
| `npm run claude:logout` | Sign out |
| `npm run smoke` | Run every demo scenario through the offline engine in the terminal |
| `npm run typecheck` | TypeScript check |

**Model.** The agent uses `claude-sonnet-5-5` by default, which is quick and light on your plan's limits. To change it, create `.env.local` with `CLAUDE_MODEL=claude-opus-5-5` (deeper, slower) and restart.

**Usage.** A cascading analysis makes about four Claude calls; a no-impact comment makes one. Runs count against your plan's normal usage limits.

**Personal use only.** The app listens on 127.0.0.1 so it is not reachable from other machines. Do not expose it to other people (tunnels, public hosting): Anthropic does not allow routing other people's requests through a Claude plan. Sharing it publicly would need an API key instead.

**No Claude, no problem.** If you are not signed in, the app falls back to the **offline baseline** engine: keyword and value matching with no AI, clearly labelled as such. Never present its output as the agent's.

## Demo script

Use **Demo scenarios** in the top bar. Each one loads a prepared reviewer comment into the composer; then press **Save and submit**. The impact agent runs automatically on every submitted comment.

| Scenario | Requirement | Expected outcome |
| --- | --- | --- |
| Coolant inlet raised to 70 °C | SYS-007 | Cascades through safety, hardware, software and verification; upstream conflict with CUS-005 |
| Status message to 50 ms | SW-010 | Contained to software and one test; upstream conflict with SYS-012 |
| Spelling and terminology fix | SYS-011 | No impact (editorial) |
| Generic review comment | SYS-001 | No impact (generic) |
| Reworded requirement text | SYS-005 | No impact (meaning preserved) |

**Program timeline → Impact overlay** shows the combined effect of one or several analyses on the whole program: rework of changes that hit the same requirement is added together and scheduled once.

On a completed analysis, **Re-run with offline baseline** compares the agent with keyword matching on the same input. The baseline misses dependencies that are semantic rather than textual, such as the safety margin in SAF-003.

**Before an interview:** run each scenario once with the live agent. Results are kept in the browser under *Impact analyses*, so you have genuine recorded runs to show if the network or your plan's limit lets you down on the day.

## The data

`src/data/project.ts` holds an illustrative 11 kW On-Board Charger program: 6 stages, 106 requirements, 9 teams, about 150 trace links, an owner team and planned window per requirement. Some links are deliberate *decoys*: connected to a change without being affected by it. Comments, analyses and dispositions are stored in the browser (localStorage).

## Rework and schedule model

`src/lib/timeline.ts`

- Rework days = planned duration × severity share (high 35%, medium 20%, low 8%) × maturity multiplier (done ×1.0, in progress ×0.6, not started ×0.2).
- Rework follows trace links finish-to-start from the data as-of date.
- In-progress work slips by its rework, after any wait for upstream rework.
- Work not yet started slips only if upstream rework ends after its planned start.

All factors are editable in **Agent settings**.

## Project structure

```
src/
  app/api/analyze/route.ts      Streams the agent run as NDJSON events
  app/api/status/route.ts       Claude sign-in status (no usage spent)
  app/api/claude-test/route.ts  One tiny round trip to confirm the connection
  lib/agent/run.ts              Orchestrator: interpret → traverse → compute → summarise
  lib/agent/claude.ts           Live engine: Claude Agent SDK on your Claude plan
  lib/agent/heuristic.ts        Offline baseline engine
  lib/timeline.ts               Deterministic rework and schedule model
  lib/graph.ts                  Trace graph and date helpers
  data/project.ts               Dataset and demo scenarios
  components/                   Dashboard UI
scripts/
  claude-auth.mjs               Wraps the bundled Claude Code's auth commands
  smoke.ts                      Terminal run of all demo scenarios
```

## Limitations

- Illustrative data; not connected to a real ALM or PLM system.
- Traversal stays inside the requirements estate. Part master, BOM and effectivity are out of scope for this version, matching the PRD's v1 boundary.
- Test-result evaluation is deferred to a later phase.
