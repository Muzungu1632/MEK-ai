package mek.ai

class SocraticEngine {

    private val questions = listOf(
        "Kun je dat toelichten — wat bedoel je precies met '{w}'?",
        "Waarom denk je dat '{w}' waar is?",
        "Wat zou er gebeuren als '{w}' níet waar is?",
        "Is er een tegenvoorbeeld van '{w}' dat je kent?",
        "Welke aanname ligt er onder '{w}' verscholen?",
        "Hoe weet je dat '{w}'?",
        "Wat zou iemand die het oneens is met '{w}' zeggen?",
        "Kun je '{w}' herformuleren zonder 'altijd' of 'nooit'?"
    )

    private val summaryQuestions = listOf(
        "Wat heb je tot nu toe geleerd over '{w}'?",
        "Kun je '{w}' nu scherper formuleren dan aan het begin?",
        "Welke van de dingen die we bespraken verrastte je het meest?"
    )

    private val openings = listOf(
        "Welkom bij MEK/ai. Waarmee wil je vandaag je denken aanscherpen?",
        "Laten we een gedachte onderzoeken. Welke mening of aanname wil je vandaag testen?"
    )

    var depth = 0
        private set

    private var lastQuestion: String? = null
    private var lastUserText: String? = null

    private val followUpQuestions = listOf(
        "Je noemde eerder '{p}' — klopt dat nog steeds, of is je blik daarop veranderd?",
        "In je vorige bericht zei je '{p}'. Welke aanname zit daarin verscholen?",
        "Even terug naar '{p}': wat zou een scepticus dáárvan zeggen?"
    )

    fun opening(): String = openings.random()

    fun reply(userText: String): String {
        val keyword = extractKeyword(userText)
        depth++
        val useFollowUp = lastUserText != null && depth in 2..3 && (0..1).random() == 0
        val pool = if (useFollowUp) followUpQuestions else if (depth >= 4) summaryQuestions else questions
        var q: String
        do {
            q = pool.random()
        } while (q == lastQuestion && pool.size > 1)
        q = if (useFollowUp) {
            val p = lastUserText!!.take(40)
            q.replace("{p}", p)
        } else {
            q.replace("{w}", keyword)
        }
        lastQuestion = q
        lastUserText = userText
        if (depth >= 4) depth = 0
        return q
    }

    private val stopWords = setOf(
        "de", "het", "een", "en", "van", "ik", "je", "dat", "die", "wat", "hoe",
        "waarom", "is", "zijn", "heb", "met", "op", "aan", "voor", "niet", "wel",
        "ook", "dan", "als", "maar", "dus", "nog", "al", "mijn", "jouw", "deze",
        "dit", "er", "in", "te", "om", "bij", "uit", "over"
    )

    fun extractKeyword(text: String): String {
        val words = text.lowercase()
            .replace(Regex("[^a-zà-ÿ\\s]"), " ")
            .split(Regex("\\s+"))
            .filter { it.length > 3 && it !in stopWords }
        return words.firstOrNull() ?: "dit"
    }
}

val reflectQuestions = listOf(
    "Welke aanname heb je vandaag het minst kritisch getest?",
    "Wat heb je deze week geleerd dat je eerder fout had?",
    "Welke vraag zou je morgen aan jezelf willen stellen?",
    "Waar heb je deze week moedig gehandeld — of juist niet?",
    "Welk denkpatroon wil je de komende maand doorbreken?",
    "Wat betekent 'goed leven' voor jou op dit moment?",
    "Van welk oordeel heb je deze week het minst genoten?"
)
