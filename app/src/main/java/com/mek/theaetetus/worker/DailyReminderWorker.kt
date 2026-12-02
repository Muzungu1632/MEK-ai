package com.mek.theaetetus.worker

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.mek.theaetetus.R
import com.mek.theaetetus.TheaetetusApp
import com.mek.theaetetus.data.AppDatabase
import java.time.LocalDate

class DailyReminderWorker(
    private val context: Context,
    workerParams: WorkerParameters
) : CoroutineWorker(context, workerParams) {

    override suspend fun doWork(): Result {
        val settings = AppDatabase.get(context).settingsDao().get()
        if (settings == null || !settings.reminderEnabled || !settings.reflectionEnabled) {
            return Result.success()
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return Result.success()
        }

        val today = LocalDate.now().toEpochDay()
        val existing = AppDatabase.get(context).reflectionDao().let { dao ->
            kotlinx.coroutines.flow.first(dao.answerForDay(today))
        }
        if (existing != null && existing.answer.isNotBlank()) {
            return Result.success()
        }

        val notification = NotificationCompat.Builder(context, TheaetetusApp.CHANNEL_REMINDERS)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(context.getString(R.string.notification_title))
            .setContentText(context.getString(R.string.notification_text))
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setAutoCancel(true)
            .build()

        NotificationManagerCompat.from(context).notify(TheaetetusApp.REMINDER_NOTIFICATION_ID, notification)
        return Result.success()
    }
}
