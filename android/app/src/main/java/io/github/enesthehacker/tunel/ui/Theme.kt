package io.github.enesthehacker.tunel.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

/** Web sürümüyle (vpn/style.css) aynı renkler. */
object Palette {
    val Bg = Color(0xFF070D16)
    val Card = Color(0xFF0F1A29)
    val CardHi = Color(0xFF12223A)
    val Line = Color(0xFF1D2B3E)
    val Line2 = Color(0xFF2A3C54)
    val Text = Color(0xFFE9F1FB)
    val Muted = Color(0xFF8EA3BB)
    val Dim = Color(0xFF5F7590)
    val Mint = Color(0xFF3EE8B0)
    val Mint2 = Color(0xFF1FBF8C)
    val Sky = Color(0xFF3CC0FF)
    val Amber = Color(0xFFFFBF4D)
    val Orange = Color(0xFFFF8F4D)
    val Red = Color(0xFFFF6B7A)
}

private val colors = darkColorScheme(
    primary = Palette.Mint,
    onPrimary = Color(0xFF04261B),
    secondary = Palette.Sky,
    background = Palette.Bg,
    onBackground = Palette.Text,
    surface = Palette.Card,
    onSurface = Palette.Text,
    surfaceVariant = Palette.CardHi,
    onSurfaceVariant = Palette.Muted,
    outline = Palette.Line2,
    outlineVariant = Palette.Line,
    error = Palette.Red,
    // Alt bildirim (snackbar) koyu temaya uysun.
    inverseSurface = Palette.CardHi,
    inverseOnSurface = Palette.Text,
    inversePrimary = Palette.Mint,
)

@Composable
fun TunelTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = colors, typography = Typography(), content = content)
}
