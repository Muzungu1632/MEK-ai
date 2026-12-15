package mek.ai

data class TaskDef(val id: String, val icon: String, val text: String, val done: (AppData) -> Boolean)

val taskDefs = listOf(
    TaskDef("t-rondes", "💬", "Doorloop 4 Socratische rondes in één gesprek", { d -> d.chat.count { it.role == "user" } >= 4 }),
    TaskDef("t-reflectie", "📝", "Bewaar je eerste reflectie", { d -> d.reflections.isNotEmpty() }),
    TaskDef("t-micro", "✅", "Rond één micro-opdracht af", { d -> d.micros.any { it.done } }),
    TaskDef("t-streak", "🔥", "Haal een streak van 3 dagen", { d -> streakOf(d) >= 3 })
)

fun streakOf(data: AppData): Int {
    var count = 0
    var cursor = currentDayIso()
    while (data.activity[cursor] != null) { count++; cursor = prevDay(cursor) }
    return count
}

private fun prevDay(iso: String): String {
    val p = iso.split("-").map { it.toInt() }
    var (y, mm, d) = Triple(p[0], p[1], p[2])
    d -= 1
    if (d == 0) { mm -= 1; if (mm == 0) { y -= 1; mm = 12 }; d = dim(y, mm) }
    return "%04d-%02d-%02d".format(y, mm, d)
}
private fun dim(y: Int, m: Int) = when (m) { 1,3,5,7,8,10,12 -> 31; 4,6,9,11 -> 30; 2 -> if (y%4==0 && (y%100!=0 || y%400==0)) 29 else 28; else -> 30 }
