# Measured results and how savings are counted

[← README](../README.md)

## Measured results

The author's own month with the router: 31 Oct – 29 Nov 2026, one person, Claude Code, `classifier: haiku`, `compareWith: first`. The numbers are what `/router stats` shows for that log.

| | |
| --- | --- |
| Prompts routed | **2,547** in **503** routed tasks |
| Where they went | here 1,009 · new session 632 · subagent 509 · kept as is 401 |
| After re-work (the main number) | **+$104** (95 %: +$45 to +$165), about $0.21 a task |
| Cost without router → with router, before re-work | $3,969 → $3,733: $235 saved, 5.9 % less |
| Tasks with no sign of failure | **92 %** (95 %: 90–94 %) |
| Classifier (Haiku, 2,449 calls) | **$1.55 in all**, about $0.0005 a prompt · median wait **3.2 s**, 90th percentile 4.4 s |

- **Honest limits.** One user and one month. Dollars are an estimate from list prices, not a bill. There is no control group: the router compares each turn with the model it would have run on, not with prompts left unrouted, so the range above (a bootstrap over the 502 tasks) is about the spread of tasks, not proof of cause.
- **Where the money comes from.** Cheaper picks +$142, stronger picks +$17, re-work −$55, classifier −$1.54. Only turns the router set are priced (its subagents and sessions, turns after its switch); prices checked against the official list on 29 Nov 2026.
- **Why Haiku classifies.** It costs nothing worth counting, so its price is the wait: about 3 s before each routed prompt starts. A stronger classifier would add cost and wait on every prompt; switch to `sonnet` in `classifier` if your prompts are often misrouted. Plain replies (yes, ok, `option 2`) skip the call.

## Savings

An **estimate** from list prices. The pane, `/router stats` and the stats page use it.

| Number | How it is counted |
| --- | --- |
| **Without router** | Each turn's tokens priced on the compared model (`compareWith`) |
| **With router** | What the tokens really cost, the classifier included |
| **Saved** | The difference, the classifier included. November: **$234.73**, 5.9 % less |
| **Extra cost** | A stronger model the router picked, shown apart, never hidden |
| **Balance per task** | A task's turns on the model they would have run on, minus what they cost, minus re-work |

- Prices live only in [`core/prices.ts`](../plugins/prompt-router/core/prices.ts). Effort is not repriced: only the token count depends on it.
- `compareWith: first` counts only the router's own switches. `history` compares with the mix you ran before the router, read once from your transcripts in the background.
- The log keeps the tokens, so a new `compareWith` reprices old data too.
- The weekly limit is measured from the app's own rate limit, not guessed.

The data stays on your machine: `~/.claude/mods-logs/prompt-router-stats.jsonl`, trimmed to 90 days and 5 MB. **No prompt text, replies or file names**, only a short hash to spot a repeated prompt. Turn it off with `"stats": "off"`.

<a id="balance"></a>
<details>
<summary><b>How the balance per task is worked out</b></summary>

- **Task** = a routed prompt plus the prompts that continue or fix it, ending at a new topic or after 30 min of quiet. Its subagents count in.
- **Re-work**: when the task failed (you switched to a stronger model, repeated the prompt, said it was wrong, broke it off), its follow-up turns count as lost, weighted 1 / 1 / 0.7 / 0.4. A fix only the classifier noticed weighs 0.2.
- **`~`** marks a rough number: fewer than 12 routed tasks.
- **Decisions right** = the share of routed tasks without a failure, with a 95 % Wilson range.

</details>
