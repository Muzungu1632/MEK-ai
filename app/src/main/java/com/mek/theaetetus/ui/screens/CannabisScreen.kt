package com.mek.theaetetus.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Card
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.mek.theaetetus.ui.MainViewModel
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

@Composable
fun CannabisScreen(vm: MainViewModel) {
    val today = LocalDate.now().toEpochDay()
    val entry by vm.cannabisForDay(today).collectAsStateWithLifecycle(initialValue = null)
    val history by vm.allCannabis.collectAsStateWithLifecycle()
    val usedLast30 by vm.usedLast30Days.collectAsStateWithLifecycle()

    LazyColumn(
        modifier = Modifier.padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text("Cannabisregistratie", style = MaterialTheme.typography.titleLarge)
        }
        item {
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Text("Heb je vandaag gebruikt?", style = MaterialTheme.typography.titleMedium)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(
                            selected = entry?.used == true,
                            onClick = { vm.setCannabisUsed(today, true) },
                            label = { Text("Ja") }
                        )
                        FilterChip(
                            selected = entry?.used == false,
                            onClick = { vm.setCannabisUsed(today, false) },
                            label = { Text("Nee") }
                        )
                    }
                    Text(
                        text = "Gebruikt in de afgelopen 30 dagen: $usedLast30 dagen",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
        item {
            Text("Historie", style = MaterialTheme.typography.titleMedium)
        }
        items(history, key = { it.id }) { e ->
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    LocalDate.ofEpochDay(e.day).format(
                        DateTimeFormatter.ofPattern("EEEE d MMMM yyyy", Locale("nl", "NL"))
                    )
                )
                Text(if (e.used) "Ja" else "Nee")
            }
        }
    }
}
