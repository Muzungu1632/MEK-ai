package com.mek.theaetetus.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.mek.theaetetus.data.AppDatabase
import com.mek.theaetetus.data.Repository
import com.mek.theaetetus.data.model.AppSettings
import com.mek.theaetetus.data.model.Area
import com.mek.theaetetus.data.model.Assignment
import com.mek.theaetetus.data.model.AssignmentType
import com.mek.theaetetus.data.model.ChatMessage
import com.mek.theaetetus.data.model.SessionLog
import com.mek.theaetetus.data.model.TestScore
import android.app.DownloadManager
import android.content.Context
import android.net.Uri
import android.os.Environment
import com.mek.theaetetus.util.AiCoachClient
import com.mek.theaetetus.util.CoachEngine
import com.mek.theaetetus.util.OnDeviceAiClient
import com.mek.theaetetus.util.SecurePrefs
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class MainViewModel(application: Application) : AndroidViewModel(application) {

    private val repository = Repository(AppDatabase.get(application))

    val areas: List<Area> = Area.entries.toList()

    fun scoresForArea(area: Area): Flow<List<TestScore>> = repository.scoresForArea(area)
    fun baselineForArea(area: Area): Flow<TestScore?> = repository.baselineForArea(area)
    fun latestForArea(area: Area): Flow<TestScore?> = repository.latestForArea(area)

    val assignments: StateFlow<List<Assignment>> =
        repository.assignments().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val completionTimestamps: StateFlow<List<Long>> =
        repository.completionTimestamps().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val sessions: StateFlow<List<SessionLog>> =
        repository.sessions().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    fun reflectionForDay(day: Long): Flow<com.mek.theaetetus.data.model.ReflectionAnswer?> =
        repository.reflectionAnswerForDay(day)

    val allReflections: StateFlow<List<com.mek.theaetetus.data.model.ReflectionAnswer>> =
        repository.allReflections().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val chatMessages: StateFlow<List<ChatMessage>> =
        repository.chatMessages().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    private val _onDeviceAiAvailable = kotlinx.coroutines.flow.MutableStateFlow(false)
    val onDeviceAiAvailable: StateFlow<Boolean> = _onDeviceAiAvailable

    init {
        refreshOnDeviceAi()
    }

    fun refreshOnDeviceAi() {
        viewModelScope.launch {
            _onDeviceAiAvailable.value = OnDeviceAiClient.isAvailable(getApplication())
        }
    }

    fun downloadOnDeviceModel() {
        val context = getApplication<Application>()
        val request = DownloadManager.Request(Uri.parse(OnDeviceAiClient.MODEL_URL))
            .setTitle("Theaetetus on-device model")
            .setDescription("On-device AI-model (draait lokaal op de NPU/GPU)")
            .setDestinationInExternalFilesDir(
                context,
                Environment.DIRECTORY_DOWNLOADS,
                OnDeviceAiClient.MODEL_FILE_NAME
            )
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
        val dm = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
        runCatching { dm.enqueue(request) }
        refreshOnDeviceAi()
    }

    fun sendChat(text: String) {
        viewModelScope.launch {
            repository.insertUserMessage(text)
            val history = repository.chatMessages().first()
            val app = getApplication<Application>()
            val reply = when {
                CoachEngine.isCrisis(text) -> CoachEngine.reply(text, history)
                OnDeviceAiClient.isAvailable(app) ->
                    runCatching { OnDeviceAiClient.chat(app, history) }
                        .getOrElse { CoachEngine.reply(text, history) }
                settings.value?.aiEnabled == true && SecurePrefs.getApiKey(app) != null ->
                    runCatching {
                        AiCoachClient.chat(
                            SecurePrefs.getApiKey(app)!!,
                            settings.value?.aiModel ?: "mistral-small-latest",
                            history
                        )
                    }.getOrElse { CoachEngine.reply(text, history) }
                else -> CoachEngine.reply(text, history)
            }
            repository.insertCoachMessage(reply)
        }
    }

    val settings: StateFlow<AppSettings?> =
        repository.settings().map { it ?: AppSettings() }
            .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), AppSettings())

    fun cannabisForDay(day: Long): Flow<com.mek.theaetetus.data.model.CannabisEntry?> =
        repository.cannabisEntryForDay(day)

    val allCannabis: StateFlow<List<com.mek.theaetetus.data.model.CannabisEntry>> =
        repository.allCannabis().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val usedLast30Days: StateFlow<Int> =
        repository.usedCountSince(java.time.LocalDate.now().minusDays(30).toEpochDay())
            .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    fun addScore(area: Area, score: Int, note: String, isBaseline: Boolean) {
        viewModelScope.launch {
            repository.addScore(area, score, note, isBaseline, System.currentTimeMillis())
        }
    }

    fun addAssignment(title: String, description: String, type: AssignmentType, link: String) {
        viewModelScope.launch {
            repository.addAssignment(title, description, type, link, System.currentTimeMillis())
        }
    }

    fun setAssignmentCompleted(assignment: Assignment, completed: Boolean) {
        viewModelScope.launch {
            repository.setCompleted(assignment, completed, System.currentTimeMillis())
        }
    }

    fun saveAssignmentNote(assignment: Assignment, note: String) {
        viewModelScope.launch { repository.updateNote(assignment, note) }
    }

    fun saveSession(session: SessionLog) {
        viewModelScope.launch { repository.saveSession(session) }
    }

    fun saveReflection(day: Long, question: String, answer: String) {
        viewModelScope.launch { repository.saveReflection(day, question, answer) }
    }

    fun setCannabisUsed(day: Long, used: Boolean) {
        viewModelScope.launch { repository.setCannabisUsed(day, used) }
    }

    fun updateSettings(settings: AppSettings) {
        viewModelScope.launch { repository.updateSettings(settings) }
    }

    suspend fun exportData(): com.mek.theaetetus.util.Exporter.ExportData {
        val scores = repository.allScores().first()
        return com.mek.theaetetus.util.Exporter.ExportData(
            scores = scores,
            assignments = assignments.value,
            sessions = sessions.value,
            reflections = allReflections.value,
            cannabis = allCannabis.value
        )
    }
}
