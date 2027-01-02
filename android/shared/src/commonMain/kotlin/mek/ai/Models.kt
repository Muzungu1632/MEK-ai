package mek.ai

import kotlinx.serialization.Serializable

@Serializable
data class ChatMessage(val role: String, val text: String, val time: String = "")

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
    val micros: List<MicroTask> = emptyList(),
    val goals: List<Goal> = emptyList(),
    val reflections: List<Reflection> = emptyList(),
    val activity: Map<String, Int> = emptyMap(),
    val settings: Settings = Settings(),
    val lastReflectIndex: Int = -1
)

