package mek.ai.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import mek.ai.MicroTask

@Composable
fun ExercisesScreen(state: AppState) {
    val newMicro = remember { mutableStateOf("") }
    Column(modifier = Modifier.fillMaxSize().padding(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Socratische opdrachten", style = MaterialTheme.typography.titleLarge)
        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            itemsIndexed(state.data.exercises) { _, ex ->
                Column(modifier = Modifier.fillMaxWidth()) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("${ex.icon} ${ex.title} (${ex.doneSteps.size}/${ex.steps.size})", style = MaterialTheme.typography.titleMedium)
                    }
                    Text(ex.description, style = MaterialTheme.typography.bodySmall)
                    ex.steps.forEachIndexed { i, step ->
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Checkbox(
                                checked = ex.doneSteps.contains(i),
                                onCheckedChange = { checked ->
                                    state.update { d ->
                                        d.copy(exercises = d.exercises.map { e ->
                                            if (e.id == ex.id) {
                                                val ds = if (checked) e.doneSteps + i else e.doneSteps - i
                                                e.copy(doneSteps = ds.distinct())
                                            } else e
                                        })
                                    }
                                    if (checked && state.data.exercises.first { it.id == ex.id }.done) state.markActivity()
                                }
                            )
                            Text(step)
                        }
                    }
                }
            }
        }
        Text("Dagelijkse micro-opdrachten", style = MaterialTheme.typography.titleLarge)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(
                value = newMicro.value,
                onValueChange = { newMicro.value = it.take(120) },
                modifier = Modifier.weight(1f),
                placeholder = { Text("Nieuwe micro-opdracht...") }
            )
            Button(onClick = {
                val text = newMicro.value.trim()
                if (text.isEmpty()) return@Button
                if (state.data.micros.any { it.text.equals(text, ignoreCase = true) }) {
                    newMicro.value = ""
                    return@Button
                }
                newMicro.value = ""
                state.update { d -> d.copy(micros = d.micros + MicroTask(text)) }
            }) { Text("Toevoegen") }
        }
        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            itemsIndexed(state.data.micros) { index, micro ->
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Checkbox(
                        checked = micro.done,
                        onCheckedChange = { checked ->
                            state.update { d ->
                                d.copy(micros = d.micros.mapIndexed { i, m -> if (i == index) m.copy(done = checked) else m })
                            }
                            if (checked) state.markActivity()
                        }
                    )
                    Text(micro.text, modifier = Modifier.weight(1f))
                }
            }
        }
    }
}
