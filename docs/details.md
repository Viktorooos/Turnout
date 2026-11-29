# How it works, the pane, platforms and development

[← README](../README.md)

## How it works

<picture><source media="(prefers-color-scheme: dark)" srcset="images/how-it-works-dark.svg"><img src="images/how-it-works-light.svg" alt="Your prompt goes to the classifier, one small call per prompt. It is kept as is, stays here, goes to a subagent or to a new session. ask: you pick. auto: applied, with a short notice." width="100%"></picture>

| Decision | When |
| --- | --- |
| **keep** | An approval or an answer to the agent's question. Nothing changes. |
| **here** | Builds on what this chat read or changed, is trivial, or the chat is still small. Maybe a new effort. |
| **subagent** | A self-contained read, search, build or test run whose short result is needed here. |
| **session** | Unrelated to this chat, or long mechanical work. In a chat over 60k tokens, even a trivial unrelated task. |

- **No call for plain replies.** Up to five yes / no / ok / thanks / go on words (English, Czech, Spanish, German, French), `option 2`, a number or a letter pass with no classifier call. Slash commands pass too.
- **The cache stays intact.** The chat's model is set only on its first prompt. Later, a prompt that fits another model is offered as **Subagent (model · effort)** or **Stay here**, where only the effort is judged.
- **The classifier sees** your typed text, the chat's first and last few prompts, the start of the agent's last reply, the model, effort and context size.

## The pane

`/router panel` opens it beside the chat (or set `openPane: on`). In a terminal you get a text version. It updates after every reply. Claude Code only. The savings in the pictures are the author's measured November 2026 (see [Measured results](savings.md#measured-results)), the rest is sample data from [`images/generate.mjs`](images/generate.mjs).

<table>
<tr>
<td width="50%" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="images/pane-saved-cache-dark.svg"><img src="images/pane-saved-cache-light.svg" alt="You saved $103.50 this month after re-work, 3 % less (the author's measured November), with a per-day line, and the Continue here cache countdown" width="100%"></picture></td>
<td width="50%" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="images/pane-this-chat-dark.svg"><img src="images/pane-this-chat-light.svg" alt="This chat: model, effort and context fill; What you got: tokens kept out, cheaper picks, weekly limit" width="100%"></picture></td>
</tr>
<tr>
<td valign="top"><b>You saved</b> for Today, 7 days, This month, Last month or Total, with a per-day line (red on a day in the minus). <b>Continue here</b> counts down the chat's cache and shows the next message's price warm or lapsed.</td>
<td valign="top"><b>This chat</b>: model, effort, context fill with a tick where a new session is asked for, last reply and session cost. <b>What you got</b>: tokens kept out by subagents, cheaper picks, the weekly limit measured from the app's rate limit.</td>
</tr>
<tr>
<td valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="images/pane-settings-a-dark.svg"><img src="images/pane-settings-a-light.svg" alt="Settings: Router on or off, and Model and effort" width="100%"></picture></td>
<td valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="images/pane-settings-b-dark.svg"><img src="images/pane-settings-b-light.svg" alt="Settings: Session and More settings" width="100%"></picture></td>
</tr>
<tr>
<td colspan="2"><b>Settings</b>: every option, grouped (Router, Model &amp; effort, Session, More settings), each with one line and the recommended value. Saved into the mod's options; applies to a new chat.</td>
</tr>
<tr>
<td valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="images/pane-details-dark.svg"><img src="images/pane-details-light.svg" alt="Details: router balance, decisions right with a 95 % range, where tasks went" width="100%"></picture></td>
<td valign="top"><b>Details</b>: the per-task <a href="savings.md#balance">balance</a> (negative in red), <b>Decisions right</b> with its 95 % Wilson range, and <b>Where tasks went</b> per model with the cost per task.</td>
</tr>
</table>

## Platforms

<picture><source media="(prefers-color-scheme: dark)" srcset="images/platforms-dark.svg"><img src="images/platforms-light.svg" alt="Claude Code, OpenCode and orchestrators that run the real claude, compared" width="100%"></picture>

| | 🟠 Claude Code | 🔵 OpenCode |
| --- | --- | --- |
| **Runs as** | a mod: desktop app, CLI, VS Code, Remote Control | a plugin: CLI / TUI, desktop |
| **Ask** | dialog | question tool |
| **Switch effort / model** | `switch` tool | `router_switch` tool, held on each message until you move the picker |
| **Subagent** | Agent tool with model and effort | `task` with `router-light` … `router-top` |
| **New session** | `start_session` in the desktop app, a `claude …` command elsewhere | `router_session` tool |
| **Pane, cache countdown, weekly limit** | ✅ | ❌ |
| **Savings** | pane, footer, `/router stats` | `/router stats`, `router_stats` tool |
| **Status** | used daily | unit-tested only, not yet run live |

<a id="opencode"></a>
### 🔵 OpenCode, aligned with Claude Code (experimental)

Both platforms now share one flow, [`core/flow.ts`](../plugins/prompt-router/core/flow.ts). What changed in OpenCode:

| What | Now |
| --- | --- |
| **Questions** | The Claude Code wording, "ACTION FIRST… call the question tool". The line "if the question tool is not available, ask in one short message" is gone. |
| **Declined offers** | Logged at the end of the turn |
| **`subagentSuggestions: auto`** | The subagent starts right away |
| **`sessionSuggestions: auto`** | The new session starts by itself |
| **An offer** | Holds until the next prompt |
| **Taking a subagent offer** | Counts only for a subagent on the offered tier |
| **Classifier** | Told it reads "an OpenCode chat" |

OpenCode needs the V1 plugin API (`@opencode-ai/plugin` 1.19.x). The installer writes a shim to `~/.config/opencode/plugins/prompt-router.ts` that loads the plugin from your clone, so keep the clone where it is.

<a id="orchestrators"></a>
### 🧵 Orchestrators

| Tool | Router | Pane | New session |
| --- | --- | --- | --- |
| Orca, Claude Squad, Conductor, Crystal, Vibe Kanban | ✅ runs inside the real `claude` they start | ❌ | a `claude …` command instead of `start_session` |

Every decision, `ask` or `auto`, subagents and savings work as in Claude Code.

## Commands

| Command | 🟠 Claude Code | 🔵 OpenCode |
| --- | :---: | :---: |
| `/router` — status, this chat's model and effort, every option | ✅ | ✅ |
| `/router panel` (or `pane`) — open the pane | ✅ | |
| `/router stats` — savings as a text table | ✅ (and a page with a 30-day graph) | ✅ |
| `/router off` / `/router on` — turn it off or on, remembered | ✅ | ✅ |
| `/router undo` — put back the effort the router just set | ✅ | |
| `/router skip` — the next prompt goes past the router (OpenCode also takes a leading `!` when it reaches the plugin) | ✅ | ✅ |
| Bash mode lines (`! ls` in Claude Code) are never routed | ✅ | |

Tools the agent calls: `switch` and `test` (Claude Code); `router_switch`, `router_session` and `router_stats` (OpenCode).

## Development

| Run | Command |
| --- | --- |
| Claude Code unit tests | `cd plugins/prompt-router && claude plugin test . && node --test test/node/` |
| Plugin manifest | `cd plugins/prompt-router && claude plugin validate .` |
| OpenCode and shared tests | `node --test adapters/*/test/` |
| README pictures | `node images/generate.mjs` (SVG), `node images/demo.mjs` (GIFs; macOS Quick Look + ffmpeg) |
| Live eval | ask Claude to run `mcp__prompt-router__test` with `file` = `plugins/prompt-router/test/cases.json`, `runs` = `3`, `out` = a TSV, then `python3 -I plugins/prompt-router/test/eval.py <out.tsv>` |

Unit tests use canned classifier replies, no model calls.

| File | What lives there |
| --- | --- |
| [`core/router.ts`](../plugins/prompt-router/core/router.ts) | Classifier prompt, parsing, routing rules, options |
| [`core/flow.ts`](../plugins/prompt-router/core/flow.ts) | What happens after a decision, shared by both platforms |
| [`core/prices.ts`](../plugins/prompt-router/core/prices.ts) | Model prices, the only place with them |
| [`core/stats.ts`](../plugins/prompt-router/core/stats.ts) | Savings, balance, text table, page |
| [`core/panel.ts`](../plugins/prompt-router/core/panel.ts) | The pane's numbers |
| [`hooks/register.tsx`](../plugins/prompt-router/hooks/register.tsx) | Claude Code wiring: dialogs, `switch`, `/router`, the pane |
| [`adapters/opencode/`](../adapters/opencode) | The OpenCode plugin and installer |
| [`.claude-plugin/plugin.json`](../plugins/prompt-router/.claude-plugin/plugin.json) | Version and option definitions |

## More FAQ

<details>
<summary><b>It asks me even though I set <code>auto</code>.</b></summary>

Open a new chat: options are read when a session starts. Run `/router` to see each value and its source. In Claude Code, use the full id `prompt-router@prompt-router` in `pluginConfigs`, and check that no second copy of the mod runs.

</details>

<details>
<summary><b>Why a subagent for a prompt that belongs here?</b></summary>

The prompt fits another model. Switching this chat's model would make it re-read the whole context at full price, so a subagent on that model does it and returns a short result. **Stay here** keeps the model.

</details>

<details>
<summary><b>"You saved" is red with a minus.</b></summary>

In that period the router cost more than it saved, for example stronger picks for hard tasks or a cheap pick that had to be redone. **Details** shows the parts.

</details>

<details>
<summary><b>It never offers Fable.</b></summary>

Only when your platform has it, and only for the rare cases in [Models and tiers](settings.md#fable).

</details>

## Compared with other tools, by kind

| Kind | Examples | What they do | What this adds |
| --- | --- | --- | --- |
| Proxy routers | claude-code-router, LiteLLM complexity router, NadirClaw | Sit between the CLI and the API and send each request to a model or provider | No proxy or API keys: it runs inside Claude Code and also decides **where** a prompt runs |
| Per-prompt plugins | claude-router, better-model, smart-model-router, claude-model-router, Model Advisor | Pick a model (some also effort) per prompt | Chat, subagent or new session; sends a prompt that fits another model to a subagent instead of switching the chat's model, so the prompt cache stays warm |
| Usage trackers | ccusage, Claude-Code-Usage-Monitor | Show what you spent | Show what routing saved per task, with re-work counted against it |

Claude Code itself does not pick effort per prompt (see [model config](https://code.claude.com/docs/en/model-config)).
