package mek.ai

expect class LocalStore {
    fun readJson(): String?
    fun writeJson(value: String)
    fun clear()
}
