package com.mek.theaetetus.util

import com.mek.theaetetus.data.model.ChatMessage
import com.mek.theaetetus.data.model.ChatRole
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.util.concurrent.TimeUnit

object AiCoachClient {

    private const val API_URL = "https://api.mistral.ai/v1/chat/completions"

    private const val SYSTEM_PROMPT =
        "Je bent Theaetetus, een empathische en kundige coach voor persoonlijke ontwikkeling. " +
            "Antwoord in het Nederlands, kort en in chatstijl (max. 3 zinnen), stel een open vervolgvraag. " +
            "Je bent geen arts of psycholoog: verwijs bij acute nood of zelfbeschadiging altijd naar " +
            "113 Zelfmoordpreventie (0800-0113, gratis, dag en nacht)."

    private val client = OkHttpClient.Builder()
        .callTimeout(45, TimeUnit.SECONDS)
        .build()

    suspend fun chat(apiKey: String, model: String, history: List<ChatMessage>): String =
        withContext(Dispatchers.IO) {
            val messages = JSONArray().apply {
                put(JSONObject().apply {
                    put("role", "system")
                    put("content", SYSTEM_PROMPT)
                })
                history.takeLast(40).forEach { m ->
                    put(JSONObject().apply {
                        put("role", if (m.role == ChatRole.USER) "user" else "assistant")
                        put("content", m.text)
                    })
                }
            }
            val body = JSONObject().apply {
                put("model", model)
                put("messages", messages)
                put("temperature", 0.7)
            }
            val request = Request.Builder()
                .url(API_URL)
                .header("Authorization", "Bearer $apiKey")
                .post(body.toString().toRequestBody("application/json".toMediaType()))
                .build()
            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) {
                    throw IOException("AI-aanbieder gaf status ${response.code}")
                }
                val json = JSONObject(response.body!!.string())
                json.getJSONArray("choices")
                    .getJSONObject(0)
                    .getJSONObject("message")
                    .getString("content")
                    .trim()
            }
        }
}
