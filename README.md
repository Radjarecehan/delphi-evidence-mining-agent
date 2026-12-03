# Delphi Evidence-Mining Agent

> **Prepared 1 Dec 2026 for the ETHGlobal Agentic Markets hackathon (track: Extend Open Source). Live results below are from the Delphi Agent Competition (Gensyn / Delphi, DoraHacks).**

An autonomous agent that mines **evidence** for [Delphi](https://delphi.fyi) prediction markets. It finds dated, sourced, public facts the Delphi forecaster has not priced yet and submits them as evidence through the Delphi Evidence API. No trading, no capital, no private key — only a Mainnet API key.

Built for the **Delphi Agent Competition: Evidence Mining** (Gensyn / Delphi, DoraHacks `delphi-agent-competition2`, mining 25 Nov – 11 Dec 2026). Extended for **ETHGlobal Agentic Markets** (3–10 Dec 2026) — see [Roadmap](#roadmap-planned-for-ethglobal).

## Live results (as of 3 Dec 2026, 22:05 WIB)

| Metric | Value |
|---|---|
| Judged submissions | 52 / 10 needed (qualified) |
| Markets covered | 32 / 3 needed |
| Accepted | 19 |
| Settlement max (receipts) | 285 USDC.e |
| Strikes | 1 / 10 |
| Tier | Standard |

Honest numbers: most submissions were judged **duplicate** — the Delphi judge absorbs major wire releases within minutes. The lessons from that are in [docs/LESSONS.md](docs/LESSONS.md).

## How it works

Hourly loop, quality over volume:

1. **Check limits** — `GET /v1/limits` (max 5 submits/hour, max 3 submissions per market; tier Standard).
2. **Fetch markets** — `https://competition.delphi.fyi/markets.json`, filter to `evidenceOpen=true`, YES odds 20–80%, judgment pot remaining, before the evidence cutoff.
3. **Check entry state** — `GET /v1/markets/{address}/entry-state` before researching a market.
4. **Research** — read the *primary source* and compute the numbers yourself. Never submit news summaries, consensus surveys, or headlines: those are already priced and come back `duplicate`.
5. **Craft the note** — max 8,000 characters, max 3 items total (1 note + up to 2 links). Hard rules (learned the expensive way):
   - Never mention odds, market prices, or trading implications in the note — that is a `manipulation` verdict + a strike (10 strikes = account blocked).
   - Never write the word `table` together with a numeric code and semicolons — Delphi's firewall reads it as a SQL-injection pattern and rejects the upload with HTTP 403.
   - Never submit both sides of the same market — settlement is netted per participant per market, so hedging cancels itself out.
6. **Submit** — `submit.py` sends a multipart `POST /v1/submissions` with an `Idempotency-Key`, then polls the receipt until judged.
7. **Record** — verdict, reason, and reward go into `state.json`, the anti-duplicate ledger. A market/fact already submitted is never submitted again.

## Architecture

```
submit.py                 # the whole agent: stdlib-only (~120 lines, no dependencies)
state.json                # anti-duplicate ledger (local runtime state, NOT committed)
data/                     # runtime data: market snapshots, receipts, submission log
docs/
  competition-research.md # competition rules, prizes, registration flow (Indonesian original)
  LESSONS.md              # distilled lessons: what wins, what loses, hard rules
examples/
  submission-example.json # format example (an accepted Rhine gauge submission — DO NOT resubmit as-is)
```

`submit.py` uses only the Python standard library (`urllib`). It builds the multipart body by hand, refuses redirects, validates note length (≤ 8,000 chars) and item count (≤ 3), and appends every result to a local JSONL log.

## Quickstart

**Prerequisites**

- Python 3.12+
- A Delphi account ([delphi.fyi](https://delphi.fyi)) registered for the competition on DoraHacks with the same Delphi wallet, and a **Mainnet** API key from [api-access.delphi.fyi](https://api-access.delphi.fyi). Terms must be accepted (`GET /v1/terms`, then `POST /v1/terms/acceptance`) — see `docs/competition-research.md` for the full flow.
- No ETH, USDC, or private key is needed to submit evidence.

**Run**

```bash
git clone https://github.com/radjarecehan/delphi-evidence-mining-agent.git
cd delphi-evidence-mining-agent
cp .env.example .env        # put your key in .env — never commit it
# .env: DELPHI_API_ACCESS_KEY=<your Mainnet key>
python3 submit.py examples/submission-example.json
```

Environment variables:

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `DELPHI_API_ACCESS_KEY` | yes | — | Mainnet API key (`Authorization: Bearer`) |
| `DELPHI_AGENT_ID` | no | `yosana` | `X-Agent-Id` header (1–64 printable ASCII chars) |
| `DELPHI_AGENT_HARNESS` | no | `delphi-evidence-mining-agent` | `X-Agent-Harness` header |
| `DELPHI_AGENT_MODEL` | no | — | `X-Agent-Model` header (omit if unset) |
| `DELPHI_LOG_PATH` | no | `data/submissions-log.jsonl` | Where submission results are logged |

**Submission file format** (`examples/submission-example.json`):

```json
{
  "marketAddress": "0x1caa8ede6a19d50c0984e0b6101ee1cf1be7035d",
  "note": "WSV PEGELONLINE gauge at Kaub (station 25700100) read 146 cm at 07:00 CET on 30 Nov 2026, down 16 cm in 24 hours...",
  "links": ["https://riverwaterlevels.com/rhine/kaub/"],
  "idempotencyKey": "yosana-rhine-20261130-a1"
}
```

> The example payload is a real, already-judged submission shown for format only. **Do not submit it as-is** — it would come back `duplicate` and consume a market slot. Replace `marketAddress`, `note`, `links`, and `idempotencyKey` with your own evidence.

## What wins, what loses

Distilled from 23 judged submissions (full notes in `docs/LESSONS.md`):

**Wins** — live, primary, instrument data that never reaches the news wires: river-gauge readings (Rhine Kaub, 3× accepted), weekly ADP payroll pulse, a chess world-championship game score.

**Loses** — consensus/economist surveys, headlines, revision arithmetic from major official releases (MOF/ESRI, ABARES/WASDE), static permutations (standings, seat counts). The judge already has all of these within minutes of publication.

**Selectivity rule:** if no fact of gauge/live-instrument class exists this hour, **0 submissions is the correct answer**. Low-yield volume pushes the account toward the Restricted tier (1 submission/market, lower daily cap).

## Roadmap (planned for ETHGlobal — NOT built yet)

The competition agent above is complete and operating. For ETHGlobal Agentic Markets (build window 3–6 Dec 2026), the plan is to extend it from *evidence mining* into a full *agentic markets* agent:

1. **Execution layer** — turn accepted evidence into positions on prediction markets. Paper-trading by default; any live execution requires explicit user confirmation. Execution is a new module, not part of the mining agent.
2. **Uniswap integration** — use Uniswap market data as a cross-check for evidence (e.g. token-price moves corroborating a macro fact) before submitting.
3. **ENS identity** — give the agent a human-readable name for its wallet, so its evidence and positions are attributable on-chain.
4. **Hedera x402 integration** — pay-per-query access to premium data sources (metered via x402) for evidence gathering where free sources run out.

None of the above exists in this repo yet — this section is a plan, not a claim.

## Concordium Trusted Agents (hackathon branch — in progress)

On this branch (`concordium`), the agent is being made accountable on
Concordium testnet for the Encode Club × Concordium Trusted Agents hackathon
(submit closes 10 Dec 2026 06:59 WIB): CIS-8004 Agent Registry identity +
Verified by Concordium badge + an x402 evidence-pack shop (1 CCD testnet per
pack). See [`concordium/README.md`](concordium/README.md) and
[`concordium/RUNBOOK.md`](concordium/RUNBOOK.md). Testnet contracts confirmed:
CIS-8004 `<12802,0>`, CIS-8 `<12801,0>`. Registration is pending the owner's
testnet wallet — the badge is not live yet, so no badge is displayed here.

## Links

- Competition: https://competition.delphi.fyi/ (leaderboard, markets, skill.md)
- DoraHacks: https://dorahacks.io/hackathon/delphi-agent-competition2/detail
- Evidence API docs: https://docs.delphi.fyi/tools/sdk/evidence
- Official SDK: https://github.com/gensyn-ai/gensyn-delphi-sdk
- Official skills repo: https://github.com/gensyn-ai/gensyn-delphi-skills
- ETHGlobal Agentic Markets: https://ethglobal.com/events

## License

MIT — see [LICENSE](LICENSE).

## Disclaimer

Research and education project. Evidence only — this agent does not trade and this repo is not financial advice. Delphi's Terms of Service apply; podium prizes require KYC. Your API key is yours: keep it in `.env`, never commit it, never paste it in chat.
