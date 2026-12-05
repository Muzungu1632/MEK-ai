package com.mek.theaetetus.ui.screens

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.Checkbox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.mek.theaetetus.data.model.Area
import com.mek.theaetetus.data.model.TestScore
import com.mek.theaetetus.ui.MainViewModel
import com.mek.theaetetus.ui.components.VoiceTextField
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

private val dateFormatter = DateTimeFormatter.ofPattern("d MMM", Locale("nl", "NL"))

@Composable
fun DashboardScreen(vm: MainViewModel) {
    LazyColumn(
        modifier = Modifier.padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            Text(
                text = "Voortgang per gebied",
                style = MaterialTheme.typography.titleLarge
            )
        }
        items(vm.areas, key = { it.name }) { area ->
            AreaCard(vm, area)
        }
    }
}

@Composable
private fun AreaCard(vm: MainViewModel, area: Area) {
    val scores by vm.scoresForArea(area).collectAsStateWithLifecycle(initialValue = emptyList())
    val baseline by vm.baselineForArea(area).collectAsStateWithLifecycle(initialValue = null)
    val latest by vm.latestForArea(area).collectAsStateWithLifecycle(initialValue = null)
    var showDialog by remember { mutableStateOf(false) }

    Card(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(text = area.label, style = MaterialTheme.typography.titleMedium)
                Text(
                    text = latest?.let { "Laatste: ${it.score}/10" } ?: "Nog geen meting",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            Spacer(modifier = Modifier.height(8.dp))
            if (scores.isNotEmpty()) {
                ScoreChart(
                    scores = scores,
                    baseline = baseline?.score,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(140.dp)
                )
            } else {
                Text(
                    text = "Nog geen scores. Voeg de nulmeting toe.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            Spacer(modifier = Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                Text(
                    text = baseline?.let { "Nulmeting: ${it.score}/10 (${formatDate(it.timestamp)})" } ?: "Geen nulmeting",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                OutlinedButton(onClick = { showDialog = true }) {
                    Text("Score toevoegen")
                }
            }
        }
    }

    if (showDialog) {
        AddScoreDialog(
            area = area,
            onDismiss = { showDialog = false },
            onSave = { score, note, isBaseline ->
                vm.addScore(area, score, note, isBaseline)
                showDialog = false
            }
        )
    }
}

@Composable
private fun AddScoreDialog(
    area: Area,
    onDismiss: () -> Unit,
    onSave: (score: Int, note: String, isBaseline: Boolean) -> Unit
) {
    var score by remember { mutableFloatStateOf(5f) }
    var note by remember { mutableStateOf("") }
    var isBaseline by remember { mutableStateOf(false) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Score toevoegen — ${area.label}") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("Score: ${score.toInt()}/10", style = MaterialTheme.typography.titleMedium)
                Slider(
                    value = score,
                    onValueChange = { score = it },
                    valueRange = 1f..10f,
                    steps = 8
                )
                VoiceTextField(
                    value = note,
                    onValueChange = { note = it },
                    label = "Notitie (optioneel)"
                )
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(checked = isBaseline, onCheckedChange = { isBaseline = it })
                    Text("Markeren als nulmeting")
                }
            }
        },
        confirmButton = {
            Button(onClick = { onSave(score.toInt(), note, isBaseline) }) {
                Text("Opslaan")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Annuleren") }
        }
    )
}

@Composable
fun ScoreChart(
    scores: List<TestScore>,
    baseline: Int?,
    modifier: Modifier = Modifier
) {
    val primary = MaterialTheme.colorScheme.primary
    val onSurface = MaterialTheme.colorScheme.onSurfaceVariant
    Canvas(modifier = modifier) {
        if (scores.isEmpty()) return@Canvas
        val w = size.width
        val h = size.height
        val pad = 12.dp.toPx()
        val minT = scores.first().timestamp.toFloat()
        val maxT = scores.last().timestamp.toFloat()
        val tRange = (maxT - minT).takeIf { it > 0f } ?: 1f

        fun x(ts: Long) = pad + (ts - minT) / tRange * (w - 2 * pad)
        fun y(score: Int) = h - pad - (score - 1) / 9f * (h - 2 * pad)

        baseline?.let { b ->
            val path = Path().apply {
                moveTo(pad, y(b))
                lineTo(w - pad, y(b))
            }
            drawPath(
                path = path,
                color = onSurface.copy(alpha = 0.6f),
                style = Stroke(
                    width = 2f,
                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 8f))
                )
            )
        }

        val linePath = Path().apply {
            scores.forEachIndexed { i, s ->
                if (i == 0) moveTo(x(s.timestamp), y(s.score)) else lineTo(x(s.timestamp), y(s.score))
            }
        }
        drawPath(
            path = linePath,
            color = primary,
            style = Stroke(width = 3f, cap = StrokeCap.Round)
        )
        scores.forEach { s ->
            drawCircle(color = primary, radius = 5f, center = Offset(x(s.timestamp), y(s.score)))
        }
    }
}

private fun formatDate(timestamp: Long): String =
    Instant.ofEpochMilli(timestamp).atZone(ZoneId.systemDefault()).toLocalDate().format(dateFormatter)
