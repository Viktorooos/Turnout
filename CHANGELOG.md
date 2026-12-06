# Changelog

## 1.3.0 (2026-12-06)

### Added
- `startModel` (`sonnet`, the default, or `opus`): the model a new chat starts on unless its first task clearly needs the other. Most of the spend is the main chat, and it kept starting on Opus; now Opus is picked on the first prompt only for new logic, debugging, review or risky work, and a later prompt that needs Opus goes to an Opus subagent.

- A long chat whose cache lapsed offers the prompt as a new session right away (the app's card: New session / Do it here) instead of only holding it back. The mod starts the card itself, with no turn here, so the chat is not written to the cache again; the session gets the chat's first prompt and its last ones as background. Do it here sends the prompt here as typed. Where no session can be started (a terminal, OpenCode) or the card fails, the prompt is held back as before.

### Changed
- The main chat never starts on Haiku or Fable: a Haiku pick on the first prompt goes to Sonnet, a Fable one to Opus. Subagents and sessions keep every model.
- `newSessionAt` offers a new session only for new work. Going on with the chat's work stays here while the cache is warm (a new session would look it all up again); 77 % of the sessions offered for a continuation were turned down. A long chat whose cache lapsed is still held back before the prompt is sent.
- The log writes the effective options only when they changed since the last session, not on every start.

## 1.2.0 (2026-12-03)

### Added
- A long chat whose cache lapsed holds the next prompt back before it is sent, so the whole chat is not written to the cache again only to offer a new session. The prompt goes back in the box as typed with a toast; Enter sends it here past the router.
- Subagent turns in the stats log carry the subagent type (`agentType`: `general-purpose`, `Plan`, `Explore`…), so you can see which agents cost the most.
- Stats read a log over 4 MiB by streaming it through Node; records older than a week fold into one line per day.

### Changed
- A new session never starts on Haiku: a Haiku pick for a session goes to Sonnet (Haiku sessions were turned down far more often).
- `effortDetection: auto` sets any effort change with a toast; only max is still asked.
- `sessionSuggestions: auto` offers the new session as a card (New session / Do it here) with a toast, and again only 10 points later.
- The questions load AskUserQuestion with ToolSearch when it is not loaded yet.

### Fixed
- `midChatModelDetection: auto` logged its decisions as asked although nothing was asked; they are logged as applied now, so the asked and accepted counts are right.

## 1.1.0 (2026-11-29)

**Prompt Router is now Turnout.** The plugin id is `turnout@turnout`, tools are `mcp__turnout__*` and the OpenCode adapter is `turnout.ts`. In Claude Code your old settings and stats come with you: stats, history and usage files are copied (not moved) from `prompt-router-*` to `turnout-*` on the first session start, and options saved under the old `prompt-router` key still load. OpenCode does not carry over old stats or options yet.

### Added
- `/router skip`: the next prompt in the chat goes past the router (Claude Code and OpenCode).
- `/router undo`: reverts the effort the router just set.
- OpenCode runs on the same router flow as Claude Code (`core/flow.ts`).
- README: Measured results with the method, what the saving is measured against (`compareWith`) and why other routers show bigger numbers; Compared with other tools; light and dark pictures and demo GIFs. Details moved to `docs/details.md`, `docs/settings.md` and `docs/savings.md`.

### Changed
- The classifier defaults to Haiku (OpenCode `light`) instead of Sonnet.
- Effort defaults to `auto`: one level is set with a toast instead of a dialog on almost every prompt; a jump of two or more levels is still asked.
- An unknown or unsure model keeps the chat's current model instead of falling back to Opus.
- Stats show the net saving after re-work with a bootstrap 95 % interval, count only routed turns and use prices checked on 2026-11-29.
- The log no longer stores prompt or reply text, only the prompt length and the pick.
- Claude Code offers a new session as a card instead of starting it by itself.
- The test tool reads only from `mods-logs` or the plugin folder and writes only to `mods-logs`.

### Fixed
- A mod reload in the same session keeps the chat id, effort and model; an effort the router set still counts as the router's.
- Bash mode input and output (`<bash-input>`, `<bash-stdout>`, `<bash-stderr>`) are never routed.
- Chat text can no longer close the classifier's `<reply>`/`<prompt>` tags.
- Router notes in the history are no longer read by the classifier as the user's words.
- `settings.json` is re-read and merged before writing; an unreadable file is never overwritten.
