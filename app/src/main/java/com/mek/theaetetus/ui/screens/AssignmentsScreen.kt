package com.mek.theaetetus.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.Checkbox
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.mek.theaetetus.data.model.Assignment
import com.mek.theaetetus.data.model.AssignmentType
import com.mek.theaetetus.ui.MainViewModel
import com.mek.theaetetus.ui.components.VoiceTextField
import com.mek.theaetetus.util.StreakCalculator
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

@Composable
fun AssignmentsScreen(vm: MainViewModel) {
    val assignments by vm.assignments.collectAsStateWithLifecycle()
    val completions by vm.completionTimestamps.collectAsStateWithLifecycle()
    var showDialog by remember { mutableStateOf(false) }

    val streak = StreakCalculator.currentStreak(completions)
    val week = StreakCalculator.last7Days(completions)

    Scaffold(
        floatingActionButton = {
            FloatingActionButton(onClick = { showDialog = true }) {
                Icon(Icons.Filled.Add, contentDescription = "Opdracht toevoegen")
            }
        }
    ) { innerPadding ->
        LazyColumn(
            modifier = Modifier.padding(innerPadding).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Text("Micro-opdrachten", style = MaterialTheme.typography.titleLarge)
            }
            item {
                Card(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text(
                            text = "Streak: $streak ${if (streak == 1) "dag" else "dagen"} achtereen",
                            style = MaterialTheme.typography.titleMedium
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Text("Afgerond afgelopen 7 dagen:", style = MaterialTheme.typography.bodyMedium)
                        week.forEach { (day, count) ->
                            Text(
                                text = "${day.format(DateTimeFormatter.ofPattern("EEE d MMM", Locale("nl", "NL")))}: $count",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }
            items(assignments, key = { it.id }) { assignment ->
                AssignmentCard(vm, assignment)
            }
        }
    }

    if (showDialog) {
        AddAssignmentDialog(
            onDismiss = { showDialog = false },
            onSave = { title, description, type, link ->
                vm.addAssignment(title, description, type, link)
                showDialog = false
            }
        )
    }
}

@Composable
private fun AssignmentCard(vm: MainViewModel, assignment: Assignment) {
    val context = LocalContext.current
    var note by remember(assignment.id) { mutableStateOf(assignment.note) }

    Card(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Checkbox(
                    checked = assignment.completed,
                    onCheckedChange = { vm.setAssignmentCompleted(assignment, it) }
                )
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = assignment.title,
                        style = MaterialTheme.typography.titleMedium
                    )
                    Text(
                        text = assignment.type.label,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
            if (assignment.description.isNotBlank()) {
                Text(assignment.description, style = MaterialTheme.typography.bodyMedium)
            }
            if (assignment.link.isNotBlank()) {
                TextButton(onClick = {
                    runCatching {
                        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(assignment.link)))
                    }
                }) {
                    Text("Open link")
                }
            }
            VoiceTextField(
                value = note,
                onValueChange = {
                    note = it
                    vm.saveAssignmentNote(assignment, it)
                },
                label = "Eigen notitie"
            )
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AddAssignmentDialog(
    onDismiss: () -> Unit,
    onSave: (title: String, description: String, type: AssignmentType, link: String) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var description by remember { mutableStateOf("") }
    var link by remember { mutableStateOf("") }
    var expanded by remember { mutableStateOf(false) }
    var type by remember { mutableStateOf(AssignmentType.EXERCISE) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Nieuwe opdracht") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Titel") },
                    modifier = Modifier.fillMaxWidth()
                )
                VoiceTextField(
                    value = description,
                    onValueChange = { description = it },
                    label = "Beschrijving"
                )
                ExposedDropdownMenuBox(
                    expanded = expanded,
                    onExpandedChange = { expanded = it }
                ) {
                    OutlinedTextField(
                        value = type.label,
                        onValueChange = {},
                        readOnly = true,
                        label = { Text("Type") },
                        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = expanded) },
                        modifier = Modifier
                            .menuAnchor()
                            .fillMaxWidth()
                    )
                    ExposedDropdownMenu(
                        expanded = expanded,
                        onDismissRequest = { expanded = false }
                    ) {
                        AssignmentType.entries.forEach { t ->
                            DropdownMenuItem(
                                text = { Text(t.label) },
                                onClick = {
                                    type = t
                                    expanded = false
                                }
                            )
                        }
                    }
                }
                OutlinedTextField(
                    value = link,
                    onValueChange = { link = it },
                    label = { Text("Link (optioneel)") },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            Button(
                onClick = { onSave(title.trim(), description.trim(), type, link.trim()) },
                enabled = title.isNotBlank()
            ) {
                Text("Toevoegen")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Annuleren") }
        }
    )
}
