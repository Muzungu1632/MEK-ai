# MEK/ai — Android (Kotlin Multiplatform) v0.2

Native Android-versie van MEK/ai, gesynchroniseerd met web-prototype na 20 UI-iteraties.

## Structuur
- `shared/` — KMP-module met alle logica: Models (opdrachten met stappen, instellingen incl. thema/reminder/onboarding), SocraticEngine met gespreksdiepte (na 4 rondes samenvattingsvragen), Repository (streak + beste reeks), LocalStore expect/actual (SharedPreferences / NSUserDefaults).
- `androidApp/` — Compose-UI: Gesprek (vandaag-kaart + timestamps), Opdrachten (stappen x/3 + micro's met validatie), Voortgang (streak/beste reeks, progressbar, maand-heatmap, doelen), Reflectie (zoekfilter), Instellingen (thema, reminder, wissen).

## iOS later
`iosArm64`/`iosSimulatorArm64` targets + `iosMain` LocalStore staan klaar; voeg `iosApp` (SwiftUI) toe.

## Privacy
Alles lokaal, geen account/cloud. On-device LLM (llama.cpp/MLC) planned in `shared`.

## Bouwen
Android Studio, Kotlin 2.1 / AGP 8.7, run `androidApp`.
