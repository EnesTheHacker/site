package io.github.enesthehacker.tunel.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

object Palette {
    val Bg = Color(0xFF070D16)
    val Card = Color(0xFF0F1A29)
    val Line = Color(0xFF22334A)
    val Text = Color(0xFFE9F1FB)
    val Muted = Color(0xFF8EA3BB)
    val Mint = Color(0xFF3EE8B0)
    val OnMint = Color(0xFF04261B)
    val Amber = Color(0xFFFFBF4D)
}

private val colors = darkColorScheme(
    primary = Palette.Mint,
    onPrimary = Palette.OnMint,
    background = Palette.Bg,
    onBackground = Palette.Text,
    surface = Palette.Bg,
    onSurface = Palette.Text,
    onSurfaceVariant = Palette.Muted,
    outline = Palette.Line,
)

@Composable
fun TunelTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = colors, content = content)
}
