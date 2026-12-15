package mek.ai

import android.content.Context
import java.io.File

actual class LlmEngine(private val context: Context) {
    private var modelFile: File? = null

    actual val isLoaded: Boolean get() = modelFile != null

    actual fun load(modelPath: String) {
        modelFile = File(modelPath)
    }

    actual fun unload() {
        modelFile = null
    }

    actual fun complete(messages: List<PromptMessage>, temperature: Double): String {
        val file = modelFile ?: throw IllegalStateException("geen model geladen")
        val sb = StringBuilder()
        for (m in messages) sb.append("<|im_start|>").append(m.role).append("\n").append(m.content).append("<|im_end|>\n")
        sb.append("<|im_start|>assistant\n")
        return LlamaCppBridge.complete(file.absolutePath, sb.toString(), temperature, nCtx = 4096)
    }
}

object LlamaCppBridge {
    private var nativeLoaded = false

    fun ensureNative() {
        if (!nativeLoaded) {
            System.loadLibrary("llama")
            nativeLoaded = true
        }
    }

    external fun complete(modelPath: String, prompt: String, temperature: Double, nCtx: Int = 4096): String
}
