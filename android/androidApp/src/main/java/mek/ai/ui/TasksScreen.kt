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
import mek.ai.taskDefs

@Composable
fun TasksScreen(state: AppState) {
    val newMicro = remember { mutableStateOf("") }
    Column(modifier = Modifier.fillMaxSize().padding(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Taken (de app vinkt automatisch af)", style = MaterialTheme.typography.titleLarge)
        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            itemsIndexed(taskDefs) { _, t ->
                val done = t.done(state.data)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(if (done) "✅" else t.icon)
                    Text(t.text + if (done) " — afgevinkt door de app" else "", modifier = Modifier.weight(1f))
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
                if (state.data.micros.any { it.text.equals(text, ignoreCase = true) }) { newMicro.value = ""; return@Button }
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
                            state.update { d -> d.copy(micros = d.micros.mapIndexed { i, m -> if (i == index) m.copy(done = checked) else m }) }
                            if (checked) state.markActivity()
                        }
                    )
                    Text(micro.text, modifier = Modifier.weight(1f))
                }
            }
        }
    }
}
