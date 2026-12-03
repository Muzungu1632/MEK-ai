package com.mek.theaetetus.util

import com.mek.theaetetus.data.model.ChatMessage

object CoachEngine {

    const val DISCLAIMER =
        "Theaetetus denkt met je mee, maar is geen vervanger van professionele (psychologische) hulp. " +
            "Bij acute nood kun je dag en nacht bellen met 113 Zelfmoordpreventie: 0800-0113."

    private val crisisKeywords = listOf(
        "zelfmoord", "suicide", "suicidaal", "zelfbeschadiging", "eind aan mijn leven",
        "wil dood", "kan niet meer verder", "geen uitweg"
    )

    private val crisisReply =
        "Dank je dat je dit met me deelt - dat kost moed. Wat je nu voelt verdient serieuze aandacht. " +
            "Praat er NU over met iemand die je vertrouwt en bel 113 Zelfmoordpreventie (0800-0113, dag en nacht, gratis). " +
            "Je hoeft dit niet alleen te dragen. Kun je me vertellen wat er op dit moment het zwaarst weegt?"

    private data class Response(val acknowledgement: String, val question: String)

    private val topics = listOf(
        listOf("stress", "druk", "gespannen", "overbelast", "piekeren") to Response(
            "Het klinkt alsof er veel op je drukt.",
            "Wat speelt er op dit moment het meest?"
        ),
        listOf("angst", "bang", "paniek", "zenuwachtig") to Response(
            "Angst kan heel overheersend voelen.",
            "Waar ben je op dit moment het meest mee bezig in je hoofd?"
        ),
        listOf("boos", "geirriteerd", "woede", "frustratie") to Response(
            "Het is logisch dat je je zo voelt - boosheid zit vaak iets onder.",
            "Wat ging er vlak voor dat gevoel aan de hand?"
        ),
        listOf("verdrietig", "huilen", "down", "somber", "leeg") to Response(
            "Verdriet mag er zijn. Dank je dat je het hier deelt.",
            "Wat zou je op dit moment het meest steun geven?"
        ),
        listOf("eenzaam", "alleen", "niemand") to Response(
            "Eenzaamheid raakt diep. Fijn dat je hier je verhaal kwijt kunt.",
            "Wanneer voelde je je voor het laatst echt gezien?"
        ),
        listOf("slaap", "moe", "uitgeput", "vermoeid") to Response(
            "Slechte slaap kleurt de hele dag.",
            "Wat houdt je 's nachts wakker?"
        ),
        listOf("motivatie", "geen zin", "opgeven", "lukt niet") to Response(
            "Motivatie is niet iets wat je 'hebt', maar iets dat groeit met kleine stappen.",
            "Wat is een klein ding dat je vandaag wel zou kunnen doen?"
        ),
        listOf("gefaald", "fout", "mislukt", "schaam") to Response(
            "Iets mislukt noemen is niet hetzelfde als falen - het betekent dat je het geprobeerd hebt.",
            "Wat heb je daarvan geleerd, hoe klein ook?"
        ),
        listOf("relatie", "partner", "vrienden", "familie", "ruzie", "verlaten") to Response(
            "Relaties kunnen veel met ons doen.",
            "Hoe ervaar jij die situatie nu?"
        ),
        listOf("werk", "baan", "studie", "school", "examen", "collega") to Response(
            "Druk van werk of studie kan alles overheersen.",
            "Welk moment op je werk of studie kost je nu de meeste energie?"
        ),
        listOf("trots", "goed gedaan", "gelukt", "blij", "fijn") to Response(
            "Wat fijn om te horen!",
            "Hoe wil je dit moment vasthouden?"
        )
    )

    private val fallbacks = listOf(
        Response("Dank je dat je dit met me deelt.", "Kun je me daar iets meer over vertellen?"),
        Response("Ik hoor je.", "Wat maakt dat dit je nu bezighoudt?"),
        Response("Dat klinkt als iets wichts.", "Hoe voelde dat voor je?"),
        Response("Interessant om te horen.", "Wat hoop je dat er verandert?")
    )

    fun isCrisis(input: String): Boolean =
        crisisKeywords.any { it in input.lowercase() }

    fun reply(input: String, history: List<ChatMessage>): String {
        val text = input.lowercase()
        if (crisisKeywords.any { it in text }) return crisisReply

        val matched = topics.firstOrNull { (keywords, _) -> keywords.any { it in text } }?.second
        val response = matched ?: fallbacks[history.size.coerceAtLeast(1) % fallbacks.size]
        return "${response.acknowledgement} ${response.question}"
    }

    fun welcome(): String =
        "Hoi, ik ben Theaetetus - je persoonlijke coach voor je ontwikkelingstraject. " +
            "Waarmee kan ik je vandaag helpen? $DISCLAIMER"
}
