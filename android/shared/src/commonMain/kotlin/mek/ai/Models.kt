package mek.ai

import kotlinx.serialization.Serializable

@Serializable
data class ChatMessage(val role: String, val text: String, val time: String = "")

@Serializable
data class Exercise(
    val id: String,
    val title: String,
    val description: String,
    val icon: String = "🔍",
    val steps: List<String> = emptyList(),
    val doneSteps: List<Int> = emptyList()
) {
    val done: Boolean get() = steps.isNotEmpty() && doneSteps.size == steps.size
}

@Serializable
data class MicroTask(val text: String, val done: Boolean = false)

@Serializable
data class Goal(val text: String, val done: Boolean = false)

@Serializable
data class Reflection(val date: String, val text: String)

@Serializable
data class Settings(
    val oneQuestionPerTurn: Boolean = true,
    val lightTheme: Boolean = false,
    val onboarded: Boolean = false,
    val reminder: Boolean = true,
    val modelId: String = "qwen35-4b",
    val temperature: Double = 0.7,
    val aiStyle: String = "kort",
    val cloudFallback: Boolean = false,
    val cloudProvider: String = "mistral",
    val apiKey: String = ""
)

@Serializable
data class AppData(
    val chat: List<ChatMessage> = emptyList(),
    val exercises: List<Exercise> = defaultExercises(),
    val micros: List<MicroTask> = emptyList(),
    val goals: List<Goal> = emptyList(),
    val reflections: List<Reflection> = emptyList(),
    val activity: Map<String, Int> = emptyMap(),
    val settings: Settings = Settings(),
    val lastReflectIndex: Int = -1
)

fun defaultExercises() = listOf(
    Exercise("ex-aanname", "Onderzoek één aanname", "Kies een aanname die je deze week had en test haar met doorvragen.", "🔍", listOf("Kies een aanname", "Stel er 3 doorvragen bij", "Vat je conclusie samen")),
    Exercise("ex-vijfwaarom", "Vijf waarom-vragen", "Neem een besluit of mening en stel vijf keer 'waarom?' door.", "🪜", listOf("Kies een mening", "Vraag 5x 'waarom?'", "Trek een les")),
    Exercise("ex-tegenvoorbeeld", "Zoek het tegenvoorbeeld", "Bedenk één geval dat je eigen stelling onderuit haalt.", "⚖️", listOf("Formuleer je stelling", "Bedenk een tegenvoorbeeld", "Pas je stelling aan"))
)
