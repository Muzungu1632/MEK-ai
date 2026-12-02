package com.mek.theaetetus.data.model

enum class Area(val label: String) {
    FOCUS_MEMORY("Focus & geheugen"),
    CRITICAL_THINKING("Kritisch denken"),
    EMOTIONAL_INTELLIGENCE("Emotionele intelligentie"),
    SOCIAL_SKILLS("Sociale vaardigheden"),
    CREATIVITY("Creativiteit");

    companion object {
        fun fromName(name: String): Area =
            entries.firstOrNull { it.name == name } ?: FOCUS_MEMORY
    }
}
