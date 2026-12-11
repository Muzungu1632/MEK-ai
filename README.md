# MEK/ai

Persoonlijke, lokaal-first app voor socratisch filosoferen en het volgen van je persoonlijke ontwikkeling. Android/iOS-doel; dit is het werkende web-prototype.

## Principes
- Alles blijft lokaal (`localStorage`); geen account, geen cloud, geen netwerk.
- Socratic methode: MEK/ai stelt doorvragen in plaats van antwoorden te geven.
- Distribueerbaar als "lege app": profielen/opdrachten zijn configureerbaar, data is van de gebruiker.

## Schermen
1. Gesprek — chat met doorvraag-engine, mascot, suggestie-chips
2. Opdrachten — socratische opdrachten (kaarten met iconen) + micro-opdrachten
3. Voortgang — streak-banner (🔥), tellers, GitHub-style maand-heatmap, doelen
4. Reflectie — reflectievragen + lokaal logboek
5. Instellingen — o.a. "één vraag per keer", alle data wissen

## Starten
Open `index.html` in een browser, of serveer lokaal:

```
python3 -m http.server 8000
```

## Test / simulatie
`node test/simulate.js` doorloopt de gebruikersstroom headless (mini-DOM-stub) en logt wat er gebeurt.

## Mockups
`mockups/scherm-gesprek.svg`, `scherm-opdrachten.svg`, `scherm-voortgang.svg` — statische scherm-ontwerpen (vervanger voor screenshots; geen browser/video in de sandbox).

## Iteratielogboek (UI-verbeteringen)

### Iteratie 1 — patronen van Character.ai / Feely / habit-apps toegepast
- Lessen: Character.ai = avatar/persona + suggestie-chips + schone chatstream; Feely = mascot, kleurcodering, heatmap, zachte tone; habit-apps = GitHub-heatmap, streak-flame, "niet de keten breken".
- Geïmplementeerd: SVG-mascot, AI-bubbels, chips, maand-heatmap (4 niveaus + dag-marker), streak-banner, gekleurde kaarten met iconen, animaties.
- Gevonden & gefixt via simulatie: dubbele welkomstboodschap.
- Volgende iteraties (2-5): onboarding-flow, dark/light toggle, home-widget, on-device LLM-koppeling, notificaties.

## Volgende stappen naar Android/iOS
- Cross-platform shell (Flutter of KMP — zie `../mek-ai-android`)
- On-device model via llama.cpp / MLC / LiteRT (Android) en Apple Foundation Models / MLX (iOS)
- Prompt-profielen als JSON-configuratie
