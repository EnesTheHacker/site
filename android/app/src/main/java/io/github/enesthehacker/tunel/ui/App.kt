package io.github.enesthehacker.tunel.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import io.github.enesthehacker.tunel.vpn.TunnelState

private enum class Screen { Home, Help, Licenses }

@Composable
fun App(state: TunnelState, onConnect: () -> Unit, onDisconnect: () -> Unit, help: HelpActions) {
    var screen by rememberSaveable { mutableStateOf(Screen.Home) }
    TunelTheme {
        Box(Modifier.fillMaxSize().background(Palette.Bg).safeDrawingPadding()) {
            when (screen) {
                Screen.Home -> HomePage(
                    state,
                    onButton = if (state is TunnelState.Off || state is TunnelState.Failed) onConnect else onDisconnect,
                    onHelp = { screen = Screen.Help },
                )
                Screen.Help -> HelpPage(
                    state,
                    help,
                    onBack = { screen = Screen.Home },
                    onLicenses = { screen = Screen.Licenses },
                )
                Screen.Licenses -> LicensesPage(onBack = { screen = Screen.Help })
            }
        }
    }
}
