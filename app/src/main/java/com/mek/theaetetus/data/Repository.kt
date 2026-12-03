package com.mek.theaetetus.data

import com.mek.theaetetus.data.model.AppSettings
import com.mek.theaetetus.data.model.Area
import com.mek.theaetetus.data.model.Assignment
import com.mek.theaetetus.data.model.CannabisEntry
import com.mek.theaetetus.data.model.ChatMessage
import com.mek.theaetetus.data.model.ChatRole
import com.mek.theaetetus.data.model.ReflectionAnswer
import com.mek.theaetetus.data.model.SessionLog
import com.mek.theaetetus.data.model.TestScore
import com.mek.theaetetus.util.CoachEngine
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first

class Repository(private val db: AppDatabase) {

    fun scoresForArea(area: Area): Flow<List<TestScore>> = db.testScoreDao().scoresForArea(area)
    fun allScores(): Flow<List<TestScore>> = db.testScoreDao().allScores()
    fun baselineForArea(area: Area): Flow<TestScore?> = db.testScoreDao().baselineForArea(area)
    fun latestForArea(area: Area): Flow<TestScore?> = db.testScoreDao().latestForArea(area)

    suspend fun addScore(area: Area, score: Int, note: String, isBaseline: Boolean, timestamp: Long) {
        if (isBaseline) {
            val existing = db.testScoreDao().baselinesForArea(area)
            existing.forEach { db.testScoreDao().update(it.copy(isBaseline = false)) }
        }
        db.testScoreDao().insert(
            TestScore(
                area = area,
                score = score.coerceIn(1, 10),
                timestamp = timestamp,
                note = note,
                isBaseline = isBaseline
            )
        )
    }

    fun assignments(): Flow<List<Assignment>> = db.assignmentDao().all()
    fun completionTimestamps(): Flow<List<Long>> = db.assignmentDao().completionTimestamps()

    suspend fun addAssignment(title: String, description: String, type: com.mek.theaetetus.data.model.AssignmentType, link: String, createdAt: Long) {
        db.assignmentDao().insert(
            Assignment(
                title = title,
                description = description,
                type = type,
                link = link,
                createdAt = createdAt
            )
        )
    }

    suspend fun setCompleted(assignment: Assignment, completed: Boolean, now: Long) {
        db.assignmentDao().update(
            assignment.copy(
                completed = completed,
                completedAt = if (completed) now else null
            )
        )
    }

    suspend fun updateNote(assignment: Assignment, note: String) {
        db.assignmentDao().update(assignment.copy(note = note))
    }

    fun sessions(): Flow<List<SessionLog>> = db.sessionDao().all()

    suspend fun saveSession(session: SessionLog) {
        if (session.id == 0L) db.sessionDao().insert(session) else db.sessionDao().update(session)
    }

    fun reflectionAnswerForDay(day: Long): Flow<ReflectionAnswer?> = db.reflectionDao().answerForDay(day)
    fun allReflections(): Flow<List<ReflectionAnswer>> = db.reflectionDao().all()

    suspend fun saveReflection(day: Long, question: String, answer: String) {
        val existing = db.reflectionDao().answerForDay(day).first()
        if (existing == null) {
            db.reflectionDao().insert(ReflectionAnswer(day = day, question = question, answer = answer))
        } else {
            db.reflectionDao().insert(existing.copy(answer = answer))
        }
    }

    fun cannabisEntryForDay(day: Long): Flow<CannabisEntry?> = db.cannabisDao().entryForDay(day)
    fun allCannabis(): Flow<List<CannabisEntry>> = db.cannabisDao().all()
    fun usedCountSince(fromDay: Long): Flow<Int> = db.cannabisDao().countUsedSince(fromDay)

    suspend fun setCannabisUsed(day: Long, used: Boolean) {
        val existing = db.cannabisDao().entryForDay(day).first()
        if (existing == null) {
            db.cannabisDao().insert(CannabisEntry(day = day, used = used))
        } else {
            db.cannabisDao().setUsed(day = day, used = used)
        }
    }

    fun chatMessages(): Flow<List<ChatMessage>> = db.chatDao().all()

    suspend fun sendChat(text: String) {
        val now = System.currentTimeMillis()
        db.chatDao().insert(ChatMessage(role = ChatRole.USER, text = text, timestamp = now))
        val history = db.chatDao().all().first()
        val reply = CoachEngine.reply(text, history)
        db.chatDao().insert(ChatMessage(role = ChatRole.COACH, text = reply, timestamp = now + 1))
    }

    fun settings(): Flow<AppSettings?> = db.settingsDao().observe()

    suspend fun getSettings(): AppSettings =
        db.settingsDao().get() ?: AppSettings().also { db.settingsDao().insert(it) }

    suspend fun updateSettings(settings: AppSettings) {
        if (db.settingsDao().get() == null) db.settingsDao().insert(settings) else db.settingsDao().update(settings)
    }
}
