package com.mek.theaetetus.util

import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences

object SecurePrefs {
    private const val FILE = "secure_ai"
    private const val KEY_API = "ai_api_key"

    private fun prefs(context: Context) = EncryptedSharedPreferences.create(
        FILE,
        "theaetetus_master_key",
        context,
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
    )

    fun saveApiKey(context: Context, key: String) {
        prefs(context).edit().putString(KEY_API, key).apply()
    }

    fun getApiKey(context: Context): String? =
        runCatching { prefs(context).getString(KEY_API, null) }.getOrNull()

    fun hasApiKey(context: Context): Boolean =
        !getApiKey(context).isNullOrBlank()
}
