package mek.ai.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import mek.ai.ChatMessage
import java.time.LocalTime
import java.time.format.DateTimeFormatter

@Composable
fun ChatScreen(state: AppState) {
    val input = remember { mutableStateOf("") }
    val messages = remember(state.data.chat) {
        if (state.data.chat.isEmpty()) listOf(ChatMessage("ai", state.engine.opening())) else state.data.chat
    }
    Column(modifier = Modifier.fillMaxSize().padding(12.dp)) {
        TodayCard(state)
        LazyColumn(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(messages) { msg ->
                val isUser = msg.role == "user"
                Card(
                    colors = CardDefaults.cardColors(
                        containerColor = if (isUser) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceVariant
                    ),
                    modifier = Modifier.fillMaxWidth(if (isUser) 0.85f else 0.9f)
                ) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text(
                            text = msg.text,
                            color = if (isUser) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        if (msg.time.isNotEmpty()) {
                            Text(
                                text = msg.time,
                                style = MaterialTheme.typography.labelSmall,
                                color = if (isUser) MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.6f) else MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.6f)
                            )
                        }
                    }
                }
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
            OutlinedTextField(
                value = input.value,
                onValueChange = { input.value = it },
                modifier = Modifier.weight(1f),
                placeholder = { Text("Typ je gedachte...") }
            )
            Button(onClick = {
                val text = input.value.trim()
                if (text.isEmpty()) return@Button
                input.value = ""
                val time = LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm"))
                state.update { d -> d.copy(chat = d.chat + ChatMessage("user", text, time)) }
                state.markActivity()
                val reply = state.engine.reply(text)
                state.update { d -> d.copy(chat = d.chat + ChatMessage("ai", reply, time)) }
            }) { Text("Stuur") }
        }
        Text(
            "MEK/ai stelt doorvragen. Alles blijft lokaal op dit apparaat.",
            style = MaterialTheme.typography.bodySmall,
            modifier = Modifier.padding(top = 6.dp)
        )
    }
}

@Composable
fun TodayCard(state: AppState) {
    val today = state.repository.todayIso()
    val streak = state.repository.streak(state.data, today)
    val doneEx = state.data.exercises.count { it.done }
    val openMicros = state.data.micros.count { !it.done }
    Card(modifier = Modifier.fillMaxWidth().padding(bottom = 8.dp)) {
        Row(modifier = Modifier.padding(10.dp), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            Text("🔥 $streak dagen", style = MaterialTheme.typography.bodyMedium)
            Text("✅ $doneEx/${state.data.exercises.size} opdrachten", style = MaterialTheme.typography.bodyMedium)
            Text("📋 $openMicros open", style = MaterialTheme.typography.bodyMedium)
        }
    }
}
