# Settings

[← README](../README.md)

Same keys on every platform, except where marked. The first value is the default. **Rec.** is what the pane recommends.

| Option | Values (default first) | Rec. | What it does |
| --- | --- | --- | --- |
| `project` | text, empty | set it | What your chats are about. Empty: a software project. |
| `rules` | text, empty | | Your own routing rules. They win over the built-in ones. |
| `language` | `auto`, or a language name | | Language of the reason and the questions. `auto`: each prompt's language. |
| `classifier` | `haiku`, `sonnet`, `opus` (OpenCode: `light`, `standard`, `strong`) | `haiku` | The model that makes the call on every prompt. Haiku measured: about $0.0005 and 3.2 s per prompt (see [Measured results](savings.md#measured-results)). |
| `effortDetection` | `auto`, `ask`, `off` | `auto` | The effort for a prompt that stays here. `auto`: any change is made with a toast (`/router undo` puts it back), never asked; only max is always asked. `ask`: every change is asked. |
| `firstChatDetection` | `ask`, `auto`, `off` | `ask` | The model on a new chat's first prompt. |
| `startModel` | `sonnet`, `opus` | `sonnet` | The model a new chat starts on unless its first task clearly needs the other. `sonnet`: Opus only for new logic, debugging, review or risky work; a later prompt that needs Opus goes to an Opus subagent. `opus`: Sonnet only for clearly mechanical or explaining work. The main chat never starts on Haiku or Fable. |
| `midChatModelDetection` | `ask`, `auto`, `off` | `ask` | A later prompt that fits another model. `ask`: Subagent or Stay here. `auto`: the agent picks and says which. |
| `subagentSuggestions` | `ask`, `auto`, `off` | `ask` | A self-contained task. `auto`: the subagent starts right away. `off`: stays here. |
| `sessionSuggestions` | `ask`, `auto`, `off` | `ask` | An unrelated task or a full chat. A new session never starts on Haiku: a Haiku pick goes to Sonnet. `auto`: a chat past `newSessionAt` gets no question; the desktop app shows a card (New session / Do it here) and a toast, again only 10 points later; OpenCode starts the session itself. The share counts against where the engine compacts the chat, and a toast after the turn that crosses it says so before compaction. In a chat past the share whose cache lapsed, the desktop app offers the prompt as a new session before it is sent (nothing is read again), with the chat's first and last prompts as background; Do it here sends it here as typed. Where no session can be started, the prompt goes back in the box and a toast says to send it in a new session, or press Enter to send it here. `off` turns this off too. |
| `newSessionAt` | `50%`, `10%` … `100%` in steps of 10 | `50%` | Past this share of the context window, new work that would stay here is offered as a new session. Going on with the chat's work stays here while the cache is warm; once it lapsed, the prompt is held back (see `sessionSuggestions`). |
| `notifications` | `on`, `off` | `on` | A toast after an automatic change, and a footer label in Claude Code. |
| `stats` | `on`, `off` | | Claude Code. Logs decisions and token use for the [savings](savings.md#savings). |
| `openPane` | `off`, `on` | `off` | Claude Code. Opens the pane when a session starts. |
| `compareWith` | `first`, `<model>-<effort>`, `history` | `first` | What the savings are measured against. `history` is Claude Code only. |
| `savingsIn` | `limit`, `money` | `limit` | Claude Code. The saving as a share of your weekly limit, or dollars. |

`/router` shows every option, its value and where it came from.

<details>
<summary><b>Where options live, and examples</b></summary>

**Claude Code**, `~/.claude/settings.json`:

```json
"pluginConfigs": {
  "turnout@turnout": {
    "options": {
      "project": "a React web app and a Node.js backend",
      "rules": "Database migrations: opus, high.",
      "effortDetection": "auto",
      "firstChatDetection": "auto"
    }
  }
}
```

The `/plugin` Configure dialog lists a shorter set of values (`sessionSuggestions` `ask`/`off`, `newSessionAt` `off`, `40%` … `70%`). The pane and `settings.json` take every value above.

**OpenCode**, `~/.config/opencode/turnout.json` (written by the installer):

```json
{
  "classifier": "light",
  "effortDetection": "auto",
  "newSessionAt": "50%",
  "models": { "light": "anthropic/claude-haiku-5-5", "standard": "anthropic/claude-sonnet-5-5", "strong": "anthropic/claude-opus-5-5", "top": "anthropic/claude-fable-5-1" },
  "variants": { "low": "low", "medium": "medium", "high": "high", "xhigh": "xhigh", "max": "max" }
}
```

| OpenCode key | What it does |
| --- | --- |
| `models` | `provider/model` per tier, any provider, mixed if you like |
| `variants` | The model variant per effort level; `""` uses the model's default |
| `timeoutMs` | The classifier's time limit, plugin options in `opencode.json` only (default 20000) |

Instead of the JSON file you can list the shim in `opencode.json` with its options. Move it out of `plugins/` first, or it loads twice.

</details>

<details>
<summary><b>Your own rules</b></summary>

`rules` is plain text appended to the classifier's prompt. Write it like a note to a colleague:

```
Database migrations: opus, high.
Payments, vouchers, auth: opus, high.
Copy changes on the marketing site: haiku, low.
```

Name the tier either way: `haiku`/`sonnet`/`opus`/`fable` or `light`/`standard`/`strong`/`top`.

</details>

<details>
<summary><b>No questions at all, and old option names</b></summary>

- No questions about effort or model: `effortDetection` and `firstChatDetection` `auto`, `midChatModelDetection` `off`. To stop "Where should this go?" too: `subagentSuggestions` and `sessionSuggestions` `off`.
- `effortMode` is now `effortDetection`. `modelMode` is now `firstChatDetection`, and `modelMode: off` also turns off `midChatModelDetection`. An old key counts only when the new one is missing.

</details>

## Models and tiers

The router thinks in four tiers. Claude Code maps them to Claude models; in OpenCode the mapping is yours, from any provider.

| Tier | Claude Code | For | Price in / out per 1M | OpenCode default |
| --- | --- | --- | --- | --- |
| `light` | Haiku | Running, reading, searching, short answers | $0.10 / $0.50 | `anthropic/claude-haiku-5-5` |
| `standard` | Sonnet | Mechanical edits by an existing pattern | $2 / $10 | `anthropic/claude-sonnet-5-5` |
| `strong` | Opus | New logic, debugging, review, anything risky | $4 / $20 | `anthropic/claude-opus-5-5` |
| `top` | Fable | Only where Opus at high effort is likely not enough | $10 / $50 | `anthropic/claude-fable-5-1` |

<a id="fable"></a>
Fable is rare on purpose: a new architecture across several layers, a hard concurrency or security problem, a bug two fixes failed to solve, or a deep analysis where a wrong conclusion is costly. Never an everyday feature, a review, payments or a known migration. It is offered only when your platform has it.

## Effort levels

| Level | For |
| --- | --- |
| **low** | Simple work |
| **medium** | The default |
| **high** | Where a hidden mistake costs money, data or trust |
| **xhigh** | Long critical work you hand off |
| **max** | Only when you ask for it, or a one-off irreversible step with a very high cost of a mistake |

Words like *important* or *carefully* never raise it beyond **high** on their own.
