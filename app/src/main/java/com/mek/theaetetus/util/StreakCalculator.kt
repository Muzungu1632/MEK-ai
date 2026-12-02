package com.mek.theaetetus.util

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

object StreakCalculator {

    private fun toDay(timestamp: Long): LocalDate =
        Instant.ofEpochMilli(timestamp).atZone(ZoneId.systemDefault()).toLocalDate()

    fun currentStreak(completionTimestamps: List<Long>, today: LocalDate = LocalDate.now()): Int {
        val days = completionTimestamps.map { toDay(it) }.toSortedSet()
        if (days.isEmpty()) return 0
        var cursor = if (days.contains(today)) today else today.minusDays(1)
        if (!days.contains(cursor)) return 0
        var streak = 0
        while (days.contains(cursor)) {
            streak++
            cursor = cursor.minusDays(1)
        }
        return streak
    }

    fun last7Days(completionTimestamps: List<Long>, today: LocalDate = LocalDate.now()): List<Pair<LocalDate, Int>> {
        val counts = completionTimestamps
            .map { toDay(it) }
            .groupingBy { it }
            .eachCount()
        return (6 downTo 0).map { offset -> today.minusDays(offset.toLong()) to (counts[today.minusDays(offset.toLong())] ?: 0) }
    }
}
