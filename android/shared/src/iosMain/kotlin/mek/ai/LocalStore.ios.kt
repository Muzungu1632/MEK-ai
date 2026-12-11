package mek.ai

import platform.Foundation.NSUserDefaults
import platform.Foundation.NSDate
import platform.Foundation.NSDateFormatter

actual class LocalStore {
    private val defaults = NSUserDefaults.standardUserDefaults
    actual fun readJson(): String? = defaults.stringForKey("data")
    actual fun writeJson(value: String) { defaults.setObject(value, "data") }
    actual fun clear() { defaults.removeObjectForKey("data") }
}

actual fun currentDayIso(): String {
    val formatter = NSDateFormatter()
    formatter.dateFormat = "yyyy-MM-dd"
    return formatter.stringFromDate(NSDate())
}
