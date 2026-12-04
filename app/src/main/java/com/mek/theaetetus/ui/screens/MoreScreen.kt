package com.mek.theaetetus.ui.screens

import android.Manifest
import android.os.Build
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import com.mek.theaetetus.ui.MainViewModel
import com.mek.theaetetus.util.Exporter
import com.mek.theaetetus.util.SecurePrefs
import com.mek.theaetetus.worker.DailyReminderWorker
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.concurrent.TimeUnit

@Composable
fun MoreScreen(
    vm: MainViewModel,
    onOpenCannabis: () -> Unit
) {
    val context = LocalContext.current
    val settings by vm.settings.collectAsStateWithLifecycle()
    val scope = rememberCoroutineScope()

    val csvLauncher = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("text/csv")) { uri ->
        if (uri != null) {
            scope.launch {
                val csv = withContext(Dispatchers.IO) {
                    Exporter.toCsv(vm.exportData())
                }
                context.contentResolver.openOutputStream(uri)?.use { out ->
                    out.write(csv.toByteArray())
                }
                Toast.makeText(context, "CSV geëxporteerd", Toast.LENGTH_SHORT).show()
            }
        }
    }

    val jsonLauncher = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        if (uri != null) {
            scope.launch {
                val json = withContext(Dispatchers.IO) {
                    Exporter.toJson(vm.exportData())
                }
                context.contentResolver.openOutputStream(uri)?.use { out ->
                    out.write(json.toByteArray())
                }
                Toast.makeText(context, "JSON geëxporteerd", Toast.LENGTH_SHORT).show()
            }
        }
    }

    val permissionLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) {
            settings?.let { vm.updateSettings(it.copy(reminderEnabled = true)) }
            enqueueReminder(context)
        }
    }

    LazyColumn(
        modifier = Modifier.padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item { Text("Meer", style = MaterialTheme.typography.titleLarge) }

        item {
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("Instellingen", style = MaterialTheme.typography.titleMedium)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Dagelijkse reflectievraag")
                        Switch(
                            checked = settings?.reflectionEnabled == true,
                            onCheckedChange = { enabled ->
                                settings?.let { vm.updateSettings(it.copy(reflectionEnabled = enabled)) }
                            }
                        )
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Dagelijkse melding (max. 1 per dag)")
                        Switch(
                            checked = settings?.reminderEnabled == true,
                            onCheckedChange = { enabled ->
                                if (enabled && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                    permissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                                } else {
                                    settings?.let { vm.updateSettings(it.copy(reminderEnabled = enabled)) }
                                    if (enabled) enqueueReminder(context) else cancelReminder(context)
                                }
                            }
                        )
                    }
                }
            }
        }

        item {
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("AI-koppeling (Mistral)", style = MaterialTheme.typography.titleMedium)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("AI-coach gebruiken in chat")
                        Switch(
                            checked = settings?.aiEnabled == true,
                            onCheckedChange = { enabled ->
                                settings?.let { vm.updateSettings(it.copy(aiEnabled = enabled)) }
                            }
                        )
                    }
                    var apiKey by remember { mutableStateOf("") }
                    var model by remember { mutableStateOf(settings?.aiModel ?: "mistral-small-latest") }
                    OutlinedTextField(
                        value = apiKey,
                        onValueChange = { apiKey = it },
                        label = { Text("Mistral API-sleutel") },
                        placeholder = { Text(if (SecurePrefs.hasApiKey(context)) "Opgeslagen" else "plak je sleutel") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = model,
                        onValueChange = {
                            model = it
                            settings?.let { s -> vm.updateSettings(s.copy(aiModel = it.trim())) }
                        },
                        label = { Text("Model") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    Button(
                        onClick = { SecurePrefs.saveApiKey(context, apiKey.trim()) },
                        enabled = apiKey.isNotBlank(),
                        modifier = Modifier.fillMaxWidth()
                    ) { Text("Sleutel lokaal versleuteld opslaan") }
                    Text(
                        text = "Privacy: alleen je chatberichten worden naar Mistral AI gestuurd, " +
                            "met jouw eigen sleutel (lokaal versleuteld). Scores, sessies, reflectie en " +
                            "cannabis blijven 100% op je toestel. Zonder sleutel of internet gebruikt de app de lokale coach.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }

        item {
            val onDevice by vm.onDeviceAiAvailable.collectAsStateWithLifecycle()
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("On-device AI (NPU/GPU van je toestel)", style = MaterialTheme.typography.titleMedium)
                    Text(
                        text = if (onDevice) {
                            "Model aanwezig — de coach draait volledig lokaal op de chip van je toestel."
                        } else {
                            "Nog geen model gedownload. Na download draait de coach volledig offline op de NPU/GPU."
                        },
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Button(
                        onClick = { vm.downloadOnDeviceModel() },
                        modifier = Modifier.fillMaxWidth()
                    ) { Text(if (onDevice) "Model opnieuw downloaden" else "Download on-device model (~1,5 GB)") }
                }
            }
        }

        item {
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Data", style = MaterialTheme.typography.titleMedium)
                    Button(
                        onClick = { csvLauncher.launch("theaetetus-export.csv") },
                        modifier = Modifier.fillMaxWidth()
                    ) { Text("Exporteer als CSV") }
                    Button(
                        onClick = { jsonLauncher.launch("theaetetus-export.json") },
                        modifier = Modifier.fillMaxWidth()
                    ) { Text("Exporteer als JSON") }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { onOpenCannabis() }
                            .padding(vertical = 12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Cannabisregistratie")
                        Icon(Icons.Filled.ChevronRight, contentDescription = null)
                    }
                }
            }
        }
    }
}

private fun enqueueReminder(context: android.content.Context) {
    val request = PeriodicWorkRequestBuilder<DailyReminderWorker>(24, TimeUnit.HOURS).build()
    WorkManager.getInstance(context).enqueueUniquePeriodicWork(
        "daily_reminder",
        ExistingPeriodicWorkPolicy.UPDATE,
        request
    )
}

private fun cancelReminder(context: android.content.Context) {
    WorkManager.getInstance(context).cancelUniqueWork("daily_reminder")
}
