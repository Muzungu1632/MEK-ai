package mek.ai

import android.content.Context
import java.time.LocalDate

actual class LocalStore(private val context: Context) {
    private val prefs by lazy { context.getSharedPreferences("mekai", Context.MODE_PRIVATE) }
    actual fun readJson(): String? = prefs.getString("data", null)
    actual fun writeJson(value: String) { prefs.edit().putString("data", value).apply() }
    actual fun clear() { prefs.edit().clear().apply() }
}

actual fun currentDayIso(): String = LocalDate.now().toString()
