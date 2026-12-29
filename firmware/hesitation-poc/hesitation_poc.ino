/*
 * MEK-ai · Hesitation-sensor proof-of-concept
 * M5Dial (ESP32-S3, M5Stack Dial v1.1) · PlatformIO / Arduino
 *
 * Doel: per quizvraag aarzel-kenmerken uit de encoder-halveren
 * en als JSON naar de telefoon sturen (telefoon = rekenstation).
 *
 * Kenmerken per antwoordmoment:
 *  - time_to_first_move_ms  : reactietijd vanaf tonen vraag
 *  - direction_reversals    : aantal keren van draairichting wisselen
 *  - overshoot              : voorbijschieten + terugdraaien (1 = ja)
 *  - dwell_per_option_ms[]  : hoelang boven elke optie gehangen
 *  - micro_moves            : schokkerige mini-draaibewegingen
 *
 * Niet in dit PoC: kalibratie en baseline (telefoon-zijde),
 * Wifi/WebSocket-transport (stub: seriele uitvoer).
 */

#include <M5Dial.h>

// ----- Quizvraag (voorbeeld: 4 opties) -----
const int NUM_OPTIONS = 4;
int currentOption = 0;

// ----- Meting per vraag -----
unsigned long questionShownAt = 0;
unsigned long lastMoveAt = 0;
int lastEncoderDelta = 0;
int directionReversals = 0;
int microMoves = 0;
bool overshoot = false;
bool firstMoveDone = false;
unsigned long timeToFirstMoveMs = 0;
unsigned long dwellStart = 0;
unsigned long dwellPerOptionMs[NUM_OPTIONS] = {0};

unsigned long lastPulseUs = 0;

void showQuestion() {
  // Reset meting
  questionShownAt = millis();
  firstMoveDone = false;
  directionReversals = 0;
  microMoves = 0;
  overshoot = false;
  timeToFirstMoveMs = 0;
  for (int i = 0; i < NUM_OPTIONS; i++) dwellPerOptionMs[i] = 0;
  currentOption = 0;
  dwellStart = millis();

  M5Dial_Lcd.fillScreen(BLACK);
  M5Dial_Lcd.setTextColor(WHITE);
  M5Dial_Lcd.setTextSize(2);
  M5Dial_Lcd.setCursor(40, 60);
  M5Dial_Lcd.print("Vraag:");
  M5Dial_Lcd.setCursor(40, 100);
  M5Dial_Lcd.print("Welke antwoord?");
  drawOptions();
}

void drawOptions() {
  for (int i = 0; i < NUM_OPTIONS; i++) {
    int y = 150 + i * 30;
    M5Dial_Lcd.fillRect(30, y, 180, 26, i == currentOption ? 0x4F46E5 : BLACK);
    M5Dial_Lcd.drawRect(30, y, 180, 26, WHITE);
    M5Dial_Lcd.setCursor(40, y + 6);
    char buf[8];
    sprintf(buf, "Antw. %c", 'A' + i);
    M5Dial_Lcd.print(buf);
  }
}

// Kenmerken berekenen en als JSON "versturen" (hier: serieel)
void emitHesitationJSON(char chosen, bool correct) {
  unsigned long totalDwell = 0;
  for (int i = 0; i < NUM_OPTIONS; i++) totalDwell += dwellPerOptionMs[i];

  Serial.println("{");
  Serial.printf("  \"event\": \"answer\",\n");
  Serial.printf("  \"chosen\": \"%c\",\n", chosen);
  Serial.printf("  \"correct\": %s,\n", correct ? "true" : "false");
  Serial.printf("  \"time_to_first_move_ms\": %lu,\n", timeToFirstMoveMs);
  Serial.printf("  \"direction_reversals\": %d,\n", directionReversals);
  Serial.printf("  \"overshoot\": %s,\n", overshoot ? "true" : "false");
  Serial.printf("  \"micro_moves\": %d,\n", microMoves);
  Serial.printf("  \"dwell_per_option_ms\": [%lu, %lu, %lu, %lu],\n",
                dwellPerOptionMs[0], dwellPerOptionMs[1],
                dwellPerOptionMs[2], dwellPerOptionMs[3]);
  Serial.printf("  \"total_answer_ms\": %lu\n", totalDwell);
  Serial.println("}");
}

void setup() {
  M5Dial.begin();
  Serial.begin(115200);
  showQuestion();
}

void loop() {
  M5Dial.update();

  long delta = M5Dial.Encoder.read();   // pulses sinds laatste keer
  if (delta != 0) {
    unsigned long now = millis();
    unsigned long nowUs = micros();

    // 1) time-to-first-move
    if (!firstMoveDone) {
      timeToFirstMoveMs = now - questionShownAt;
      firstMoveDone = true;
    }

    // 2) richtingsomkeringen
    if (lastEncoderDelta != 0 && ((delta > 0) != (lastEncoderDelta > 0))) {
      directionReversals++;
      overshoot = true;  // eenvoudige overshoot-detectie
    }

    // 3) micro-bewegingen: pulsen dicht op elkaar met kleine delta
    if (lastPulseUs != 0 && (nowUs - lastPulseUs) < 20000UL && abs(delta) <= 2) {
      microMoves++;
    }
    lastPulseUs = nowUs;

    // 4) dwell bijhouden: tijd boven huidige optie erbij
    dwellPerOptionMs[currentOption] += now - dwellStart;
    dwellStart = now;

    // optie veranderen (M5Dial encoder: 4 pulsen per klikpositie)
    currentOption = (currentOption + (delta > 0 ? 1 : -1) + NUM_OPTIONS) % NUM_OPTIONS;
    lastEncoderDelta = (int)delta;
    M5Dial.Encoder.write(0);

    drawOptions();

    // Buzz als feedback bij keuze
    if (M5Dial.BtnB.wasPressed()) {
      // knop onder scherm: antwoord bevestigen
      dwellPerOptionMs[currentOption] += millis() - dwellStart;
      emitHesitationJSON('A' + currentOption, currentOption == 0); // voorbeeld: A is goed
      delay(1500);
      showQuestion();
    }
  }

  // bevestigknop ook buiten encoder-beweging checken
  if (M5Dial.BtnB.wasPressed()) {
    if (firstMoveDone) {
      dwellPerOptionMs[currentOption] += millis() - dwellStart;
    }
    emitHesitationJSON('A' + currentOption, currentOption == 0);
    delay(1500);
    showQuestion();
  }
  M5Dial.BtnB.wasPressed();
}
