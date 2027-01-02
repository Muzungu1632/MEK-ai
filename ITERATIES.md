# MEK/ai — iteratielogboek (20 iteraties)

Elke iteratie: alle velden/knoppen geaudit via `test/audit.js` (headless DOM-stub), verbetering doorgevoerd, audit opnieuw gedraaid tot alles PASS.

## Iteraties 1–10 (eerste reeks)
| # | Verbetering | Audit |
|---|-------------|-------|
| 1 | Baseline-audit alle knoppen/velden; dubbele welkomstboodschap gefixt; dynamische 🔥-flame | 28/28 |
| 2 | Timestamps in chatbubbels | 29/29 |
| 3 | Heatmap-legende | 31/31 |
| 4 | Empty states voor lijsten | 33/33 |
| 5 | Voortgangsbalk opdrachten (x/3) | 35/35 |
| 6 | Invoervalidatie (duplicaten, max 120 tekens) | 37/37 |
| 7 | Reflectievragen niet direct herhaald | 38/38 |
| 8 | "Gesprek wissen"-knop | 39/39 |
| 9 | Beste reeks (langste streak) | 40/40 |
| 10 | Persistentie-test (data overleeft herladen) | 42/42 |

## Iteraties 11–20 (tweede reeks)
| # | Verbetering | Audit |
|---|-------------|-------|
| 11 | Dark/light thema met persistentie | 45/45 |
| 12 | Onboarding-flow (3 stappen, eerste bezoek) | 48/48 |
| 13 | Export/import gegevens (JSON backup/restore) | 50/50 |
| 14 | "Vandaag"-samenvattingskaart (widget-stijl) boven chat | 51/51 |
| 15 | Dagelijkse herinneringsbanner (web-variant; push in Android) | 53/53 |
| 16 | Socratic-engine met gespreksdiepte: na 4 rondes samenvattingsvragen | 54/54 |
| 17 | Weekoverzicht (laatste 7 dagen) naast maand-heatmap | 57/57 |
| 18 | Zoek/filter in reflecties | 59/59 |
| 19 | Opdrachten met 3 afvinkbare stappen (x/3) | 62/62 |
| 20 | Port naar KMP/Android v0.2: alle bovenstaande features in `shared` + Compose-UI (stappen, thema, vandaag-kaart, beste reeks, zoekfilter, engine-diepte) | 62/62 web + KMP-bron gesynchroniseerd |

## Opmerkingen
- Sandbox heeft geen browser/JDK: web-app geverifieerd via headless audit (62 checks); Android-versie geverifieerd op bron-niveau (brace/structuur), build in Android Studio.
- Sandbox reset tussen sessies: `mek-ai-android` is in iteratie 20 volledig herbouwd met de v0.2-features.

## Iteraties 21–30 (LLM-integratie, instellingen-UX, visuals — focus)
| # | Focus | Verbetering | Audit |
|---|-------|-------------|-------|
| 21 | LLM-laag | Modelcatalogus (Qwen3.5-4B Q4_K_M default / LFM3-1.7B fallback / regel-engine), Socratic-promptbuilder, router met fallback, modelpicker + download-sim + temperature in Instellingen, typing-indicator | 71/71 |
| 22 | LLM | Prompt-structuur getest (system eerst, max 8 history, user laatst, temperature in prompt) | 71/71 |
| 23 | LLM | Router-foutpad: LLM-exceptie → toast + terugval regel-engine | 80/80 |
| 24 | Instellingen-UX | gegroepeerde secties (🧠 AI-model / 🎨 Weergave / 🔒 Privacy), "Geavanceerd" collapsible met stijl-select | 80/80 |
| 25 | LLM | Model verwijderen-knop (alleen zichtbaar bij geladen model) | 80/80 |
| 26 | Visueel | gradient header, mascot "denkt"-animatie tijdens typing, bubble-tails, focus-ring — audit op CSS | 89/89 |
| 27 | AI-kracht | Stijl van doorvragen (kort/uitgebreid) + temperature → in prompt; geaudit | 89/89 |
| 28 | Gebruiksgemak | Escape wist invoer, Enter-hint in placeholder, typing-dots | 89/89 |
| 29 | LLM | Download-foutpad: error-status + toast (gesimuleerd) | 89/89 |
| 30 | Sync | LLM-laag geport naar KMP `shared` (LlmEngine expect/actual + LlamaCppBridge JNI, modelCatalog, promptbuilder, LlmRouter) + Android SettingsScreen met modelpicker/slider; iOS-actual later | 89/89 web + KMP bron |

## LLM-keuze (herzien: 16 GB is TOTAAL RAM, model deelt geheugen met Android)
- **Standaard: Qwen3.5-4B-Instruct Q4_K_M (~2,7 GB bestand, ~3,5 GB RAM incl. 4K KV-cache)** — veilig: Android + app + model passen in 16 GB.
- **Prestatie-optie: Qwen3.5-9B Q4_K_M (~5,7 GB bestand, ~7 GB RAM)** — krap op 16 GB totaal; app toont expliciete geheugenwaarschuwing, context beperkt tot 4K.
- **Experimenteel: Gemma 4 12B QAT (~8 GB RAM)** — alleen als andere apps dicht zijn.
- Context (nCtx) staat op 4096 — zat voor Socratische dialogen en houdt KV-cache klein.
- Engine: llama.cpp (GGUF) via JNI (`LlamaCppBridge`, nCtx=4096); iOS/Metal later.
- Default `modelId` = `qwen35-4b` in web + KMP; audit incl. geheugenwaarschuwing groen (90/90).

## Cloud off-loading (opt-in, lokaal heeft voorrang)
- Volgorde in `routeReply`/`LlmRouter`: 1) lokaal on-device model → 2) **alleen als cloud-fallback AAN staat** en API-sleutel aanwezig: betaalde API (Mistral/OpenAI/Anthropic) → 3) ingebouwde regel-engine.
- Standaard **UIT** (privacy-eis: alles blijft lokaal); inschakelen mét expliciete waarschuwing + toast. API-sleutel wordt lokaal opgeslagen.
- Web: 96/96 audit PASS (incl. cloud-aan→API-pad, cloud-uit→nooit API). KMP: `CloudLlmClient` expect/actual (Android: HttpURLConnection), router gesynchroniseerd.

## Feedback-ronde na live-test (v0.4)
- **Opdrachten-tab verwijderd** → vervangen door **Taken**: app genereert 4 taken en vinkt ze AUTOMATISCH af zodra ze naar haar mening voldoende zijn uitgevoerd (4 Socratische rondes / eerste reflectie / micro-opdracht af / 3-dagen streak), met toast "✅ afgevinkt door de app".
- **Chat-flow verbeterd**: geen directe herhaling van een vraag + follow-ups die terugkoppelen naar je vorige bericht ("Je noemde eerder '...').
- Web audit: 98/98 PASS. KMP: TasksScreen + taskDefs in shared, SocraticEngine met follow-ups.

## Thea-persona v3.1 geïntegreerd (v0.5)
- `THEA_PERSONA.md` in repo root + Android resources; leidend bij conflicten.
- Persona in system-prompt (web + KMP): één vraag per beurt, aporia vieren, naïeve vragen, feedback (sterk punt + verbeterpunt + score).
- Microcopy: "Thea denkt na...", knop "Vertel maar", welkomst noemt Thea, streak **zonder straf** ("gemiste dag kost niets").
- Web audit: 103/103 PASS. KMP SocraticEngine gesynchroniseerd.

## v0.6 — alle superprompt-fasen + 5 specialist-testrondes
- Oefeningen: categorie-systeem (aan/uit/prioriteit), dagrotatie zonder herhaling via logboek, quiz/pairs/reflectie, punten+levels, avatar progressie (🐣→🐉), confetti bij level-up, logboek, export JSON+Markdown.
- Privacy: 4 stromen met granulaire toestemming, privacy-gateway logging ("wat heb ik verstuurd"), tokenlimiet per sessie (4000), wipe vernietigt sleutel, geen analytics/ads/externe calls.
- 5 testrondes met specialists: R1 UX (onboarding Taken/Thea) · R2 Visual (quiz/pairs/confetti/avatar-badge) · R3 AI (gateway-log, tokenlimiet, websearch-gated) · R4 Privacy (sleutel-wis, offline-first scan) · R5 Performance (save quota-guard). Elke ronde audit opnieuw: finaal **118/118 ×5 runs stabiel**.
- URL: https://muzungu1632.github.io/MEK-ai/

## v0.7 — Monument Valley-herontwerp + instellingen-uitleg
- Volledige visuele transformatie: pastel-gradiënt (perzik/koraal/zeegroen), glazen kaarten met hover-tilt, 3D tab-transities (perspective+rotateX), zwevende geometrische vormen in header, serif-italic titels, pill-nav, 🌀 "draai de wereld"-knop (360° spin).
- Elke instelling heeft nu een <p class="setting-explain"> met de gevolgen van de keuze.
- Audit: 128/128 ×3 (incl. MV-design checks).

## v2.5 = nieuwe hoofd-app (v3.0)
- v2-mockup (Monument Valley-look, geen blokkeer-overlay) is nu de hoofd-app op de root-URL.
- Oude v1-bestanden als backup: v1-backup/ (hier niet meegecommit; v2 map blijft als referentie).
- Audit: test/audit-v2.js → 54/54 PASS op de root.
- Mockup blijft bereikbaar op /v2/ (zelfde code).

## Volgende reeks (31+)
- Echte model-download in Android (WorkManager), home-widget, push-notificaties, iOS SwiftUI-app, App Store/Play distributie als lege app.
