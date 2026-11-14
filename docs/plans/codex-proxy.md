# Prompt router pro Codex přes lokální proxy

Cíl: Codex (CLI, desktop, IDE) dostane stejné rozhodování jako Claude Code a OpenCode. Před každým novým tahem levný klasifikátor zvolí úroveň (light / standard / strong / top) a effort a lokální proxy podle toho přepíše `model` a `reasoning.effort` v requestu na Responses API. Hooky Codexu na to nestačí (umí jen přidat kontext), proto proxy.

Podklad: průzkum 2026-11-14 (shrnutí v sekci Podklady). Codex je nainstalovaný (`codex-cli 0.166.0`, přihlášený, `~/.codex/auth.json`).

## Rozhodnutí
- **Cesta:** vlastní malá proxy v Node (`adapters/codex/proxy.ts`), žádná nová závislost (LiteLLM, CLIProxyAPI ani archgw ne). Klasifikátor a tok bereme z `core/` jako OpenCode.
- **Napojení:** uživatelský `~/.codex/config.toml` dostane provider `[model_providers.prompt-router]` s `base_url = "http://127.0.0.1:<port>/v1"`, `wire_api = "responses"`, a `model_provider = "prompt-router"`. Projektový `.codex/config.toml` tyto klíče ignoruje, proto jen uživatelský. Instalace zálohuje původní config (vzor: zálohy `AGENTS.md.bak-prompt-router-*` ze starého adaptéru).
- **Kdy rozhodovat:** jen na začátku tahu, tj. když poslední položka `input` je zpráva uživatele. Requesty uprostřed tahu (výstupy nástrojů) dostanou stejné `model`/`effort` jako první request tahu (paměť podle `prompt_cache_key` / konverzace). Uprostřed tahu se nikdy nepřepíná.
- **Výchozí jen effort:** přepínání modelu je za volbou `modelMode: 'auto'` a vypnuté, dokud F1 neprokáže, že jiný model přijme šifrované reasoning položky (`encrypted_content`) a že cena za ztracenou cache se vyplatí. Effort se přepíná od začátku.
- **Žádné otázky ani poznámky:** proxy nemá jak se zeptat ani nic ukázat (vložení textu do `instructions` by rozbilo cache prefix). Režimy `ask` se v Codexu chovají jako `auto`, dokumentovat.
- **Úrovně → modely OpenAI:** `adapters/shared/tiers.ts` (`TIERS`, `tierModel`, `fromTiers`) se použije beze změny; volby Codexu mapují úrovně na OpenAI modely (`models: { light: …, standard: …, strong: … }`). Výchozí mapu určí F1 podle modelů, které účet skutečně nabízí.
- **Klasifikátor:** volá se přes tutéž proxy upstream s modelem úrovně `light` a nízkým effortem, bez `store`. Výsledek parsuje `core/router.ts` jako jinde.
- **Statistiky:** zápis rozhodnutí a tahů do `prompt-router-stats.jsonl` přes `decisionRecord` / `acceptRecord` z `core/flow.ts` s `platform: 'codex'`. Ceny OpenAI modelů v `core/prices.ts` nejsou → tahy budou „unpriced“, úspora se nehlásí. Ceny OpenAI jsou mimo tento plán.
- **Pojistka pro Claude Code:** `plugins/prompt-router/hooks`, `core/panel.ts`, `core/stats.ts`, `core/prices.ts`, `.claude-plugin` se nemění (diff-guard jako v `shared-flow`). Změna v `core/flow.ts` nebo `core/router.ts` jen se schválením.
- **Starý adaptér:** `adapters/codex/{install,notes,stats}.ts` v gitu před `ee191bd` – převzít jen to, co sedí (zálohy a úprava configu, čtení rolloutu pro usage). Hook a MCP část ne.

## Otevřené otázky (rozhoduje uživatel před F2)
1. **ChatGPT přihlášení, nebo API klíč?** S ChatGPT účtem musí proxy přeposílat na `chatgpt.com/backend-api/codex/responses` s `requires_openai_auth = true`. Funguje to (dělá to tak i Tailscale Aperture), ale přepisování provozu ChatGPT backendu není dokumentované použití (šedá zóna podmínek) a routovat jde jen mezi modely plánu. S API klíčem (`env_key`) to omezení nemá, platí se za tokeny. Návrh: podporovat obojí, výchozí API klíč.
2. Výchozí mapa úrovní na modely (podle F1).

## Feature F1 `spike`: ověřit předpoklady (bez kódu do repa)
Feature je hotová, když:
- [ ] Codex CLI jde přes lokální průchozí proxy (bez přepisu) s ChatGPT přihlášením i s API klíčem; stream (SSE) projde beze změny.
- [ ] Přepis `reasoning.effort` na začátku tahu projde a v odpovědi je vidět (usage `reasoning_tokens` se liší).
- [ ] Je známo, co udělá přepis `model` uprostřed konverzace (přijme / odmítne `encrypted_content`) a jak se změní `cached_tokens` po přepnutí modelu a po přepnutí jen effortu.
- [ ] Je známo, jestli desktop a IDE rozšíření jdou přes stejný provider (issue openai/codex#19694: výběr modelu v desktopu vlastní modely neukazuje).

### F1.1 Průchozí proxy a měření (60 min)
- Soubory: jen scratchpad (`spike-proxy.ts`), výsledky do `docs/plans/codex-proxy.md` → „Výsledek F1.1“.
- Postup: 30řádková proxy (`node:http`, přeposlání těla a SSE beze změny, log `model`, `reasoning`, `usage`), dočasný provider v `~/.codex/config.toml` (záloha a návrat!), `codex exec` se 2–3 tahy na každou kombinaci.
- Hotovo, když: tabulka kombinací (auth × přepis effort/model × cached_tokens/chyba) je zapsaná a `~/.codex/config.toml` je vrácený do původního stavu.
- Pozor: sahá na uživatelský config Codexu a používá jeho účet → jen se souhlasem, krátce, s návratem.

## Feature F2 `proxy`: router v proxy
Feature je hotová, když:
- [ ] `node adapters/codex/proxy.ts` přeposílá Responses API včetně streamu a chybových odpovědí upstreamu beze změny (testy s mock upstreamem).
- [ ] Na začátku tahu zavolá klasifikátor a přepíše `reasoning.effort` (a `model` při `modelMode: 'auto'`); requesty uprostřed tahu dostanou totéž; selhání klasifikátoru = request projde nezměněný.
- [ ] Rozhodnutí a tahy se zapisují do stats jsonl s `platform: 'codex'`; `router_stats`-podobný výpis je mimo rozsah.
- [ ] Plná sada z `shared-flow` zelená a diff-guard Claude Code exit 0.

### F2.1 Průchod a detekce tahu (45 min)
- Soubory: `adapters/codex/proxy.ts` (server, přeposlání, SSE), `adapters/codex/test/proxy.test.ts`.
- Hotovo, když: testy s mock upstreamem kryjí průchod JSON i SSE, chybu upstreamu (4xx/5xx beze změny), přerušení klienta a funkci `isTurnStart(body)`.

### F2.2 Rozhodnutí a statistiky (60 min, po F2.1)
- Soubory: `adapters/codex/route.ts` (klasifikátor přes upstream, `route()` z `core/flow.ts`, paměť tahu), `adapters/codex/stats.ts`, testy.
- Hotovo, když: testy kryjí začátek tahu → přepis, střed tahu → stejné hodnoty, chyba nebo timeout klasifikátoru → beze změny, `modelMode` off → model se nemění, zápis do jsonl.

### F2.3 Instalace (45 min, po F2.2)
- Soubory: `adapters/codex/install.ts` (z gitu před `ee191bd`, upravit: provider v `config.toml`, záloha, `--uninstall`, auth podle otázky 1), test.
- Hotovo, když: test na dočasném `CODEX_HOME` ověří instalaci, idempotenci a odinstalaci s obnovou zálohy; spuštění proxy (ručně / launchd) je popsané, launchd jen na pokyn.

## Feature F3 `docs`: README a živé ověření
Feature je hotová, když:
- [ ] README má sekci Codex (instalace, co funguje, že `ask` = `auto`, že UI ukazuje model z configu, ne poslaný, háčky cache a ChatGPT plánu).
- [ ] Živý průchod: `codex exec` se 3 prompty různé obtížnosti → v logu proxy různý effort, ve stats jsonl 3 rozhodnutí. Výstup do `~/.claude/pr-media/codex-proxy/`.

### F3.1 README a živý test (45 min)
- Soubory: `README.md` (sekce Codex), případně `docs/images/generate.mjs` jen když se mění tabulka platforem.
- Hotovo, když: oba body výše.

## Podklady (průzkum 2026-11-14)
- Codex config: `[model_providers.x]` s `base_url`, jen `wire_api = "responses"`; ID `openai`, `ollama`, `lmstudio` rezervovaná; `requires_openai_auth = true` pro ChatGPT účet. https://learn.chatgpt.com/docs/config-file/config-advanced
- ChatGPT passthrough přes proxy: https://tailscale.com/docs/aperture/how-to/use-passthrough-mode/codex-subscriptions
- Hotové proxy bez rozhodování podle promptu: CLIProxyAPI (effort příponou `model(high)`), codex-shim (0xsero), chatgpt-codex-proxy. Router podle obsahu promptu pro Codex neexistuje.
- Routery podle obsahu jinde: LiteLLM auto/complexity router (beta, v1.94), Arch-Router-1.5B (archgw), RouteLLM, Not Diamond, claude-code-router (role, ne obsah).
- Háčky: cache OpenAI jen pro stejný model a prefix (přepnutí modelu = plná cena kontextu); `encrypted_content` reasoning položky mezi modely neověřeno; desktop model picker vlastní modely neukazuje (openai/codex#19694); `/model` a UI ukazují model z configu.

## Provedení

Rozpis schválen: 2026-11-14. Epic `epic/codex-proxy` = `641d44b` (z lokálního `main`, obsahuje shared-flow). Postup plánu commituje koordinátor na `main` (jen tento soubor, bez Co-Authored-By).

### Ověřování
- Režim: `feature`. Bez zařízení, videa a screenshotů (projekt není mobilní aplikace). Platí „Feature je hotová, když“ ověřená příkazy.
- F1 `spike` nemá ověřovací session (do repa nic nepíše); kritéria koordinátor zkontroluje z reportu a zapíše „Výsledek F1.1“.
- Hlavní větev: `main`. Lint: SKIP. Build: SKIP (Node spouští `.ts` přímo, chování kryjí testy).
- Média: textové výstupy do `~/.claude/pr-media/codex-proxy/<feature>/`.
- **Plná sada** (z kořene worktree):
  ```bash
  (cd plugins/prompt-router && claude plugin test . && node --test test/node/ && claude plugin validate .)
  node --test adapters/*/test/
  git diff --quiet epic/codex-proxy..HEAD -- plugins/prompt-router/hooks plugins/prompt-router/core/panel.ts plugins/prompt-router/core/stats.ts plugins/prompt-router/core/prices.ts plugins/prompt-router/.claude-plugin
  ```
- Souhlas uživatele (2026-11-14, „Spustit“ na rozpis): F1.1 a F3.1 smí dočasně upravit `~/.codex/config.toml` a použít jeho Codex účet, se zálohou a návratem.
- Otevřená otázka 1 (ChatGPT vs API klíč) nezodpovězená → zeptat se před F2.3.

### Dluh ověření

### Tabulka stavu
| Feature | Podkrok | Podvětev | Session | Základ | Model/effort | Stav | Úklid |
| --- | --- | --- | --- | --- | --- | --- | --- |
| spike | F1.1 | – | spike-mereni | 641d44b | Opus/high | běží | – |
