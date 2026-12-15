package mek.ai

import java.net.HttpURLConnection
import java.net.URL

actual class CloudLlmClient {

    actual fun complete(provider: String, apiKey: String, messages: List<PromptMessage>, temperature: Double): String {
        val endpoint = when (provider) {
            "openai" -> "https://api.openai.com/v1/chat/completions"
            "anthropic" -> "https://api.anthropic.com/v1/messages"
            else -> "https://api.mistral.ai/v1/chat/completions"
        }
        val body = buildString {
            append("{")
            append("\"model\":\"").append(if (provider == "mistral") "mistral-medium-latest" else "gpt-4o-mini").append("\",")
            append("\"temperature\":").append(temperature).append(",")
            append("\"messages\":[")
            messages.forEachIndexed { i, m ->
                if (i > 0) append(",")
                append("{\"role\":\"").append(m.role).append("\",\"content\":\"").append(m.content.replace("\"", "\\\"")).append("\"}")
            }
            append("]}")
        }
        val conn = URL(endpoint).openConnection() as HttpURLConnection
        conn.requestMethod = "POST"
        conn.setRequestProperty("Authorization", "Bearer $apiKey")
        conn.setRequestProperty("Content-Type", "application/json")
        conn.doOutput = true
        conn.outputStream.use { it.write(body.toByteArray()) }
        if (conn.responseCode !in 200..299) throw RuntimeException("API ${conn.responseCode}")
        val resp = conn.inputStream.bufferedReader().readText()
        val marker = "\"content\":\""
        val i = resp.indexOf(marker)
        if (i < 0) throw RuntimeException("geen content in response")
        val start = i + marker.length
        val end = resp.indexOf("\"", start)
        return resp.substring(start, end)
    }
}
