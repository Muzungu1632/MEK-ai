package mek.ai.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import mek.ai.modelCatalog

@Composable
fun SettingsScreen(state: AppState) {
    var modelExpanded by remember { mutableStateOf(false) }
    val selected = modelCatalog.firstOrNull { it.id == state.data.settings.let { s -> modelIdOf(state) } } ?: modelCatalog.last()
    Column(modifier = Modifier.fillMaxSize().padding(12.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Text("Instellingen", style = MaterialTheme.typography.titleLarge)

        Text("🧠 AI-model (on-device)", style = MaterialTheme.typography.titleMedium)
        Text(
            "Het model draait volledig lokaal. Zonder model gebruikt MEK/ai de ingebouwde Socratische regel-engine.",
            style = MaterialTheme.typography.bodySmall
        )
        ExposedDropdownMenuBox(expanded = modelExpanded, onExpandedChange = { modelExpanded = it }) {
            TextField(
                value = selected.name,
                onValueChange = {},
                readOnly = true,
                trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = modelExpanded) },
                modifier = Modifier.fillMaxWidth().menuAnchor()
            )
            ExposedDropdownMenu(expanded = modelExpanded, onDismissRequest = { modelExpanded = false }) {
                modelCatalog.forEach { m ->
                    DropdownMenuItem(
                        text = { Text(m.name) },
                        onClick = {
                            state.update { d -> d.copy(settings = d.settings.copy(modelId = m.id)) }
                            modelExpanded = false
                        }
                    )
                }
            }
        }
        Button(onClick = { }) { Text("Model downloaden (${selected.sizeBytes / 1000000} MB)") }
        Text("Creativiteit: ${state.data.settings.temperature}", style = MaterialTheme.typography.bodySmall)
        Slider(
            value = state.data.settings.temperature.toFloat(),
            onValueChange = { v -> state.update { d -> d.copy(settings = d.settings.copy(temperature = v.toDouble())) } },
            valueRange = 0f..1f,
            steps = 9
        )

        Text("🎨 Weergave", style = MaterialTheme.typography.titleMedium)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Switch(
                checked = state.data.settings.lightTheme,
                onCheckedChange = { c -> state.update { d -> d.copy(settings = d.settings.copy(lightTheme = c)) } }
            )
            Text("Licht thema")
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Switch(
                checked = state.data.settings.reminder,
                onCheckedChange = { c -> state.update { d -> d.copy(settings = d.settings.copy(reminder = c)) } }
            )
            Text("Dagelijkse herinnering (push-notificatie)")
        }

        Text("🔒 Privacy", style = MaterialTheme.typography.titleMedium)
        Text("Alle gegevens blijven lokaal op dit apparaat. Geen account, geen cloud.", style = MaterialTheme.typography.bodyMedium)
        Button(onClick = { state.update { d -> d.copy(chat = emptyList()) } }) { Text("Gesprek wissen") }
        Button(
            onClick = {
                state.repository.clear()
                state.update { mek.ai.AppData() }
            },
            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFD64545))
        ) { Text("Alle lokale gegevens wissen", color = Color.White) }
    }
}

private fun modelIdOf(state: AppState): String = state.data.settings.modelId
