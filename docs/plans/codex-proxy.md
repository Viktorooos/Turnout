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
- [x] Codex CLI jde přes lokální průchozí proxy (bez přepisu) s ChatGPT přihlášením i s API klíčem; stream (SSE) projde beze změny. — ChatGPT ano (scénář a, SSE beze změny); API klíč odloženo (DLUH)
- [x] Přepis `reasoning.effort` na začátku tahu projde a v odpovědi je vidět (usage `reasoning_tokens` se liší). — ano: low vs xhigh 607 vs 806 reasoning_tokens
- [x] Je známo, co udělá přepis `model` uprostřed konverzace (přijme / odmítne `encrypted_content`) a jak se změní `cached_tokens` po přepnutí modelu a po přepnutí jen effortu. — ano: encrypted_content přijat i 5.6→6.1; přepnutí modelu i jen effortu = cached_tokens 0 na jeden tah
- [x] Je známo, jestli desktop a IDE rozšíření jdou přes stejný provider (issue openai/codex#19694: výběr modelu v desktopu vlastní modely neukazuje). — ano z disku a issue: desktop app-server čte ~/.codex/config.toml; živě neověřeno (DLUH)

### F1.1 Průchozí proxy a měření (60 min)
- Soubory: jen scratchpad (`spike-proxy.ts`), výsledky do `docs/plans/codex-proxy.md` → „Výsledek F1.1“.
- Postup: 30řádková proxy (`node:http`, přeposlání těla a SSE beze změny, log `model`, `reasoning`, `usage`), dočasný provider v `~/.codex/config.toml` (záloha a návrat!), `codex exec` se 2–3 tahy na každou kombinaci.
- [x] Hotovo, když: tabulka kombinací (auth × přepis effort/model × cached_tokens/chyba) je zapsaná a `~/.codex/config.toml` je vrácený do původního stavu.
- Pozor: sahá na uživatelský config Codexu a používá jeho účet → jen se souhlasem, krátce, s návratem.

### Výsledek F1.1
Hotovo 2026-11-14 (spike-mereni, nic necommitováno; surová data a plná tabulka ve sdílených poznámkách `f1-spike.md`). Kritéria 4/4 (API klíč odložen).
- Napojení: provider jde zadat jen přes `-c` (config netřeba měnit pro test). Upstream ChatGPT `https://chatgpt.com/backend-api/codex` + cesta beze změny (`GET /models?client_version=…`, `POST /responses`). Proxy zahodí hop-by-hop a `accept-encoding`, u odpovědi `content-encoding`/`content-length`.
- Tělo: `model, stream, reasoning{effort, context}, store:false, include:["reasoning.encrypted_content"], prompt_cache_key (= thread id), …`. Usage v `response.completed.response.usage` (`input_tokens_details.cached_tokens`, `output_tokens_details.reasoning_tokens`).
- Začátek tahu: poslední `input` = `message` role `user`; spolehlivěji nový `turn_id` v hlavičce `x-codex-turn-metadata` a chybějící `x-codex-turn-state`.
- Přepis effortu i modelu uprostřed konverzace projde (encrypted reasoning přijat i mezi generacemi), ale **obojí zahodí prompt cache na jeden tah** → effort je součást cache klíče; router má měnit jen při změně úrovně (hystereze).
- Modely účtu: gpt-6.1-sol, gpt-6-astra, gpt-6.1-terra, gpt-6-sol, gpt-6-luna, gpt-5.6-sol/terra/luna. Návrh mapy (auto): light gpt-6-luna, standard gpt-6.1-terra, strong a top gpt-6.1-sol; bez auto jen effort low/medium/high/xhigh. Pořadí síly odhadnuté z názvů (otázka 2 → potvrdit uživatelem).
- Chyba modelu: 400 `model_not_found`. Pasti: občas upstream neodpoví (proxy potřebuje timeout a stream bez bufferu), `codex exec resume` nebere `-s`.
- Config: neměněn, záloha `~/.codex/config.toml.bak-prompt-router-spike-20261114-155104`, `diff` prázdný (ověřil i koordinátor).

## Feature F2 `proxy`: router v proxy
Feature je hotová, když:
- [ ] `node adapters/codex/proxy.ts` přeposílá Responses API včetně streamu a chybových odpovědí upstreamu beze změny (testy s mock upstreamem).
- [ ] Na začátku tahu zavolá klasifikátor a přepíše `reasoning.effort` (a `model` při `modelMode: 'auto'`); requesty uprostřed tahu dostanou totéž; selhání klasifikátoru = request projde nezměněný.
- [ ] Rozhodnutí a tahy se zapisují do stats jsonl s `platform: 'codex'`; `router_stats`-podobný výpis je mimo rozsah.
- [ ] Plná sada z `shared-flow` zelená a diff-guard Claude Code exit 0.

### F2.1 Průchod a detekce tahu (45 min)
- Soubory: `adapters/codex/proxy.ts` (server, přeposlání, SSE), `adapters/codex/test/proxy.test.ts`.
- [x] Hotovo, když: testy s mock upstreamem kryjí průchod JSON i SSE, chybu upstreamu (4xx/5xx beze změny), přerušení klienta a funkci `isTurnStart(body)`.
- Výsledek: hotovo (4d19d4e, merge 674ebc6), testy adaptérů 90/90, diff-guard 0, kritéria 5/5. Spuštění `node adapters/codex/proxy.ts --port/--upstream/--timeout` nebo env `CODEX_PROXY_PORT/UPSTREAM/TIMEOUT_MS`; exporty `isTurnStart(body, headers?)`, `createProxy`, `startProxy`.
- Poznámky pro F2.2: přepis přes volbu `onTurnStart` (`proxy.ts:18`, volá se v `rewrite` `proxy.ts:35`), vrací nové tělo nebo `undefined`, pád hooku = původní tělo; jen u nekomprimovaného JSON. `isTurnStart` s hlavičkami bere jen chybějící `x-codex-turn-state` → retry prvního requestu zavolá hook znovu (pamatovat poslední `turn_id`). Odchozí `accept-encoding: identity`. Timeout jen na hlavičky odpovědi, idle timeout streamu chybí.

### F2.2 Rozhodnutí a statistiky (60 min, po F2.1)
- Soubory: `adapters/codex/route.ts` (klasifikátor přes upstream, `route()` z `core/flow.ts`, paměť tahu), `adapters/codex/stats.ts`, testy.
- [x] Hotovo, když: testy kryjí začátek tahu → přepis, střed tahu → stejné hodnoty, chyba nebo timeout klasifikátoru → beze změny, `modelMode` off → model se nemění, zápis do jsonl.
- Výsledek: hotovo (4dad971), testy 110/110, diff-guard 0, kritéria 5/5. Effort jen při změně úrovně, model jen při `auto` a jen v 1. tahu; `max` → `xhigh`; `acceptRecord` nepoužit.
- Poznámky pro F2.3: volby `route.ts:20` (`models`, `modelMode`, `classifier`, `classifierTimeoutMs`, `effortDetection`, `stats`, `statsDir`), `DEFAULT_MODELS` `route.ts:19`; volby z `$CODEX_PROXY_OPTIONS` nebo `~/.codex/prompt-router.json`; stats do `$CODEX_HOME/prompt-router/`. Paměť tahů jen v RAM (500 konverzací). Otevřené: `codex/stats.ts` re-exportuje `statsLog` z `adapters/opencode` (závislost mezi adaptéry, rozhodne uživatel).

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
- Otevřená otázka 1 (ChatGPT vs API klíč) nezodpovězená → zeptat se před F2.3. Otázka 2 (mapa úrovní): návrh ve „Výsledek F1.1“, potvrdit spolu s otázkou 1.
- Plná data spiku pro briefy F2: `/Users/viktorooosviktorooos/Library/Application Support/Claude/side-session-notes/local_784226be-efe5-4a13-8c1e-f5f8e8e8cafd/f1-spike.md`.

### Dluh ověření
- F1.1: varianta s `OPENAI_API_KEY` (upstream `https://api.openai.com/v1`, `env_key`) neověřena – klíč není.
- F1.1: desktop a IDE jdou přes stejný config jen podle disku a issue, živě neověřeno.
- F1.1: přepis effortu ověřen jen na gpt-5.6-luna; mapa úrovní nepodložená benchmarkem.

- F2.1: proxy ověřena jen proti mock upstreamu, ne proti skutečnému Codexu (patří do F3 živý průchod).
- F2.2: neověřeno, jestli ChatGPT backend přijme klasifikátorový request s vlastními `instructions` (F3 živý průchod).

### Tabulka stavu
| Feature | Podkrok | Podvětev | Session | Základ | Model/effort | Stav | Úklid |
| --- | --- | --- | --- | --- | --- | --- | --- |
| spike | F1.1 | claude/codex-proxy-spike-mereni-8ff489 (bez commitů) | spike-mereni | 641d44b | Opus/high | hotovo, kritéria 4/4, bez merge (nic necommitováno) | worktree smazán (1 MB) |
| **spike** | feature | codex-proxy-spike = 641d44b | – | – | – | ověřeno (bez ověřovací session), kritéria 4/4, média ne, PR ne | – |
| **proxy** | feature | codex-proxy-proxy = 641d44b | – | – | – | probíhá | – |
| proxy | F2.1 | claude/codex-proxy-proxy-pruchod-1f3db2 | proxy-pruchod | 641d44b | Opus/medium | mergnuto (674ebc6), 5/5 | worktree smazán |
| proxy | F2.2 | claude/codex-proxy-proxy-rozhodnuti-1cc5cd | proxy-rozhodnuti | 674ebc6 | Opus/high | mergnuto, 5/5 | worktree smazán |
