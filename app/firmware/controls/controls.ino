/*
 * MEK-ai beta · Besturingslaag v1.0
 * M5Dial (ESP32-S3) · PlatformIO / Arduino
 *
 * De grammatica:
 *   - Draaien            -> event "draai" (delta)
 *   - Kort drukken       -> event "bevestig"
 *   - Lang drukken (3 s) -> event "vertel-meer" (diepgang naar telefoon)
 *   - Lang drukken+draai -> event "shift" (modifier)
 *
 * Transport: WebSocket naar de telefoon (PWA), zie docs/productvisie.md.
 * Voor de eerste tests: JSON-events over de seriele poort; WiFi/WebSocket
 * aanzetten in de volgende commit (websocket-transport zit in de roadmap).
 */

#include <M5Dial.h>

const unsigned long LONG_PRESS_MS = 3000;
unsigned long pressStartMs = 0;
bool shiftModus = false;
int laatsteDelta = 0;

void emitEvent(const char* type, long delta = 0) {
  Serial.print("{\"v\":\"0.1\",\"type\":\"");
  Serial.print(type);
  if (delta != 0) { Serial.print("\",\"payload\":{\"delta\":"); Serial.print(delta); Serial.print("}"); }
  else { Serial.print("\",\"payload\":{}"); }
  Serial.println("}");
}

void setup() {
  M5Dial.begin();
  Serial.begin(115200);
  M5Dial.Lcd.fillScreen(TFT_BLACK);
  M5Dial.Lcd.setTextColor(TFT_WHITE);
  M5Dial.Lcd.setTextSize(2);
  M5Dial.Lcd.setCursor(60, 100);
  M5Dial.Lcd.print("MEK-ai klaar");
}

void loop() {
  M5Dial.update();

  // Knop onder scherm: druk-logica
  if (M5Dial.BtnB.wasPressed()) {
    pressStartMs = millis();
  }
  if (M5Dial.BtnB.isPressed() && pressStartMs > 0) {
    if (millis() - pressStartMs >= LONG_PRESS_MS && !shiftModus) {
      shiftModus = true;
      M5Dial.Lcd.fillScreen(TFT_BLACK);
      M5Dial.Lcd.setCursor(70, 100);
      M5Dial.Lcd.print("shift-modus");
    }
  }
  if (M5Dial.BtnB.wasReleased()) {
    unsigned long duur = millis() - pressStartMs;
    pressStartMs = 0;
    if (shiftModus) {
      shiftModus = false;
      M5Dial.Lcd.fillScreen(TFT_BLACK);
      M5Dial.Lcd.setCursor(60, 100);
      M5Dial.Lcd.print("MEK-ai klaar");
    } else if (duur >= LONG_PRESS_MS) {
      emitEvent("vertel-meer");
    } else {
      emitEvent("bevestig");
    }
  }

  // Encoder
  long delta = M5Dial.Encoder.read();
  if (delta != 0) {
    if (shiftModus) {
      emitEvent("shift", delta);
    } else {
      emitEvent("draai", delta);
    }
    laatsteDelta = delta;
    M5Dial.Encoder.write(0);
  }

  delay(10);
}
