<div align="center">

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.svg"><img src="docs/images/hero-light.svg" alt="Claude Turnout: the right place, model and effort for every prompt. Measured: $103.50 saved this month after re-work." width="100%"></picture>

<h1>🧭 Claude Turnout</h1>

**Before the agent starts, it decides where each prompt should run (this chat, a subagent or a new session) and on which model and effort. Savings are measured per task, with re-work counted against them.**

![version](https://img.shields.io/badge/version-1.3.0-blue?style=flat-square)
![license](https://img.shields.io/badge/license-MIT-green?style=flat-square)
![Claude Code](https://img.shields.io/badge/Claude_Code-mod-d97757?style=flat-square)
![OpenCode](https://img.shields.io/badge/OpenCode-experimental-4b5563?style=flat-square)

</div>

**What it costs:** one Haiku call per prompt, about **$0.0005** and a median **3.2 s** wait (90th percentile 4.4 s). Plain replies like *yes*, *ok* or *option 2* skip the call.
**What it saved:** **+$104** in the author's month after re-work (95 %: +$45 to +$165), $235 (5.9 %) before it. One user, list prices, details [below](#measured-results).

![A prompt unrelated to the chat: the router asks "Where should this go?" and the work goes to a new session](docs/images/demo.gif)

## Why

Every reply in a long chat re-reads the whole context, so a side question there costs more than it should. Opus on a rename wastes money, Haiku on a race condition wastes time. The router makes one small classifier call per prompt and tells the agent where the prompt belongs and which model and effort it needs:

- **Where:** stays here, goes to a subagent (short result back, context stays small) or to a new session (unrelated work, or new work in a full chat; going on with the chat's work stays here).
- **Model:** a new chat starts on Sonnet and goes to Opus only when its first task needs it (`startModel`); the router never starts the main chat on Haiku. Haiku, Sonnet, Opus or Fable for subagents and sessions. A prompt that fits another model goes to a subagent, so the chat's model and cache stay as they are.
- **Effort:** low to max, judged per prompt. A one-level change is made for you with a toast (`/router undo` puts it back); a bigger jump is asked first.
- **You decide:** subagents and new sessions are asked first by default; `auto` acts and says so in one line. `/router skip` sends your next prompt past the router.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/how-it-works-dark.svg"><img src="docs/images/how-it-works-light.svg" alt="Your prompt goes to the classifier, one small call per prompt. It is kept as is, stays here, goes to a subagent or to a new session. ask: you pick. auto: applied, with a short notice." width="100%"></picture>

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/features-dark.svg"><img src="docs/images/features-light.svg" alt="Nine features: routes every prompt, picks model and effort, never breaks your cache, watches the context, shows what it saved, cache countdown, a pane beside the chat, no call for plain replies, local with your rules" width="100%"></picture>

## Install

**Claude Code**

```
/plugin marketplace add Viktorooos/turnout
/plugin install turnout@turnout
```

Open a new chat and type as usual. `/router panel` opens the pane with savings and settings. Tip: set `project` to what your chats are about ([all settings](docs/settings.md)).

**OpenCode** *(experimental: unit-tested, not yet run live; please report what breaks)*

```bash
git clone https://github.com/Viktorooos/turnout.git
node turnout/adapters/opencode/install.ts
```

Restart OpenCode, then `/router stats`.

Uninstall: `claude plugin uninstall turnout@turnout`, or `install.ts --uninstall` for OpenCode.

## What you see

When a prompt does not belong in this chat, the agent asks before it starts:

```
╭─ Turnout ───────────────────────────────────────────╮
│ Where should this go? It is an unrelated feature, so a    │
│ fresh session fits.                                       │
│   › New session (Sonnet · medium)      ← recommended      │
│     Subagent (Haiku · low)                                │
│     Do it here (Low)                                      │
│     Do it here (keep Medium)                              │
╰───────────────────────────────────────────────────────────╯
```

A one-level effort change needs no question: `Effort: Low (was Medium), small follow-up to the last fix · /router undo`.

<table>
<tr>
<td width="50%" valign="top"><img src="docs/images/effort-undo.gif" alt="A small follow-up: effort goes from Medium to Low with a note, and /router undo puts Medium back" width="100%"></td>
<td width="50%" valign="top"><img src="docs/images/subagent.gif" alt="A code search goes to a Haiku subagent: only its summary comes back and the chat's context barely grows" width="100%"></td>
</tr>
</table>

`/router panel` opens the pane beside the chat (Claude Code): what the router saved, this chat's model, effort and context, the cache countdown and every setting. Savings are the author's measured November, the rest is sample data ([more](docs/details.md#the-pane)).

<table>
<tr>
<td width="50%" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/pane-saved-cache-dark.svg"><img src="docs/images/pane-saved-cache-light.svg" alt="You saved $103.50 this month after re-work, 3 % less (the author's measured November), with a per-day line, and the Continue here cache countdown" width="100%"></picture></td>
<td width="50%" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/pane-this-chat-dark.svg"><img src="docs/images/pane-this-chat-light.svg" alt="This chat: model, effort and context fill; What you got: tokens kept out, cheaper picks, weekly limit" width="100%"></picture><br><br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/pane-settings-a-dark.svg"><img src="docs/images/pane-settings-a-light.svg" alt="Settings: Router on or off, and Model and effort" width="100%"></picture></td>
</tr>
</table>

## Compared

From each project's README, November 2026. Corrections welcome.

| | This router | [claude-router](https://github.com/alexei-led/claude-router) | [claude-code-router](https://github.com/musistudio/claude-code-router) | [workweave/router](https://github.com/workweave/router) | [NadirClaw](https://github.com/doramirdor/NadirClaw) |
| --- | --- | --- | --- | --- | --- |
| Runs as | Claude Code mod, OpenCode plugin | Claude Code plugin | local gateway | proxy, self-hosted or hosted | local proxy |
| Model per prompt | ✅ | ✅ | by your rules | ✅ | ✅ |
| Effort per prompt | ✅ | ✅ | — | — | — |
| Chat / subagent / new session | ✅ | — | — | — | — |
| Other providers | OpenCode only | via a separate proxy | ✅ many | ✅ | ✅ many |
| Classifier | Haiku call, ~3.2 s | LLM call or local Ollama | rules, no classifier | HMM, embeddings | local embeddings, ~10 ms |
| Savings | measured per task, re-work counted | estimated, not measured | per-request cost | — | `nadirclaw savings` |

Where they win: proxies work with any client and many providers, NadirClaw classifies in milliseconds, claude-router has more classifier backends. This router is for people who stay in Claude Code and want the chat itself kept small.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/platforms-dark.svg"><img src="docs/images/platforms-light.svg" alt="Claude Code, OpenCode and orchestrators that run the real claude, compared" width="100%"></picture>

<a id="measured-results"></a>
## Measured results

The author's month, 31 Oct – 29 Nov 2026, Claude Code, `classifier: haiku`:

| | |
| --- | --- |
| Prompts routed | **2,547** in **503** tasks |
| After re-work | **+$104** (95 %: +$45 to +$165) |
| Without → with router, before re-work | $3,969 → $3,733: $235 saved, 5.9 % less |
| Tasks with no sign of failure | **92 %** |
| Classifier, all calls | **$1.55** |

One user, one month, list-price estimates, no control group. Method, ranges and where the money comes from: [docs/savings.md](docs/savings.md).

**What the saving is measured against.** The model you would have started the work on yourself: each chat's first model, and for a subagent the main chat's model. That is the closest to what you would really pay without the router: 5.9 % ($235) over the month, about 2.6 % (+$104) after re-work. The `compareWith` setting picks another baseline: a fixed model and effort (`opus-medium` = "always Opus") or `history`, your model mix from before the router (Claude Code only).

**Compared with other routers' numbers.** Most report savings against always using the priciest model, count only the prompts they re-routed, route to cheaper models from other providers too, and take nothing off for re-work. Counted that way (only re-routed turns vs. always Opus), the same data shows **29 %**. The difference comes from the baseline, not the router.

**On a subscription** the saving shows as a weekly limit that lasts longer, not as money: the pane shows it as a share of the limit, assuming the limit moves with list price.

## FAQ

**How long does it add?** A median 3.2 s per routed prompt for the Haiku call. Plain replies and slash commands skip it.

**What does it cost?** About $0.0005 per prompt with Haiku, $1.55 for the author's 2,449 calls.

**How do I turn it off?** `/router off` (remembered), or `/router skip` to send just the next prompt past it. (A leading `!` is Claude Code's bash mode; the router leaves those lines alone.) Uninstall as above.

**What if the classifier fails or times out?** The prompt runs unchanged in this chat, as if the router were off. The error goes to the mod's log.

**What data is stored?** Only on your machine: `~/.claude/mods-logs/turnout-stats.jsonl`, decisions and token counts, trimmed to 90 days and 5 MB (`"stats": "off"` turns it off), and `turnout.log` beside it, errors and each prompt's length and pick. No prompt text, replies or file names in either. The only thing sent anywhere is the classifier call to your own model provider.

**It asks even though I set `auto`.** Options are read when a session starts: open a new chat. `/router` shows every value and where it came from.

More: [docs/details.md](docs/details.md) (how it works, the pane, platforms, commands, development, more FAQ) · [docs/settings.md](docs/settings.md) (every option, your own rules, models and effort) · [docs/savings.md](docs/savings.md) (method and measured results) · [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE) © 2026 Viktor Kadeřábek
