package com.mek.theaetetus.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val LightColors = lightColorScheme(
    primary = SageDark,
    onPrimary = Sand,
    primaryContainer = SageLight,
    onPrimaryContainer = SageDark,
    secondary = Sage,
    background = Sand,
    onBackground = Ink,
    surface = Sand,
    onSurface = Ink,
    surfaceVariant = SandDark,
    onSurfaceVariant = Muted,
    outline = Muted
)

private val DarkColors = darkColorScheme(
    primary = Sage,
    onPrimary = Ink,
    primaryContainer = SageDark,
    onPrimaryContainer = SageLight,
    secondary = Sage,
    background = Color(0xFF211E1A),
    onBackground = Sand,
    surface = Color(0xFF2B2721),
    onSurface = Sand,
    surfaceVariant = Color(0xFF3A352E),
    onSurfaceVariant = Color(0xFFB8B0A4),
    outline = Color(0xFF7A746B)
)

@Composable
fun TheaetetusTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        content = content
    )
}
