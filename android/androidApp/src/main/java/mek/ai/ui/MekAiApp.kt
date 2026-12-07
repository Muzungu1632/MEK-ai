package mek.ai.ui

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import mek.ai.AppData
import mek.ai.Repository
import mek.ai.SocraticEngine

sealed class Screen(val route: String, val label: String) {
    object Chat : Screen("chat", "Gesprek")
    object Exercises : Screen("exercises", "Opdrachten")
    object Progress : Screen("progress", "Voortgang")
    object Reflect : Screen("reflect", "Reflectie")
    object Settings : Screen("settings", "Instellingen")
}

val bottomScreens = listOf(Screen.Chat, Screen.Exercises, Screen.Progress, Screen.Reflect, Screen.Settings)

class AppState(val repository: Repository) {
    val engine = SocraticEngine()
    var data by mutableStateOf(repository.load())
        private set

    fun update(block: (AppData) -> AppData) {
        data = block(data)
        repository.save(data)
    }

    fun markActivity() {
        update { repository.markActivity(it) }
    }
}

@Composable
fun MekAiApp(repository: Repository) {
    val state = remember { AppState(repository) }
    val navController = rememberNavController()
    val dark = !state.data.settings.lightTheme
    MaterialTheme(colorScheme = if (dark) darkColorScheme() else lightColorScheme()) {
        Scaffold(
            bottomBar = {
                NavigationBar {
                    val entry by navController.currentBackStackEntryAsState()
                    bottomScreens.forEach { screen ->
                        NavigationBarItem(
                            selected = entry?.destination?.hierarchy?.any { it.route == screen.route } == true,
                            onClick = { navController.navigate(screen.route) { popUpTo(navController.graph.startDestinationId) } },
                            label = { Text(screen.label) },
                            icon = { Icon(Icons.Default.Star, contentDescription = screen.label) }
                        )
                    }
                }
            }
        ) { innerPadding ->
            NavHost(
                navController = navController,
                startDestination = Screen.Chat.route,
                modifier = Modifier.padding(innerPadding)
            ) {
                composable(Screen.Chat.route) { ChatScreen(state) }
                composable(Screen.Exercises.route) { ExercisesScreen(state) }
                composable(Screen.Progress.route) { ProgressScreen(state) }
                composable(Screen.Reflect.route) { ReflectionScreen(state) }
                composable(Screen.Settings.route) { SettingsScreen(state) }
            }
        }
    }
}
