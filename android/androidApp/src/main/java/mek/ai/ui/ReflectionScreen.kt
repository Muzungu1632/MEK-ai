package mek.ai.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import mek.ai.Reflection
import mek.ai.reflectQuestions
import java.time.LocalDate

@Composable
fun ReflectionScreen(state: AppState) {
    val answer = remember { mutableStateOf("") }
    val query = remember { mutableStateOf("") }
    val visible = remember(state.data.reflections, query.value) {
        state.data.reflections
            .filter { query.value.isBlank() || (it.date + " " + it.text).lowercase().contains(query.value.lowercase()) }
            .reversed()
    }
    Column(modifier = Modifier.fillMaxSize().padding(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Reflectie", style = MaterialTheme.typography.titleLarge)
        val idx = remember(state.data.lastReflectIndex) {
            var i: Int
            do { i = reflectQuestions.indices.random() } while (i == state.data.lastReflectIndex && reflectQuestions.size > 1)
            i
        }
        Text(reflectQuestions[idx], style = MaterialTheme.typography.bodyLarge)
        Button(onClick = {
            state.update { d ->
                var i: Int
                do { i = reflectQuestions.indices.random() } while (i == d.lastReflectIndex && reflectQuestions.size > 1)
                d.copy(lastReflectIndex = i)
            }
        }) { Text("Volgende vraag") }
        OutlinedTextField(
            value = answer.value,
            onValueChange = { answer.value = it },
            modifier = Modifier.fillMaxWidth(),
            placeholder = { Text("Je antwoord (blijft lokaal)...") },
            minLines = 4
        )
        Button(onClick = {
            val text = answer.value.trim()
            if (text.isEmpty()) return@Button
            answer.value = ""
            state.update { d ->
                d.copy(reflections = d.reflections + Reflection(LocalDate.now().toString(), text))
            }
            state.markActivity()
        }) { Text("Bewaar reflectie") }
        OutlinedTextField(
            value = query.value,
            onValueChange = { query.value = it },
            modifier = Modifier.fillMaxWidth(),
            placeholder = { Text("Zoek in reflecties...") }
        )
        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(visible) { r ->
                Text("${r.date}: ${r.text}", style = MaterialTheme.typography.bodyMedium)
            }
        }
    }
}
