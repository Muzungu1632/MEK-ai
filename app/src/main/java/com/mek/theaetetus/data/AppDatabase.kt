package com.mek.theaetetus.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import com.mek.theaetetus.data.model.AppSettings
import com.mek.theaetetus.data.model.Assignment
import com.mek.theaetetus.data.model.CannabisEntry
import com.mek.theaetetus.data.model.ChatMessage
import com.mek.theaetetus.data.model.ReflectionAnswer
import com.mek.theaetetus.data.model.SessionLog
import com.mek.theaetetus.data.model.TestScore

@Database(
    entities = [
        TestScore::class,
        Assignment::class,
        SessionLog::class,
        ReflectionAnswer::class,
        CannabisEntry::class,
        AppSettings::class,
        ChatMessage::class
    ],
    version = 3,
    exportSchema = false
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun testScoreDao(): TestScoreDao
    abstract fun chatDao(): ChatDao
    abstract fun assignmentDao(): AssignmentDao
    abstract fun sessionDao(): SessionDao
    abstract fun reflectionDao(): ReflectionDao
    abstract fun cannabisDao(): CannabisDao
    abstract fun settingsDao(): SettingsDao

    companion object {
        @Volatile
        private var INSTANCE: AppDatabase? = null

        fun get(context: Context): AppDatabase = INSTANCE ?: synchronized(this) {
            INSTANCE ?: Room.databaseBuilder(
                context.applicationContext,
                AppDatabase::class.java,
                "theaetetus.db"
            ).fallbackToDestructiveMigration().build().also { INSTANCE = it }
        }
    }
}
