package com.mek.theaetetus.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import com.mek.theaetetus.data.model.AppSettings
import com.mek.theaetetus.data.model.Area
import com.mek.theaetetus.data.model.Assignment
import com.mek.theaetetus.data.model.CannabisEntry
import com.mek.theaetetus.data.model.ChatMessage
import com.mek.theaetetus.data.model.ReflectionAnswer
import com.mek.theaetetus.data.model.SessionLog
import com.mek.theaetetus.data.model.TestScore
import kotlinx.coroutines.flow.Flow

@Dao
interface TestScoreDao {
    @Insert
    suspend fun insert(score: TestScore): Long

    @Update
    suspend fun update(score: TestScore)

    @Query("SELECT * FROM test_scores WHERE area = :area ORDER BY timestamp ASC")
    fun scoresForArea(area: Area): Flow<List<TestScore>>

    @Query("SELECT * FROM test_scores ORDER BY timestamp DESC")
    fun allScores(): Flow<List<TestScore>>

    @Query("SELECT * FROM test_scores WHERE area = :area AND isBaseline = 1 ORDER BY timestamp ASC LIMIT 1")
    fun baselineForArea(area: Area): Flow<TestScore?>

    @Query("SELECT * FROM test_scores WHERE area = :area ORDER BY timestamp DESC LIMIT 1")
    fun latestForArea(area: Area): Flow<TestScore?>

    @Query("SELECT * FROM test_scores WHERE area = :area AND isBaseline = 1")
    suspend fun baselinesForArea(area: Area): List<TestScore>

    @Query("DELETE FROM test_scores")
    suspend fun deleteAll()
}

@Dao
interface AssignmentDao {
    @Insert
    suspend fun insert(assignment: Assignment): Long

    @Update
    suspend fun update(assignment: Assignment)

    @Query("SELECT * FROM assignments ORDER BY completed ASC, createdAt DESC")
    fun all(): Flow<List<Assignment>>

    @Query("SELECT completedAt FROM assignments WHERE completed = 1 AND completedAt IS NOT NULL")
    fun completionTimestamps(): Flow<List<Long>>

    @Query("DELETE FROM assignments")
    suspend fun deleteAll()
}

@Dao
interface SessionDao {
    @Insert
    suspend fun insert(session: SessionLog): Long

    @Update
    suspend fun update(session: SessionLog)

    @Query("SELECT * FROM sessions ORDER BY date DESC")
    fun all(): Flow<List<SessionLog>>

    @Query("DELETE FROM sessions")
    suspend fun deleteAll()
}

@Dao
interface ReflectionDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(answer: ReflectionAnswer): Long

    @Query("SELECT * FROM reflection_answers WHERE day = :day LIMIT 1")
    fun answerForDay(day: Long): Flow<ReflectionAnswer?>

    @Query("SELECT * FROM reflection_answers ORDER BY day DESC")
    fun all(): Flow<List<ReflectionAnswer>>

    @Query("DELETE FROM reflection_answers")
    suspend fun deleteAll()
}

@Dao
interface CannabisDao {
    @Insert
    suspend fun insert(entry: CannabisEntry): Long

    @Query("UPDATE cannabis_entries SET used = :used WHERE day = :day")
    suspend fun setUsed(day: Long, used: Boolean)

    @Query("SELECT * FROM cannabis_entries WHERE day = :day LIMIT 1")
    fun entryForDay(day: Long): Flow<CannabisEntry?>

    @Query("SELECT * FROM cannabis_entries ORDER BY day DESC")
    fun all(): Flow<List<CannabisEntry>>

    @Query("SELECT COUNT(*) FROM cannabis_entries WHERE used = 1 AND day >= :fromDay")
    fun countUsedSince(fromDay: Long): Flow<Int>

    @Query("DELETE FROM cannabis_entries")
    suspend fun deleteAll()
}

@Dao
interface ChatDao {
    @Insert
    suspend fun insert(message: ChatMessage): Long

    @Query("SELECT * FROM chat_messages ORDER BY timestamp ASC")
    fun all(): Flow<List<ChatMessage>>

    @Query("DELETE FROM chat_messages")
    suspend fun deleteAll()
}

@Dao
interface SettingsDao {
    @Query("SELECT * FROM settings WHERE id = 1")
    fun observe(): Flow<AppSettings?>

    @Query("SELECT * FROM settings WHERE id = 1")
    suspend fun get(): AppSettings?

    @Insert
    suspend fun insert(settings: AppSettings)

    @Update
    suspend fun update(settings: AppSettings)
}
