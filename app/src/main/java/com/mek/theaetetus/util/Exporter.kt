package com.mek.theaetetus.util

import com.mek.theaetetus.data.model.Assignment
import com.mek.theaetetus.data.model.CannabisEntry
import com.mek.theaetetus.data.model.ReflectionAnswer
import com.mek.theaetetus.data.model.SessionLog
import com.mek.theaetetus.data.model.TestScore
import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

object Exporter {

    data class ExportData(
        val scores: List<TestScore>,
        val assignments: List<Assignment>,
        val sessions: List<SessionLog>,
        val reflections: List<ReflectionAnswer>,
        val cannabis: List<CannabisEntry>
    )

    private fun csvCell(value: String): String =
        if (value.any { it == ',' || it == '"' || it == '\n' }) "\"${value.replace("\"", "\"\"")}\"" else value

    private fun csvCell(value: Any?): String = csvCell(value?.toString() ?: "")

    private fun isoDate(timestamp: Long): String =
        Instant.ofEpochMilli(timestamp).atZone(ZoneId.systemDefault()).toLocalDate().toString()

    fun toCsv(data: ExportData): String = buildString {
        appendLine("sectie,veld1,veld2,veld3,veld4,veld5,veld6")

        appendLine("testresultaten,gebied,score,datum,notitie,nulmeting")
        data.scores.forEach { s ->
            appendLine(
                listOf("testresultaten", s.area.label, s.score, isoDate(s.timestamp), s.note, s.isBaseline)
                    .joinToString(",") { csvCell(it) }
            )
        }

        appendLine("opdrachten,titel,type,link,voltooid,voltooid_op,notitie")
        data.assignments.forEach { a ->
            appendLine(
                listOf("opdrachten", a.title, a.type.label, a.link, a.completed, a.completedAt?.let(::isoDate) ?: "", a.note)
                    .joinToString(",") { csvCell(it) }
            )
        }

        appendLine("sessies,titel,datum,besproken,verbeterpunten,afspraken")
        data.sessions.forEach { s ->
            appendLine(
                listOf("sessies", s.title, isoDate(s.date), s.discussed, s.improvements, s.agreements)
                    .joinToString(",") { csvCell(it) }
            )
        }

        appendLine("reflectie,datum,vraag,antwoord")
        data.reflections.forEach { r ->
            appendLine(
                listOf("reflectie", LocalDate.ofEpochDay(r.day).toString(), r.question, r.answer)
                    .joinToString(",") { csvCell(it) }
            )
        }

        appendLine("cannabis,datum,gebruikt")
        data.cannabis.forEach { c ->
            appendLine(
                listOf("cannabis", LocalDate.ofEpochDay(c.day).toString(), c.used)
                    .joinToString(",") { csvCell(it) }
            )
        }
    }

    fun toJson(data: ExportData): String {
        fun scoreJson(s: TestScore) = JSONObject().apply {
            put("id", s.id)
            put("area", s.area.name)
            put("areaLabel", s.area.label)
            put("score", s.score)
            put("date", isoDate(s.timestamp))
            put("note", s.note)
            put("isBaseline", s.isBaseline)
        }

        fun assignmentJson(a: Assignment) = JSONObject().apply {
            put("id", a.id)
            put("title", a.title)
            put("description", a.description)
            put("type", a.type.name)
            put("typeLabel", a.type.label)
            put("link", a.link)
            put("completed", a.completed)
            put("completedAt", a.completedAt?.let(::isoDate) ?: JSONObject.NULL)
            put("note", a.note)
        }

        fun sessionJson(s: SessionLog) = JSONObject().apply {
            put("id", s.id)
            put("title", s.title)
            put("date", isoDate(s.date))
            put("discussed", s.discussed)
            put("improvements", s.improvements)
            put("agreements", s.agreements)
        }

        fun reflectionJson(r: ReflectionAnswer) = JSONObject().apply {
            put("id", r.id)
            put("date", LocalDate.ofEpochDay(r.day).toString())
            put("question", r.question)
            put("answer", r.answer)
        }

        fun cannabisJson(c: CannabisEntry) = JSONObject().apply {
            put("id", c.id)
            put("date", LocalDate.ofEpochDay(c.day).toString())
            put("used", c.used)
        }

        return JSONObject().apply {
            put("exportedAt", LocalDate.now().toString())
            put("testScores", JSONArray(data.scores.map { scoreJson(it) }))
            put("assignments", JSONArray(data.assignments.map { assignmentJson(it) }))
            put("sessions", JSONArray(data.sessions.map { sessionJson(it) }))
            put("reflections", JSONArray(data.reflections.map { reflectionJson(it) }))
            put("cannabis", JSONArray(data.cannabis.map { cannabisJson(it) }))
        }.toString(2)
    }
}
