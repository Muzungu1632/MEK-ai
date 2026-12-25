# MEK-ai

**Persoonlijke AI met gevoel.** Europees ontwikkeld, privacy-bewust, bedienbaar via de [M5Dial](https://shop.m5stack.com/products/m5stack-dial-v1-1) en je telefoon.

## Concept

MEK-ai is een persoonlijke AI-assistent met een unieke dubbele bediening:

- **M5Dial v1.1** (ESP32-S3): het fysieke, altijd-aan bedieningsapparaat op je bureau. Draaien = context, drukken = actie. Buzzer-herinneringen, RFID-sessiechip, korte status op het 1,28" ronde scherm.
- **Telefoon als rekenstation**: PWA (iOS + Android compatibel). Draait de AI lokaal of verbindt met Europese aanbieders (Mistral API). Beheert kennis, scores en het persoonlijke traject.
- **AI-laag**: Theaetetus-persoonlijkheid: socratische gespreksvoering, quizgeneratie uit het persoonlijke dossier, opbouwende feedback.

## Architectuur (voorstel)

```
M5Dial (PlatformIO/Arduino, ESP32-S3, GC9A01 + FT3267)
   |  Wi-Fi, MQTT of WebSocket (latency < 200 ms)
Telefoon (PWA, React)
   |  dunne API-proxy
Mistral API (of lokaal klein model voor eenvoudige taken)
```

## Belofte

> Een fijne, aanvoelende persoonlijke AI-assistent. Europees ontwikkeld, privacy-bewust, met een unieke bediening via de M5Dial en je telefoon. Je data blijft van jou.

## Kerkeninteracties

1. **Het ochtendritueel**: om 09:00 zoemt de Dial zacht. Draai, druk, ochtendoefening klaar.
2. **De dagquiz**: Theaetetus stelt quizvragen (De Slimste Mens-stijl); antwoord op de Dial (encoder-klik per optie) of op de telefoon. Scores lopen synchroon door.
3. **De sessie-chip**: RFID activeert jouw profiel.
4. **De reflectie**: korte antwoorden op de Dial, diepgang op de telefoon.

## Roadmap

- [ ] Week 1 (26-30 dec 2026): prototype firmware + PWA-schermen
- [ ] Jan 2027: werkende quiz-loop over Dial <-> telefoon
- [ ] Q1 2027: beta met 10 testgebruikers
- [ ] Q2 2027: lancering + productvideo

## Team

Maarten Klok & Roger Busser.
