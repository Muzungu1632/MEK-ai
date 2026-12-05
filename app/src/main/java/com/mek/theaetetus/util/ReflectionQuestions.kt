package com.mek.theaetetus.util

object ReflectionQuestions {
    val questions = listOf(
        "Waar heb je vandaag bewust aandacht aan besteed?",
        "Wat ging er vandaag beter dan verwacht?",
        "Welk moment vandaag roept een vraag bij je op?",
        "Hoe heb je vandaag gereageerd op iets dat tegenzat?",
        "Wat zou je morgen anders willen doen?",
        "Waar heb je vandaag dankbaar voor geweest?",
        "Welke gedachte heeft je vandaag het meest beziggehouden?",
        "Wat heb je vandaag geleerd, ook al was het klein?",
        "Hoe voelde je je vandaag over het algemeen?",
        "Waar wil je morgen extra aandacht voor hebben?"
    )

    fun forDay(epochDay: Long): String {
        val size = questions.size
        val index = ((epochDay % size) + size) % size
        return questions[index.toInt()]
    }
}
