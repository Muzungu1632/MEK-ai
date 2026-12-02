package com.mek.theaetetus.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.mek.theaetetus.ui.MainViewModel
import com.mek.theaetetus.ui.components.SpeakButton
import com.mek.theaetetus.ui.components.VoiceTextField
import com.mek.theaetetus.ui.components.rememberSpeaker
import com.mek.theaetetus.util.ReflectionQuestions
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

@Composable
fun ReflectionScreen(vm: MainViewModel) {
    val today = LocalDate.now().toEpochDay()
    val question = ReflectionQuestions.forDay(today)
    val todayAnswer by vm.reflectionForDay(today).collectAsStateWithLifecycle(initialValue = null)
    val all by vm.allReflections.collectAsStateWithLifecycle()
    val settings by vm.settings.collectAsStateWithLifecycle()

    var answer by remember(today, todayAnswer?.id) { mutableStateOf(todayAnswer?.answer ?: "") }
    val speaker = rememberSpeaker()

    LazyColumn(
        modifier = Modifier.padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text("Reflectie", style = MaterialTheme.typography.titleLarge)
        }
        if (settings?.reflectionEnabled == true) {
            item {
                Card(modifier = Modifier.fillMaxWidth()) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text(
                            text = "Vraag van vandaag",
                            style = MaterialTheme.typography.titleMedium
                        )
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                question,
                                style = MaterialTheme.typography.bodyLarge,
                                modifier = Modifier.weight(1f)
                            )
                            SpeakButton(text = question, speaker = speaker)
                        }
                        VoiceTextField(
                            value = answer,
                            onValueChange = {
                                answer = it
                                vm.saveReflection(today, question, it)
                            },
                            label = "Jouw antwoord",
                            minLines = 3
                        )
                    }
                }
            }
        }
        item {
            Text("Eerdere antwoorden", style = MaterialTheme.typography.titleMedium)
        }
        items(all, key = { it.id }) { item ->
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(
                        LocalDate.ofEpochDay(item.day).format(
                            DateTimeFormatter.ofPattern("d MMMM yyyy", Locale("nl", "NL"))
                        ),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Text(item.question, style = MaterialTheme.typography.bodyMedium)
                    if (item.answer.isNotBlank()) {
                        Text(item.answer, style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
        }
    }
}
