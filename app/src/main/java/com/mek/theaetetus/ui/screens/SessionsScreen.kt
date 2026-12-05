package com.mek.theaetetus.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.mek.theaetetus.data.model.SessionLog
import com.mek.theaetetus.ui.MainViewModel
import com.mek.theaetetus.ui.components.VoiceTextField
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

private val sessionDateFormatter =
    DateTimeFormatter.ofPattern("d MMMM yyyy", Locale("nl", "NL"))

@Composable
fun SessionsScreen(vm: MainViewModel) {
    val sessions by vm.sessions.collectAsStateWithLifecycle()
    var showDialog by remember { mutableStateOf(false) }

    Scaffold(
        floatingActionButton = {
            FloatingActionButton(onClick = { showDialog = true }) {
                Icon(Icons.Filled.Add, contentDescription = "Sessie toevoegen")
            }
        }
    ) { innerPadding ->
        LazyColumn(
            modifier = Modifier.padding(innerPadding).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Text("Sessielog", style = MaterialTheme.typography.titleLarge)
            }
            items(sessions, key = { it.id }) { session ->
                Card(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(session.title, style = MaterialTheme.typography.titleMedium)
                        Text(
                            formatSessionDate(session.date),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        if (session.discussed.isNotBlank()) {
                            Text("Besproken: ${session.discussed}", style = MaterialTheme.typography.bodyMedium)
                        }
                        if (session.improvements.isNotBlank()) {
                            Text("Verbeterpunten: ${session.improvements}", style = MaterialTheme.typography.bodyMedium)
                        }
                        if (session.agreements.isNotBlank()) {
                            Text("Afspraken: ${session.agreements}", style = MaterialTheme.typography.bodyMedium)
                        }
                    }
                }
            }
        }
    }

    if (showDialog) {
        SessionDialog(
            onDismiss = { showDialog = false },
            onSave = { session ->
                vm.saveSession(session)
                showDialog = false
            }
        )
    }
}

@Composable
private fun SessionDialog(
    onDismiss: () -> Unit,
    onSave: (SessionLog) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var discussed by remember { mutableStateOf("") }
    var improvements by remember { mutableStateOf("") }
    var agreements by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Nieuwe sessie") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Titel (bijv. maand)") },
                    modifier = Modifier.fillMaxWidth()
                )
                VoiceTextField(
                    value = discussed,
                    onValueChange = { discussed = it },
                    label = "Wat is besproken?"
                )
                VoiceTextField(
                    value = improvements,
                    onValueChange = { improvements = it },
                    label = "Verbeterpunten"
                )
                VoiceTextField(
                    value = agreements,
                    onValueChange = { agreements = it },
                    label = "Afspraken"
                )
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    onSave(
                        SessionLog(
                            title = title.trim(),
                            date = System.currentTimeMillis(),
                            discussed = discussed.trim(),
                            improvements = improvements.trim(),
                            agreements = agreements.trim()
                        )
                    )
                },
                enabled = title.isNotBlank()
            ) {
                Text("Opslaan")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Annuleren") }
        }
    )
}

private fun formatSessionDate(timestamp: Long): String =
    Instant.ofEpochMilli(timestamp).atZone(ZoneId.systemDefault()).toLocalDate().format(sessionDateFormatter)
