# Před zveřejněním: kritika, převzetí od konkurence, zjednodušení

Stav k 29. 11. 2026. Vzniklo čtením kódu (nic se nespouštělo). Cesty: `R` = `plugins/prompt-router/hooks/register.tsx`, `RT` = `plugins/prompt-router/core/router.ts`, `ST` = `plugins/prompt-router/core/stats.ts`, `OC` = `adapters/opencode/prompt-router.ts`.
Práce: S = do 1 h, M = půl dne, L = víc dní. Dopad: vysoký, střední nebo nízký.

Ověřeno přímo v kódu: výchozí klasifikátor `sonnet`, `maxTokens: 150`, nepodmíněný log úryvků promptu, neatomický přepis `settings.json`, nepoužité pole `work`, „při nerozhodnosti vyšší model“ v promptu a `register.tsx`, který neimportuje `flow.ts`. Ostatní nálezy jsou ze čtení subagentů a před opravou je ověř.

## Cíl
Aby si člověk po 10 s na GitHubu řekl „tohle chci zkusit“, nainstaloval to bez potíží a v prvních minutách nenarazil na nic, kvůli čemu by to odinstaloval nebo o tom napsal kritiku.

---

## 1. Kritika, které je potřeba předejít

Seřazeno podle dopadu na první dojem a důvěru.

| # | Co je slabé (místo) | Proč to lidé zkritizují | Oprava | Práce | Dopad |
|---|---|---|---|---|---|
| 1.1 | **Nejasné, na čem to běží.** `R:1` importuje modul `claude-code`, `hooks/hooks.json` má `{"modules": [...]}`, což není standardní hook schema. README (~ř. 11, 316) mluví o „modu“, ale nevysvětlí ho. | Pro cizího člověka je to blokér. Uživatel běžného `claude` CLI nainstaluje plugin přes `/plugin marketplace add`, nic se nestane a napíše „nefunguje“. Plugin od alexei-led se instaluje na tři řádky. | Do README první větou napsat, jaký runtime je potřeba (verze, desktop app / CLI), a odkázat na jeho instalaci. Projít instalaci na čistém stroji a v čistém `CLAUDE_CONFIG_DIR`. Když běžné CLI nestačí, napsat to rovnou do titulku. | M | vysoký |
| 1.2 | **Výchozí klasifikátor je Sonnet.** `plugin.json:31`, `RT:63` (`CLASSIFIERS[0]`), `install.ts:19`. Všechna čísla v README (3,2 s, $1,55 za měsíc) jsou ale naměřená s Haiku a `R:837` doporučuje Haiku. | Kdo nechá výchozí nastavení, platí za volání asi 20× víc a čeká déle, než README slibuje. Čísla pak nesedí a lidé to hned poznají. | Výchozí = `haiku` na obou platformách. | S | vysoký |
| 1.3 | **3,2 s čekání před každým promptem a tichý 20s timeout.** `R:286` (`timeoutMs: 20_000`, bez retry), `R:706-721` (klasifikátor blokuje `next()`). | Latence je první věc, kterou si uživatel všimne. Když klasifikátor visí, každý prompt čeká 20 s a uživatel neví proč. | (a) timeout 4–5 s a pak poslat prompt beze změny, (b) po N selháních za sebou vypnout routing na X minut (circuit breaker) a ukázat to ve footeru, (c) viz 1.4 a 1.5, co latenci skutečně zkrátí. | S | vysoký |
| 1.4 | **Výstup klasifikátoru je zbytečně dlouhý.** Schema `RT:230`: `where, model, effort, work, why, follows, note`. `work` nic nečte (grep `.work` nic nenajde). `note` se dá spočítat lokálně (podíl kontextu je známý). `why` „pod 12 slov“. Naměřených ~430 výstupních tokenů při `maxTokens: 150` (`R:286`) znamená, že většina je skryté uvažování (effort `low`), nebo se odpovědi uřezávají a JSON pak nejde naparsovat (`R:394`). | Kdo měří (a takových bude u routeru hodně), uvidí 430 tokenů na JSON se šesti poli. Každý výstupní token přidává latenci. | Nejdřív 20 volání zalogovat (`usage.output_tokens`, stop reason, surový text), podle toho rozhodnout. Pak: vyhodit `work`, `note` počítat lokálně, `why` zkrátit na 6 slov, u klasifikátoru vypnout uvažování (effort nejnižší, nebo bez thinkingu, pokud host umí), vynutit tool call s enum schema nebo prefill `{"where":"`. Cíl je pod 60 výstupních tokenů a medián pod 1,5 s. | M | vysoký |
| 1.5 | **Prompt klasifikátoru se nekešuje.** ~2,6k vstupních tokenů v jedné user zprávě, statická pravidla až za dynamickými sloty (`RT:249-276`), bez `cache_control`. | Zdržení i cena za vstup. | Statická pravidla a části závislé na konfiguraci do system promptu na začátek, označit jako cacheable (ověřit minimální délku pro Haiku, jinak cache nevznikne), dynamické sloty až na konec. Zkrátit prompt: 4000 znaků aktuálního promptu stačí v délce 1500. | M | střední |
| 1.6 | **Do logu se zapisují úryvky promptů i s vypnutými statistikami.** `R:397` zapisuje `clip(text,60)` a `clip(r.text,200)` do `mods-logs/prompt-router.log` bez ohledu na `cfg.stats`. Totéž `OC:429`, `OC:161-169`. README (~ř. 285, 421) tvrdí, že statistiky obsahují jen hash a že vypnutí statistik logování zastaví. | Tvrzení o soukromí, které neodpovídá kódu, je přesně to, co na HN někdo najde a napíše do první odpovědi. | Úryvky z logu vyhodit (stačí délka a hash), nebo je podmínit debug přepínačem. V README vypsat všechny soubory, které mod zapisuje. | S | vysoký |
| 1.7 | **Do README chybí, co dostane klasifikátor.** `RT:249-276` posílá projekt, text pravidel projektu, první prompt (400 znaků), poslední 3 prompty (po 200), začátek poslední odpovědi (600) a aktuální prompt (4000). README (~ř. 98) zmiňuje jen část. | Otázka „co posíláš modelu navíc?“ přijde určitě. | Sekce „Co se posílá a kam se ukládá“ s přesným výčtem a s tím, že jde o stejného poskytovatele jako u chatu. | S | střední |
| 1.8 | **Hlavní číslo nepočítá re-work.** README hero a „You saved“ = $270.93 (`ST:283`: `balanceUsd = without - actual - classifier`, bez re-work), čistý výsledek po re-work je +$132. README ~ř. 258-264 má dvě různé báze vedle sebe. Řádek „Per task“ +$132 přitom není za úkol ($0,26 za úkol). Cena klasifikátoru je jednou $1,55 a jednou $1,53, „~$0.0005 za prompt“ je ve skutečnosti ~$0,00063. | Skeptik spočítá, že $132 je jen 3 % ze ~$4 100, a napíše, že úspora je v šumu. Nekonzistentní čísla podkopávají hlavní odlišení („měříme poctivě“). | Do hero dát čistou úsporu po re-work s intervalem (+$132, 95 %: +$34 až +$217) a $271 uvést až jako hrubou. Sjednotit $1,55, opravit cenu za prompt a popisek řádku. | S | vysoký |
| 1.9 | **Protifaktuál, na který se dá zaútočit.** `ST:175-184` předpokládá stejný počet tokenů napříč modely. `ST:593` oceňuje i turny, které router neroutoval (s `compareWith` = Opus se „Cheaper picks saved“ připíše i ručnímu Haiku). `ST:214` „Kept out of your chat“ počítá každého subagenta, ne jen routovaného. Váhy (`ST:306`) jsou laděné na stejném měsíci, ze kterého je výsledek. Kontrolní skupina skončila 6. 11. | Kdo umí statistiku, najde tohle za 10 minut. Pro jediné odlišení od konkurence je to nebezpečné. | Oceňovat jen routované epizody, subagenty jen routované, předpoklady vypsat v README v jedné odrážce „co číslo neumí“. Váhy označit jako odhad. Volitelně: zapnout kontrolní skupinu na dalších 30 dní (např. 10 % promptů) a publikovat i druhý měsíc. | M | vysoký |
| 1.10 | **Při nejistotě dražší model.** `RT:189` („If torn … take the higher one“), `RT:157` (`asModel` při neznámé hodnotě vrací `opus`), `OC:656` (neznámý tier → `opus`). Žádný strop v kódu, v auto režimu se `max`/`fable` aplikuje bez ptaní. | Router, který při chybě nebo nejistotě volí nejdražší model, je argument proti němu. A Fable bez přístupu skončí chybou. | Fallback na aktuální model chatu. Volitelný strop `maxModel` a `maxEffort`. Fable nabízet jen když je opravdu dostupný. | S | střední |
| 1.11 | **Ptaní na každém promptu.** `plugin.json:38-66`: pět přepínačů má výchozí hodnotu `ask`. `R:747-752` se při jakémkoli rozdílu effortu zeptá dialogem a `R:425` („ACTION FIRST … Do not answer …“) blokuje úlohu. | Nový uživatel dostane dialog skoro u každého promptu a po pár minutách mod vypne. Konkurence přepíná tiše a jen ukáže pruh. | Výchozí: effort měnit tiše s toastem (a jedním klikem zpět). Ptát se jen na subagenta nebo session a na skok o 2 a víc úrovní. | S | vysoký |
| 1.12 | **Nedá se obejít router pro jeden prompt.** Kromě rychlých odpovědí (`RT:135-161`) a `/` (`R:695`) je jen globální `/router off` (`R:1390`), které platí všude (`$.store`, `R:1158`). | Běžné přání: „tohle chci na Opusu, neptej se“. | Prefix (např. `!` na začátku) = bez klasifikátoru pro jeden prompt. Zdokumentovat, jestli `/router off` platí pro všechny sessions. | S | střední |
| 1.13 | **Routing poznámky se lepí do textu uživatele.** `R:731-778` (`${e.text}\n\n[...]`). `typed()` (`RT:164`) maže jen `<system-reminder>`, takže další volání klasifikátoru čte „[Prompt Router …]“ jako předchozí prompty (`R:265-283`). | Kazí to vstup klasifikátoru a v transcriptu to vypadá, jako by to psal uživatel. | `typed()` ať maže i blok `[Prompt Router …]`, nebo poslat poznámku jiným kanálem, pokud ho host má. | S | střední |
| 1.14 | **Prompt injection přes klasifikátor.** Poslední odpověď (600 znaků, může obsahovat výstup nástrojů) jde do promptu neescapovaná (`RT:249-276`). `why` a `note` jdou bez čištění zpátky agentovi jako instrukce (`RT:294-296`, `flow.ts:91-119`). V auto režimu z toho může vzniknout spuštění session nebo přepnutí modelu. `R:477` a `flow.ts:80` posílají `initiation: "user_asked"`, i když uživatel nic nežádal. | Bezpečnostně orientovaný čtenář to najde a je to legitimní výtka. | Escapovat `</reply>`/`</prompt>`, z `why`/`note` vyhodit hranaté závorky a nové řádky, v poznámce je označit jako data. `initiation` posílat pravdivě. Auto režimy nechat ve výchozím stavu vypnuté a v README uvést riziko. | S | střední |
| 1.15 | **Mod přepisuje `~/.claude/settings.json` celý, bez zámku.** `R:877-884`: read, upravit, write. | Souběžný zápis Claude Code se ztratí. Kdo o soubor přijde, napíše issue s titulkem „smazalo mi to nastavení“. | Použít jen config API hosta, nebo zápis do dočasného souboru a pak rename. | S | střední |
| 1.16 | **Testovací nástroj čte a zapisuje libovolné cesty.** `R:1107-1145`, `R:1364-1388`: `file`, `template`, `out` jako absolutní cesty od modelu. | Nástroj viditelný modelu, který zapisuje kamkoli, je bezpečnostní nález. | Omezit na `mods-logs`, nebo ho ve vydání skrýt. | S | střední |
| 1.17 | **OpenCode nikdy neběžel naživo.** `adapters/opencode/test/helpers.ts:8,24-50` mockuje klienta podle odhadu, `OC:208-212` hádá tvar API. Quick start (README ~ř. 52-58) ho ale ukazuje jako hotový. Navíc `install.ts:39-45` (cesta bez `pathToFileURL`, Windows), `install.ts:34-52` (ignoruje `XDG_CONFIG_HOME`), `OC:420` (každý prompt načte celou historii). | První uživatel OpenCode narazí na chybu API a issue bude „nefunguje vůbec“. | Buď ho jednou pustit naživo proti připnuté verzi OpenCode a opravit, nebo ho v Quick startu označit jako *experimental*. `pathToFileURL`, `XDG_CONFIG_HOME`. | M | střední |
| 1.18 | **Čerstvý klon nejde typově zkontrolovat.** `.gitignore` vylučuje `**/.claude-plugin/types/`, ale `plugins/prompt-router/tsconfig.json:2` z něj dědí. Chybí `package.json`/`engines` (Node 26 pro type stripping), CI a CHANGELOG. | Přispěvatel naklonuje, otevře v editoru, všude červeně. Bez CI odznaku to vypadá jako hobby projekt. | Přidat krok setup nebo typy commitnout. Minimální `package.json` s `engines` a skriptem `test`. GitHub Action, která pouští `node --test`. | S | střední |
| 1.19 | **Ceny a ID modelů natvrdo.** `prices.ts:12-17`: poměr cacheRead ke vstupu je u Haiku a Sonnetu 0,1×, u Opusu 0,05×, u Fable 0,025×. Pozor: podle zadání je oficiální Sonnet cacheRead 0,10, takže ani pravidlo „0,1× vstupu“ nemusí platit; ověřit všechny čtyři řádky proti ceníku. `RT:11` míchá `claude-fable-5-1` a `-5-5`. | Špatná cena = špatná úspora. Na HN si to někdo přepočítá. | Ověřit čtyři řádky proti oficiálnímu ceníku, přidat test, který hlídá poměry, a datum ověření. | S | střední |
| 1.20 | **README je dlouhé a odborné.** 427 řádků proti 95 u konkurence. Instalace až na ř. 50, za TOC. Funkce jen jako obrázek (ř. 45-47). Jen generovaná SVG s ukázkovými daty, žádný skutečný screenshot ani GIF. Žargon: Wilson, bootstrap, balance, tier, shim. FAQ nemá latenci, cenu klasifikátoru, vypnutí, chování při výpadku, kde jsou data. | Návštěvník se rozhoduje za 10 s. Bez GIFu nevidí, co se reálně děje, a obrázky s ukázkovými daty působí jako marketing. | README do ~120 řádků: jedna věta hodnoty, GIF (prompt → toast/dialog „Kam s tím?“), instalace, 5 odrážek funkcí jako text, „Co to stojí“ (3 s, $0,0006 za prompt), poctivý výsledek, srovnávací matice, FAQ. Metodu a nastavení přesunout do `docs/METHODS.md` a `docs/SETTINGS.md`. | M | vysoký |
| 1.21 | **Předplatitelé nemají z dolarů nic.** Většina uživatelů Claude Code platí předplatné, dolary jsou ceníkové odhady. `savingsIn: limit` je jen v tabulce nastavení. `limitRate` (`ST:916-939`) předpokládá, že týdenní limit se hýbe úměrně ceně. | První dotaz od předplatitele: „k čemu mi to je?“. | Do README jedna věta: „Na předplatném se úspora projeví jako delší výdrž limitu, ne jako peníze“ a uvést předpoklad. | S | střední |
| 1.22 | **`docs/plans/` je veřejně a česky.** 14 souborů, `codex-proxy.md:102` obsahuje absolutní cestu s uživatelským jménem. | Působí to neuklizeně a vynáší to cestu z autorova stroje. | Před zveřejněním `docs/plans/` vyřadit z repa (nebo přesunout do privátní větve), nebo aspoň vyčistit cesty. | S | nízký |

## 2. Funkce od konkurence, které stojí za převzetí

| # | Co | Kdo to má | Proč | Návrh | Práce | Dopad |
|---|---|---|---|---|---|---|
| 2.1 | **Lokální pravidla před klasifikátorem** (bez volání u jasných případů) | alexei-led/claude-router (pravidla zohledňují cache a kontext) | Řeší latenci u velké části promptů. Router už má `quickReply` (`RT:135-161`), ale je to jen seznam slov. | Vrstva levných pravidel: krátké pokračování ve stejném vlákně = stejné rozhodnutí. Opakovaný `promptKey` ve stejném chatu = znovu použít rozhodnutí. Prompt pod N znaků v teplém chatu = `here` beze změny. Měřit, kolik % promptů pravidla vyřídí (cíl 40 %+), a ukázat to v panelu. | M | vysoký |
| 2.2 | **Stálý jednořádkový pruh** „routed: here · Sonnet · medium (proč)“ | alexei-led (pruh nad promptem) | Uživatel vidí, že router pracuje, i když nic nemění. Teď je to jen v panelu a toast se ukáže jen při změně (`R:754-760`, `R:1996-2008`). | Footer vždy s posledním rozhodnutím, „router off“ / „router down“ při selhání. | S | vysoký |
| 2.3 | **Lokální klasifikátor (Ollama) jako volba** | alexei-led | Odpovídá na soukromí i cenu. Pro část publika je to hlavní důvod to zkusit. | Volitelný endpoint kompatibilní s OpenAI (Ollama) pro klasifikátor. Až po 1.4, protože kratší výstup je podmínka, aby malý model stačil. | M | střední |
| 2.4 | **„Redo o tier výš“** jedním příkazem | crisnahine/claude-code-model-router | Přirozená reakce na špatnou volbu, a zároveň čistý signál chyby do statistik (dnes se re-work odhaduje regexem, `RT:124`, jen EN/CZ). | `/router redo` (nebo prefix `!!`): zopakuje poslední prompt o úroveň výš a zapíše do statistik explicitní selhání. | M | střední |
| 2.5 | **Instalace na tři řádky a anotovaný screenshot** | alexei-led | Snižuje práh pro vyzkoušení. | Viz 1.1 a 1.20. | — | — |
| 2.6 | **Srovnávací matice v README** | běžné u proxy routerů | Lidé se hned ptají „proč ne claude-code-router?“. | Matice: instalace, platformy, chat/subagent/session ano/ne, lokální klasifikátor, latence, měřená úspora, cena za prompt. Uvést i workweave/router a musistudio/claude-code-router a poctivě, kde vyhrávají oni. | S | střední |
| 2.7 | **Eskalace subagentů** (začni levně, při selhání výš) | jdogresorg | Doplňuje rozhodování „subagent“, které je hlavní odlišení. | Zatím jen zapsat jako nápad do roadmapy v README, nestavět před zveřejněním. | L | nízký |

Co **nepřebírat**: proxy architekturu (musistudio, workweave) – je to jiný produkt, přišla by prompt cache a bezpečnostní výhody hooku. Přepínání modelu uprostřed chatu – ničí cache a je to vědomé rozhodnutí.

## 3. Co zjednodušit nebo vyhodit

| # | Co (místo) | Proč | Návrh | Práce | Dopad |
|---|---|---|---|---|---|
| 3.1 | **Duplicitní flow.** `R:379-505` (askNote, runAgentNote, otherNote, switchNote, sessionThen, hereChoice …) kopíruje `core/flow.ts:53-134`. `R` neimportuje `flow.ts`, používá ho jen OpenCode (`adapters/opencode/notes.ts:4`). README ~ř. 328 přitom tvrdí, že obě platformy sdílí jeden flow. `test/flow.test.ts` testuje kopii, kterou Claude Code nepoužívá. | Tvrzení v README neplatí a texty už se rozcházejí. | `R` ať volá `route()` a `finalizePick` z `flow.ts`, kopie smazat. | M | střední |
| 3.2 | **15 nastavení + legacy klíče.** `plugin.json` userConfig, `effortMode`/`modelMode` (`R:899`), dvě místa čtení (`R:905-923`), `compareWith` s 22 hodnotami, `newSessionAt: 'off'` (`RT:48`), `RECOMMENDED` s klíči, které nejsou volby (`R:830-840`). | Pro v1 příliš mnoho knoflíků. Tabulka nastavení zabírá velkou část README. | Nechat ~6: `classifier`, `where`/auto vs ask, `stats`, `savingsIn`, `newSessionAt`, `rules`. `compareWith` zúžit na `first` a `history`. Legacy klíče vyhodit (verze 1.0 je jediná vydaná). | M | střední |
| 3.3 | **Pole `work` a `note` v klasifikátoru.** Viz 1.4. | Mrtvý výstup. | Vyhodit. | S | střední |
| 3.4 | **Dvě definice „routed“ a přesnosti.** `ST:596-599` vs `ST:487`, `reworkedSet` (`ST:337`) vs `failureOf` (`ST:412`). `Summary.accuracyPct` (`ST:122`) se nikde neukazuje. | Dvě čísla, která se dají rozporovat. | Jedna definice, druhou smazat. | S | nízký |
| 3.5 | **Vlastní SHA-256.** `core/hash.ts` (49 ř.) bez testů proti známým hodnotám. | Zbytečný kód. Hash je jen klíč pro deduplikaci. | Nekryptografický hash (cyrb53, ~10 ř.), nebo aspoň test proti známým hodnotám. | S | nízký |
| 3.6 | **Spouštění Node procesů na hlavní cestě.** `R:127` (append při každém zápisu), `R:935` (cache-ttl po každém turnu), `R:535` (scan bez timeoutu). Bez Node na PATH je fallback, který podle komentáře může ztratit zápisy (`R:132-142`). | Zpomaluje to, na Windows hodně. Skrytá závislost. | Zápisy dávkovat jednou za turn, scan přesunout mimo hlavní cestu. Node uvést v požadavcích. | M | nízký |
| 3.7 | **`register.tsx` má 2009 řádků**, ~40 modulových `let` (`R:53-119`), panel ~555 řádků s větvemi `term ? … : …`. `stats.ts` 1044 řádků míchá výpočty, text a HTML. | Odrazuje přispěvatele, ale uživatele ne. | Až po zveřejnění: rozdělit na `state`, `options`, `decide`, `commands`, `pane/`. Před zveřejněním ne. | L | nízký |
| 3.8 | **Panel přepočítává celý log** (`R:987`, `episodes()` 5× na vykreslení, `ST:485-563`). | S rostoucím logem se zpomalí. | Spočítat epizody jednou za vykreslení. | S | nízký |

---

## Doporučené top 5 před zveřejněním

1. **Instalace pro cizího člověka** (1.1, 1.18): jasně napsaný runtime, ověřená instalace na čistém stroji, `package.json` + CI. Bez toho nic dalšího nemá smysl.
2. **Rychlost** (1.2, 1.3, 1.4, 2.1): výchozí Haiku, krátký výstup bez uvažování, timeout 4–5 s s circuit breakerem, lokální pravidla pro jasné prompty. Cíl: medián pod 1,5 s a polovina promptů bez volání. Je to největší praktická výtka a dá se změřit.
3. **Poctivá čísla a soukromí** (1.6, 1.7, 1.8, 1.9, 1.19): log bez úryvků promptů, výčet toho, co se posílá a ukládá, v hero čistá úspora po re-work s intervalem, opravené ceny. Měřená úspora je hlavní odlišení, takže musí obstát.
4. **Méně ptaní, víc viditelnosti** (1.11, 1.12, 2.2): effort tiše s toastem, ptát se jen na subagenta nebo session, prefix pro obejití routeru, stálý pruh s rozhodnutím.
5. **README na ~120 řádků s GIFem** (1.20, 1.21, 2.6, 1.17): GIF dialogu, cena v sekundách a centech hned nahoře, matice proti konkurenci, OpenCode označený jako experimental, věta pro předplatitele.

## Kroky (každý 30–60 min)

- [ ] **K1** Výchozí `classifier: haiku` (plugin.json, `RT:63`, `RT:334`, `install.ts:19`, `OC:47`), fallback modelu na aktuální model místo Opusu (`RT:157`, `OC:656`), věta „take the higher one“ pryč (`RT:189`). Ověření: testy `router.test.ts` a `adapters/opencode/test`, nový test na fallback.
- [ ] **K2** Diagnostika výstupu klasifikátoru: zalogovat `usage.output_tokens`, stop reason a surový text pro 20 promptů (dočasně). Ověření: tabulka v tomhle plánu, kolik je uvažování a kolik JSON.
- [ ] **K3** Zkrácení schema: vyhodit `work`, `note` lokálně, `why` ≤ 6 slov, uvažování klasifikátoru vypnout nebo minimalizovat, prefill/enum. Upravit `parsePick` a golden testy. Ověření: `golden.test.tsx`, `test/eval.py` na `cases.json` (přesnost neklesla), výstup pod 60 tokenů.
- [ ] **K4** Timeout 5 s + circuit breaker + stav „router down“ ve footeru (`R:286`, `R:709-721`, `R:1996`). Ověření: test se zpožděným `$.model.complete`.
- [ ] **K5** Kešovatelný system prompt (statická část napřed, `RT:249-276`) a zkrácení slotů. Ověření: `cache_read` > 0 od druhého volání v logu, eval beze změny přesnosti.
- [ ] **K6** Lokální pravidla (2.1): opakovaný `promptKey`, krátké pokračování v teplém chatu. Počítadlo „vyřízeno bez klasifikátoru“ v panelu. Ověření: unit testy pravidel, eval na `cases.json` (kolik % případů pravidla chytí a jak často špatně).
- [ ] **K7** Soukromí a bezpečnost: log bez úryvků (`R:397`, `OC:429`, `OC:161-169`), escapování `reply`/`prompt`, čištění `why`/`note`, pravdivé `initiation`, omezení cest test nástroje (`R:1107-1145`), atomický zápis `settings.json` (`R:877-884`), `typed()` maže `[Prompt Router …]`. Ověření: testy pro escapování a `typed()`.
- [ ] **K8** Méně ptaní: výchozí effort `auto` s toastem a zpět, ptát se na skok ≥ 2 a na subagent/session, prefix `!` pro obejití routeru. Ověření: testy `decide` přes golden harness, ruční průchod deseti prompty.
- [x] **K9** Statistiky: hero = čistá úspora po re-work s intervalem, oceňovat jen routované epizody a routované subagenty (`ST:214`, `ST:593`), jedna definice přesnosti (`ST:487` vs `ST:596`), ověřené ceny + test poměrů (`prices.ts`). Ověření: `stats.test.ts`, přepočítat měsíc a čísla do README.
- [ ] **K10** Sjednotit flow: `R` volá `core/flow.ts`, smazat `R:379-505`. Ověření: `flow.test.ts` + golden testy beze změny výstupu.
- [ ] **K11** Prořezat nastavení na ~6 a vyhodit legacy klíče (3.2). Ověření: testy `describeOptions`, migrace starých klíčů na nové aspoň s jednou hláškou.
- [ ] **K12** Repo hygiena: `package.json` (`engines`, `test`), typy pro tsconfig, GitHub Action, CHANGELOG, `docs/plans/` mimo veřejné repo. Ověření: čistý klon → `npm test` projde.
- [ ] **K13** Ověřená instalace na čistém stroji (Claude Code, a OpenCode buď naživo, nebo označit experimental). Opravit `pathToFileURL`, `XDG_CONFIG_HOME`. Ověření: zapsaný postup krok za krokem.
- [ ] **K14** README přepsat na ~120 řádků, GIF a jeden skutečný screenshot, matice, FAQ (latence, cena, vypnutí, výpadek, data), věta pro předplatitele. Metodu a nastavení do `docs/`. Ověření: přečíst ho jako cizí člověk, instalace do 50. řádku.

Pořadí: K1–K5 a K7 nejdřív (rychlost a soukromí), pak K8, K9, K12, K13 a nakonec K14 s novými čísly. K10, K11 a K6 se dají dělat paralelně ve vlastních worktree, protože se netýkají stejných míst (K6 je `router.ts`/`register.tsx` decide, K10 notes v `register.tsx` – pozor, `register.tsx` sdílí; K11 `plugin.json` a čtení voleb). K3.7 (rozdělení `register.tsx`) až po zveřejnění.

## Rozhodnutí
- Klasifikátor zůstává výchozí (rozhodnutí uživatele). Optimalizuje se jeho rychlost a délka výstupu, nenahrazuje se pravidly.
- Proxy architekturu a přepínání modelu uprostřed chatu nepřebírat.
- Rozdělení `register.tsx` a eskalace subagentů až po zveřejnění.

## Neověřeno
- Žádné testy, instalace ani volání se nespouštěly.
- Jak `$.model.complete` autentizuje, jestli dělá retry a jestli při effort `low` posílá thinking (podle toho se řeší K2/K3).
- Jestli běžné `claude` CLI mod načte (1.1).
- Oficiální ceník (1.19) a tvrzení konkurence.
- Nálezy v `R` za řádkem 1519 (panel) a ve skriptech jsou jen z rychlého čtení.

## Poznámka ke K9 (2026-11-29, větev claude/honest-stats-456d69)

Hotovo v `core/stats.ts`, `core/prices.ts` a testech; `register.tsx` se nesahalo.

- **Ceny** podle platform.claude.com/docs/en/about-claude/pricing (ověřeno 2026-11-29): Sonnet cacheRead 0,20 → 0,10; Fable 10/12,5/0,25/50 → 8/10/0,20/40. Haiku a Opus beze změny. `prices.test.ts` hlídá celý ceník i poměry (výstup 5×, cache write 1,25×, cache read Haiku 0,1×, Sonnet a Opus 0,05×, Fable 0,025×).
- **Oceňují se jen tahy, které nastavil router** (`routedTurn`): subagent nebo session od routeru, tah po přepnutí modelu, hlavní tah na jiném modelu než první model chatu bez ručního přepnutí. Ostatní tahy (ruční Haiku, nedotčený Haiku chat při compareWith Opus, subagent spuštěný člověkem) stojí na obou stranách stejně. „Kept out of your chat“ (`offloadTokens`) počítá jen routované subagenty.
- **Jedna přesnost**: per úkol (`balance().accuracy`, `failureOf`). Per-decision varianta (`Summary.routed/rework/accuracyPct`, `reworkedSet`) smazaná, její testy převedené na `balance()`.
- **Hlavní číslo**: `balance().usd` (čistá úspora po re-work) s `interval` = percentilový bootstrap přes úkoly (každá epizoda s rozhodnutím = jedna položka, klasifikátor v ní), 5 000 vzorků, pevný seed. `heroText(b)` / `intervalText(b)` v `stats.ts`; `/router stats` a HTML stránka jím začínají. Řádek „Balance“ v tabulce je teď „Gross balance (before re-work)“.

**Zbývá v `register.tsx` (jiná session):** hero panelu (`register.tsx:1525–1541`, „You saved“) bere `s.balanceUsd` (hrubá bilance ze Summary). Má brát `savings.balance[panePeriod].usd` a pod něj `intervalText(...)`, případně celý `heroText`. Graf po dnech může zůstat hrubý, jen s popiskem „gross“.

**Golden snímky** (`test/golden/stats.ts`) neodpovídají novému textu (hero řádek, nový popisek řádku, interval, nové ceny); přegenerování (`GOLDEN_WRITE=1 node test/golden/write.mjs`) čeká na schválení uživatele. Ostatních 457 testů prochází.

### Nová čísla za listopad 2026 (skutečný log, bez doplnění z transkriptů)

| | před K9 | po K9 |
|---|---|---|
| **Čistá úspora po re-work (hero)** | +$132,44 | **+$103,67 (95 %: +$45,11 až +$165,46)** |
| bez re-work (horní mez) | +$196,94 | +$167,53 |
| levnější volby / vyšší volby / re-work / klasifikátor | +175,78 / +15,30 / −57,09 / −1,54 | +142,38 / +17,35 / −54,51 / −1,54 |
| routované úkoly | 502 | 502 |
| přesnost (Wilson 95 %) | 92,4 % (89,7–94,4) | 92,4 % (89,7–94,4) |
| hrubá bilance (Summary, první model chatu) | $271,03 (6,5 %) | $234,71 (5,9 %) |
| cena bez routeru / s routerem | $4 157 / $3 885 | $3 954 / $3 718 |
| klasifikátor | $1,54 | $1,54 |
| práce mimo chat (subagenti, nové tokeny) | 173,3 M | 13,7 M (jen routovaní) |

Pokles hero o ~$29 je hlavně ceník (levnější Sonnet cache read zmenšil úsporu Opus → Sonnet). Interval je užší než u dřívějšího skriptu (+$34 až +$217); tamten skript není v repu, takže rozdíl metody (seed, které úkoly se losují) nejde dohledat. Klasifikátor za listopad je $1,54 (README má $1,55 i $1,53).
