package mek.ai.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import mek.ai.Goal
import java.time.LocalDate

@Composable
fun ProgressScreen(state: AppState) {
    val newGoal = remember { mutableStateOf("") }
    val today = remember { LocalDate.now().toString() }
    val streak = state.repository.streak(state.data, today)
    val best = state.repository.bestStreak(state.data)
    val doneEx = state.data.exercises.count { it.done }
    Column(modifier = Modifier.fillMaxSize().padding(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Voortgang", style = MaterialTheme.typography.titleLarge)
        Text("🔥 $streak dagen streak — niet de keten breken! (beste reeks: $best)", style = MaterialTheme.typography.bodyLarge)
        Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            StatBox("$doneEx/${state.data.exercises.size}", "opdrachten")
            StatBox("${state.data.micros.count { it.done }}", "micro-opdrachten")
        }
        Text("${doneEx} van ${state.data.exercises.size} opdrachten", style = MaterialTheme.typography.bodySmall)
        LinearProgressIndicator(
            progress = { if (state.data.exercises.isEmpty()) 0f else doneEx.toFloat() / state.data.exercises.size },
            modifier = Modifier.fillMaxWidth()
        )
        Text("Maandoverzicht (activiteit per dag)", style = MaterialTheme.typography.titleMedium)
        MonthChart(state.data.activity)
        Text("Doelen", style = MaterialTheme.typography.titleMedium)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(
                value = newGoal.value,
                onValueChange = { newGoal.value = it },
                modifier = Modifier.weight(1f),
                placeholder = { Text("Nieuw doel...") }
            )
            Button(onClick = {
                val text = newGoal.value.trim()
                if (text.isEmpty()) return@Button
                newGoal.value = ""
                state.update { d -> d.copy(goals = d.goals + Goal(text)) }
            }) { Text("Toevoegen") }
        }
        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            itemsIndexed(state.data.goals) { index, goal ->
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Checkbox(
                        checked = goal.done,
                        onCheckedChange = { checked ->
                            state.update { d ->
                                d.copy(goals = d.goals.mapIndexed { i, g -> if (i == index) g.copy(done = checked) else g })
                            }
                        }
                    )
                    Text(goal.text, modifier = Modifier.weight(1f))
                }
            }
        }
    }
}

@Composable
private fun StatBox(value: String, label: String) {
    Column {
        Text(value, style = MaterialTheme.typography.headlineMedium, color = MaterialTheme.colorScheme.primary)
        Text(label, style = MaterialTheme.typography.bodySmall)
    }
}

@Composable
private fun MonthChart(activity: Map<String, Int>) {
    val today = LocalDate.now()
    val daysInMonth = today.lengthOfMonth()
    val values = (1..daysInMonth).map { d ->
        val key = "%04d-%02d-%02d".format(today.year, today.monthValue, d)
        activity[key] ?: 0
    }
    val max = maxOf(1, values.max())
    Canvas(modifier = Modifier.fillMaxWidth().height(160.dp)) {
        val barW = size.width / daysInMonth
        values.forEachIndexed { i, v ->
            val h = (v.toFloat() / max) * (size.height - 20f)
            drawRect(
                color = if (v > 0) Color(0xFF6EA8FE) else Color(0xFF26324A),
                topLeft = Offset(i * barW + 1f, size.height - h),
                size = androidx.compose.ui.geometry.Size(barW - 2f, h)
            )
        }
    }
}
