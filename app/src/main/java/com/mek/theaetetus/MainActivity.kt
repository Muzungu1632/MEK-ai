package com.mek.theaetetus

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Assignment
import androidx.compose.material.icons.filled.ChatBubble
import androidx.compose.material.icons.filled.Dashboard
import androidx.compose.material.icons.filled.EventNote
import androidx.compose.material.icons.filled.MoreHoriz
import androidx.compose.material.icons.filled.Psychology
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.mek.theaetetus.ui.MainViewModel
import com.mek.theaetetus.ui.screens.AssignmentsScreen
import com.mek.theaetetus.ui.screens.CannabisScreen
import com.mek.theaetetus.ui.screens.ChatScreen
import com.mek.theaetetus.ui.screens.DashboardScreen
import com.mek.theaetetus.ui.screens.MoreScreen
import com.mek.theaetetus.ui.screens.ReflectionScreen
import com.mek.theaetetus.ui.screens.SessionsScreen
import com.mek.theaetetus.ui.theme.TheaetetusTheme

sealed class Route(val route: String, val labelRes: Int) {
    data object Dashboard : Route("dashboard", R.string.nav_dashboard)
    data object Coach : Route("coach", R.string.nav_coach)
    data object Assignments : Route("assignments", R.string.nav_assignments)
    data object Sessions : Route("sessions", R.string.nav_sessions)
    data object Reflection : Route("reflection", R.string.nav_reflection)
    data object More : Route("more", R.string.nav_more)
}

private val bottomRoutes = listOf(
    Route.Dashboard, Route.Coach, Route.Assignments, Route.Sessions, Route.Reflection, Route.More
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            TheaetetusTheme {
                val navController = rememberNavController()
                val vm: MainViewModel = viewModel()
                Scaffold(
                    bottomBar = {
                        NavigationBar {
                            val navBackStackEntry by navController.currentBackStackEntryAsState()
                            val currentRoute = navBackStackEntry?.destination?.route
                            bottomRoutes.forEach { item ->
                                NavigationBarItem(
                                    selected = currentRoute == item.route,
                                    onClick = {
                                        navController.navigate(item.route) {
                                            popUpTo(navController.graph.startDestinationId) {
                                                saveState = true
                                            }
                                            launchSingleTop = true
                                            restoreState = true
                                        }
                                    },
                                    icon = {
                                        when (item) {
                                            Route.Dashboard -> Icon(Icons.Filled.Dashboard, contentDescription = null)
                                            Route.Coach -> Icon(Icons.Filled.ChatBubble, contentDescription = null)
                                            Route.Assignments -> Icon(Icons.Filled.Assignment, contentDescription = null)
                                            Route.Sessions -> Icon(Icons.Filled.EventNote, contentDescription = null)
                                            Route.Reflection -> Icon(Icons.Filled.Psychology, contentDescription = null)
                                            Route.More -> Icon(Icons.Filled.MoreHoriz, contentDescription = null)
                                        }
                                    },
                                    label = { Text(stringResource(item.labelRes)) }
                                )
                            }
                        }
                    }
                ) { innerPadding ->
                    NavHost(
                        navController = navController,
                        startDestination = Route.Dashboard.route,
                        modifier = Modifier.padding(innerPadding)
                    ) {
                        composable(Route.Dashboard.route) { DashboardScreen(vm) }
                        composable(Route.Coach.route) { ChatScreen(vm) }
                        composable(Route.Assignments.route) { AssignmentsScreen(vm) }
                        composable(Route.Sessions.route) { SessionsScreen(vm) }
                        composable(Route.Reflection.route) { ReflectionScreen(vm) }
                        composable(Route.More.route) {
                            MoreScreen(
                                vm = vm,
                                onOpenCannabis = { navController.navigate("cannabis") }
                            )
                        }
                        composable("cannabis") { CannabisScreen(vm) }
                    }
                }
            }
        }
    }
}
