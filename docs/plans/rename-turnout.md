# Přejmenování na Turnout

Rozhodnuto: název **Turnout** (výhybka). Repo `Viktorooos/turnout`, id pluginu `turnout@turnout`, složka `plugins/turnout`.
Rozsah: ~2900 výskytů, forem je málo (viz tabulka), takže jde o mechanický replace + migrace.

## Předpoklad (blokuje start)
Nejdřív musí být zmergované: `skip-graphics`, `classifier-privacy-ask` (PR #4), README (k14), jinak vzniknou konflikty
v každém souboru. Rename dělat jako jedna větev z čerstvého `main`, jeden commit na replace, jeden na migraci.

## Mapování
| Dnes | Nově |
|---|---|
| `Prompt Router` / `prompt router` / `PromptRouter` | `Turnout` / `turnout` / `Turnout` |
| `prompt-router` (složka, id, balíček) | `turnout` |
| `prompt-router@prompt-router` | `turnout@turnout` |
| `mcp__prompt-router__switch/test` | `mcp__turnout__switch/test` |
| `prompt-router.compareWith`, `.newSessionAt` (klíče nastavení) | `turnout.*` |
| `~/.claude/mods-logs/prompt-router.log`, `prompt-router-stats.jsonl` | `turnout.log`, `turnout-stats.jsonl` |
| `~/.config/opencode/prompt-router.json`, `plugins/prompt-router.ts` | `turnout.json`, `turnout.ts` |

## Kroky
1. **Replace v kódu** (`plugins/`, `adapters/`, testy, `cases.json`, golden soubory): `git mv` složek a souborů, pak sed podle tabulky.
   Ověření: `grep -rIi "prompt[- ]router"` mimo `docs/plans` a CHANGELOG nic nenajde; testy projdou (spustí uživatel/CI).
2. **Migrace uživatelů** (nejdůležitější): při startu, když existuje starý log/stats/nastavení a nový ne, zkopírovat (ne přesunout);
   klíče `prompt-router.*` číst jako fallback k `turnout.*`. OpenCode: stejně pro `prompt-router.json`. Test: fixture se starými soubory.
3. **Starý plugin**: poslední verze pod `prompt-router@prompt-router` jen zobrazí „přesunuto na Turnout“ + příkaz k instalaci
   (potřebuje samostatný tag/větev, starý marketplace záznam zůstane do vydání).
4. **README + docs/** (`details`, `settings`, `savings`): název, instalační příkazy, odkazy, odznaky. Staré plány v `docs/plans` neměnit (historie).
5. **Obrázky**: `docs/images/generate.mjs` – texty/logo, znovu vygenerovat SVG (dark/light). Až po skip-graphics.
6. **GitHub rename** `claude-prompt-router` → `turnout` (`gh repo rename turnout`), pak `git remote set-url origin`.
   Staré URL se přesměruje; nikdy nezakládat nové repo se starým jménem. Venkovní krok, potvrdit s uživatelem těsně před.
7. **Worktrees a poznámky**: otevřené větve rebasnout po mergi renamu; cesty `prompt-router-wt/` a `.claude/worktrees` nechat.
8. **Publikace**: až po renamu (r/ClaudeCode, claudemarketplaces.com, aitmpl.com).

## Hotovo když
Žádný výskyt starého jména mimo historii a migraci; migrační test prochází; `turnout@turnout` se nainstaluje z marketplace;
stará URL repa se přesměruje.

## Stav
- [x] 1  - [x] 2 (Claude Code: stats/options; OpenCode zbývá)  - [ ] 3  - [x] 4  - [x] 5 (GIFy zbývají)  - [ ] 6  - [ ] 7  - [ ] 8
