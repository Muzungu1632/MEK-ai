package com.mek.theaetetus.util

import android.content.Context
import android.os.Environment
import com.google.mediapipe.tasks.genai.llminference.LlmInference
import com.mek.theaetetus.data.model.ChatMessage
import com.mek.theaetetus.data.model.ChatRole
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

object OnDeviceAiClient {

    const val MODEL_FILE_NAME = "gemma-2b-it-gpu-int8.bin"
    const val MODEL_URL =
        "https://storage.googleapis.com/mediapipe-models/llm_inference/gpu/gemma-2b-it-gpu-int8.bin"

    private const val SYSTEM_PROMPT =
        "Je bent Theaetetus, een empathische en kundige coach voor persoonlijke ontwikkeling. " +
            "Antwoord in het Nederlands, kort (max. 3 zinnen), stel een open vervolgvraag. " +
            "Je bent geen arts of psycholoog: verwijs bij acute nood naar 113 Zelfmoordpreventie (0800-0113)."

    fun modelFile(context: Context): File =
        File(context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), MODEL_FILE_NAME)

    fun isAvailable(context: Context): Boolean =
        runCatching { modelFile(context).let { it.exists() && it.length() > 100_000_000L } }.getOrDefault(false)

    suspend fun chat(context: Context, history: List<ChatMessage>): String =
        withContext(Dispatchers.IO) {
            val options = LlmInference.LlmInferenceOptions.builder()
                .setModelPath(modelFile(context).absolutePath)
                .setMaxTokens(256)
                .setTemperature(0.7f)
                .setTopK(40)
                .build()
            LlmInference.createFromOptions(context, options).use { inference ->
                val prompt = buildString {
                    append("system: $SYSTEM_PROMPT\n")
                    history.takeLast(20).forEach { m ->
                        val role = if (m.role == ChatRole.USER) "user" else "assistant"
                        append("$role: ${m.text}\n")
                    }
                    append("assistant: ")
                }
                inference.generateResponse(prompt).trim()
            }
        }
}
