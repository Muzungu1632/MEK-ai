# MEK-ai
Personal AI

## Theaetetus (Android-app)

Offline-first app voor het persoonlijke ontwikkelingstraject: testresultaten per gebied (met nulmeting), voortgangsdashboard met grafieken, micro-opdrachten met streaks, sessielog, dagelijkse reflectievragen en optionele cannabisregistratie. Alles staat lokaal (Room/SQLite), export als CSV/JSON. Spraakinput (on-device) en voorlezen (offline TTS) voor notities en reflectie.

Coach-chat met prioriteitsketen: crisis -> lokaal (113) -> on-device LLM via MediaPipe (GPU/NPU, model optioneel te downloaden) -> Mistral API (optioneel, eigen sleutel) -> lokale regelgebaseerde coach. Op iOS later via Core ML / Apple Intelligence.

Build: `./gradlew assembleDebug` (Android Studio of JDK 17 + Android SDK vereist).
