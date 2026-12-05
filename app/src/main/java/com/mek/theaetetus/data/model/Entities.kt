package com.mek.theaetetus.data.model

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "test_scores")
data class TestScore(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val area: Area,
    val score: Int,
    val timestamp: Long,
    val note: String = "",
    val isBaseline: Boolean = false
)

@Entity(tableName = "assignments")
data class Assignment(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String,
    val description: String = "",
    val type: AssignmentType = AssignmentType.OTHER,
    val link: String = "",
    val note: String = "",
    val completed: Boolean = false,
    val completedAt: Long? = null,
    val createdAt: Long
)

@Entity(tableName = "sessions")
data class SessionLog(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String,
    val date: Long,
    val discussed: String = "",
    val improvements: String = "",
    val agreements: String = ""
)

@Entity(tableName = "reflection_answers")
data class ReflectionAnswer(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val day: Long,
    val question: String,
    val answer: String
)

@Entity(tableName = "cannabis_entries")
data class CannabisEntry(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val day: Long,
    val used: Boolean
)

@Entity(tableName = "settings")
data class AppSettings(
    @PrimaryKey val id: Int = 1,
    val reflectionEnabled: Boolean = true,
    val reminderEnabled: Boolean = false,
    val aiEnabled: Boolean = false,
    val aiModel: String = "mistral-small-latest"
)

enum class ChatRole { USER, COACH }

@Entity(tableName = "chat_messages")
data class ChatMessage(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val role: ChatRole,
    val text: String,
    val timestamp: Long
)
