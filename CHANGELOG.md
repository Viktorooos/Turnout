# Changelog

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
