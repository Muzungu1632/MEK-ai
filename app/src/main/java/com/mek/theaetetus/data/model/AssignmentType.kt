package com.mek.theaetetus.data.model

enum class AssignmentType(val label: String) {
    EXERCISE("Oefening"),
    PODCAST("Podcast"),
    VIDEO("Video"),
    MUSIC("Muziek"),
    OTHER("Overig");

    companion object {
        fun fromName(name: String): AssignmentType =
            entries.firstOrNull { it.name == name } ?: OTHER
    }
}
