package mek.ai

import kotlinx.serialization.json.Json

class Repository(private val store: LocalStore) {

    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }

    fun load(): AppData {
        val raw = store.readJson() ?: return AppData()
        return try {
            json.decodeFromString<AppData>(raw)
        } catch (e: Exception) {
            AppData()
        }
    }

    fun save(data: AppData) {
        store.writeJson(json.encodeToString(AppData.serializer(), data))
    }

    fun clear() = store.clear()

    fun streak(data: AppData, today: String): Int {
        var count = 0
        var cursor = today
        while (data.activity[cursor] != null) {
            count++
            cursor = previousDay(cursor)
        }
        return count
    }

    fun bestStreak(data: AppData): Int {
        val days = data.activity.filterValues { it > 0 }.keys.sorted()
        var best = 0
        var run = 0
        var prev: String? = null
        for (key in days) {
            run = if (prev != null && dayDiff(prev, key) == 1L) run + 1 else 1
            best = maxOf(best, run)
            prev = key
        }
        return best
    }

    private fun dayDiff(a: String, b: String): Long {
        val pa = a.split("-").map { it.toLong() }
        val pb = b.split("-").map { it.toLong() }
        return (toEpoch(pb) - toEpoch(pa)) / 86400
    }

    private fun toEpoch(p: List<Long>): Long {
        var days = 0L
        var y = 1970L
        while (y < p[0]) { days += if (isLeap(y)) 366 else 365; y++ }
        val md = longArrayOf(31, if (isLeap(p[0])) 29 else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31)
        var m = 1L
        while (m < p[1]) { days += md[(m - 1).toInt()]; m++ }
        days += p[2] - 1
        return days
    }

    private fun isLeap(y: Long) = y % 4 == 0L && (y % 100 != 0L || y % 400 == 0L)

    private fun previousDay(iso: String): String {
        val parts = iso.split("-").map { it.toInt() }
        var (y, m, d) = Triple(parts[0], parts[1], parts[2])
        d -= 1
        if (d == 0) {
            m -= 1
            if (m == 0) { y -= 1; m = 12 }
            d = daysInMonth(y, m)
        }
        return "%04d-%02d-%02d".format(y, m, d)
    }

    private fun daysInMonth(y: Int, m: Int): Int = when (m) {
        1, 3, 5, 7, 8, 10, 12 -> 31
        4, 6, 9, 11 -> 30
        2 -> if (y % 4 == 0 && (y % 100 != 0 || y % 400 == 0)) 29 else 28
        else -> 30
    }

    fun todayIso(): String = currentDayIso()

    fun markActivity(data: AppData): AppData {
        val today = todayIso()
        val updated = data.activity.toMutableMap()
        updated[today] = (updated[today] ?: 0) + 1
        return data.copy(activity = updated)
    }
}

expect fun currentDayIso(): String
