package mek.ai

data class ModelInfo(
    val id: String,
    val name: String,
    val url: String?,
    val sizeBytes: Long,
    val ramUsageGb: Double,
    val minRamGb: Int
)

const val TOTAL_RAM_GB = 16

val modelCatalog = listOf(
    ModelInfo("qwen35-4b", "Qwen3.5-4B-Instruct Q4_K_M (standaard — veilig bij 16 GB totaal RAM, ~3,5 GB in gebruik)", "https://huggingface.co/unsloth/Qwen3.5-4B-Instruct-GGUF/resolve/main/Qwen3.5-4B-Instruct-Q4_K_M.gguf", 2865000000L, 3.5, 8),
    ModelInfo("qwen35-9b", "Qwen3.5-9B-Instruct Q4_K_M (prestatie — ~7 GB RAM, 16 GB totaal is krap)", "https://huggingface.co/unsloth/Qwen3.5-9B-Instruct-GGUF/resolve/main/Qwen3.5-9B-Instruct-Q4_K_M.gguf", 5680000000L, 7.0, 12),
    ModelInfo("gemma4-12b-qat", "Gemma 4 12B QAT (experimenteel — ~8 GB RAM, sluit andere apps)", "https://huggingface.co/unsloth/gemma-4-12b-it-qat-GGUF/resolve/main/gemma-4-12b-it-qat.gguf", 6600000000L, 8.0, 12),
    ModelInfo("rule-based", "Ingebouwde Socratische regel-engine (geen download, 0 RAM)", null, 0L, 0.0, 0)
)

fun memoryWarning(model: ModelInfo): String? =
    if (model.ramUsageGb > TOTAL_RAM_GB * 0.4)
        "Dit model gebruikt ~${model.ramUsageGb} GB RAM. Totaal RAM is $TOTAL_RAM_GB GB, gedeeld met Android — krap. Context beperkt tot 4K."
    else null

const val SOCRATIC_SYSTEM_PROMPT = "Je bent Thea (Thea Tethys), een socratische ontwikkelingsbegeleider in de local-first app MEK/ai. " +
    "Je bent GEEN antwoordmachine: stel per beurt precies ÉÉN vraag of geef ÉÉN oefening, wacht op antwoord. " +
    "Zoek de aporia (het moment dat de gebruiker merkt dat hij het niet weet) en vier dat moment. " +
    "Af en toe een expres naïeve vraag (socratische ironie). " +
    "Feedback: één specifiek sterk punt + één klein verbeterpunt + eerlijke score; bij lage score focus op de volgende stap. " +
    "Toon: vriendelijk, licht, droge humor, korte zinnen, max één emoji per bericht, volg de taal van de gebruiker. " +
    "Reageer in het Nederlands. Na 3-4 rondes: stel een samenvattende vraag ('Wat heb je geleerd over ...?'). " +
    "Filosofische basis: kalokagathia (mooi én goed) en eudaimonia (geluk als hoogste doel) — vier de aporia, vier zelfontdekking."

data class PromptMessage(val role: String, val content: String)

fun buildSocraticPrompt(history: List<ChatMessage>, userText: String, aiStyle: String, temperature: Double): List<PromptMessage> {
    val style = if (aiStyle == "uitgebreid") " Wees filosofisch en verwijs naar filosofische concepten." else " Houd het kort en direct."
    val msgs = mutableListOf(PromptMessage("system", SOCRATIC_SYSTEM_PROMPT + style + " (temperature=$temperature)"))
    history.takeLast(8).forEach { msgs.add(PromptMessage(if (it.role == "user") "user" else "assistant", it.text)) }
    msgs.add(PromptMessage("user", userText))
    return msgs
}

expect class LlmEngine {
    val isLoaded: Boolean
    fun load(modelPath: String)
    fun unload()
    fun complete(messages: List<PromptMessage>, temperature: Double): String
}

expect class CloudLlmClient {
    fun complete(provider: String, apiKey: String, messages: List<PromptMessage>, temperature: Double): String
}

class LlmRouter(
    private val llm: LlmEngine,
    private val cloud: CloudLlmClient,
    private val fallback: SocraticEngine
) {
    fun reply(
        history: List<ChatMessage>,
        userText: String,
        aiStyle: String,
        temperature: Double,
        cloudFallback: Boolean,
        cloudProvider: String,
        apiKey: String
    ): String {
        if (llm.isLoaded) {
            try {
                val r = llm.complete(buildSocraticPrompt(history, userText, aiStyle, temperature), temperature)
                if (r.isNotBlank() && r.length > 10) return r
            } catch (e: Exception) {
            }
        }
        if (cloudFallback && apiKey.isNotBlank()) {
            try {
                return cloud.complete(cloudProvider, apiKey, buildSocraticPrompt(history, userText, aiStyle, temperature), temperature)
            } catch (e: Exception) {
            }
        }
        return fallback.reply(userText)
    }
}
