package io.github.enesthehacker.tunel.ui

import android.os.SystemClock
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.withLink
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.enesthehacker.tunel.R
import io.github.enesthehacker.tunel.vpn.TunnelState
import kotlinx.coroutines.delay

private const val TERMS = "https://www.cloudflare.com/application/terms/"

/** Tek düğmeli ana ekran. */
@Composable
fun HomePage(state: TunnelState, onButton: () -> Unit, onHelp: () -> Unit) {
    val words = words(state)
    BoxWithConstraints(Modifier.fillMaxSize()) {
        // Büyük yazı tipinde ya da yatayda sığmazsa kayar; sığarsa düğme ortada durur.
        Column(
            Modifier.verticalScroll(rememberScrollState()).heightIn(min = maxHeight).fillMaxWidth().padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.SpaceBetween,
        ) {
            Text("Tünel", color = Palette.Muted, fontSize = 18.sp, fontWeight = FontWeight.SemiBold)

            Column(Modifier.padding(vertical = 24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                BigButton(state, words.button, onButton)
                Spacer(Modifier.height(36.dp))
                Text(
                    words.title,
                    Modifier.semantics { liveRegion = LiveRegionMode.Polite },
                    color = if (state is TunnelState.Failed) Palette.Amber else Palette.Text,
                    fontSize = 28.sp,
                    lineHeight = 34.sp,
                    fontWeight = FontWeight.Bold,
                    textAlign = TextAlign.Center,
                )
                Spacer(Modifier.height(8.dp))
                Text(
                    when (state) {
                        is TunnelState.On -> elapsed(state.since)
                        TunnelState.Connecting -> if (isSlow()) SLOW else words.detail
                        else -> words.detail
                    },
                    Modifier.widthIn(max = 320.dp),
                    color = Palette.Muted,
                    fontSize = 16.sp,
                    lineHeight = 22.sp,
                    textAlign = TextAlign.Center,
                    minLines = 3, // yazı uzayınca düğme yerinden oynamasın
                )
            }

            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                TextButton(onHelp) { Text("Sorun mu var?", fontSize = 16.sp) }
                Spacer(Modifier.height(4.dp))
                Terms()
            }
        }
    }
}

@Composable
private fun BigButton(state: TunnelState, label: String, onClick: () -> Unit) {
    val on = state is TunnelState.On
    val busy = state is TunnelState.Connecting || state is TunnelState.Reconnecting
    val fill by animateColorAsState(if (on) Palette.Mint else Palette.Card, tween(400), label = "dolgu")
    val ink by animateColorAsState(if (on) Palette.OnMint else Palette.Mint, tween(400), label = "yazı")
    Box(contentAlignment = Alignment.Center) {
        Ring(busy, if (on) Palette.Mint.copy(alpha = 0.35f) else Palette.Line)
        Surface(onClick, Modifier.size(200.dp), shape = CircleShape, color = fill, contentColor = ink) {
            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                Icon(painterResource(R.drawable.ic_power), contentDescription = null, Modifier.size(56.dp))
                Spacer(Modifier.height(8.dp))
                Text(label, fontSize = 20.sp, lineHeight = 24.sp, fontWeight = FontWeight.SemiBold, textAlign = TextAlign.Center)
            }
        }
    }
}

/** Düğmenin çevresindeki halka; bağlanırken döner. */
@Composable
private fun Ring(turning: Boolean, color: Color) {
    val angle = if (turning) {
        rememberInfiniteTransition(label = "halka")
            .animateFloat(0f, 360f, infiniteRepeatable(tween(1100, easing = LinearEasing)), label = "açı")
    } else {
        null
    }
    Canvas(Modifier.size(228.dp)) {
        val stroke = Stroke(4.dp.toPx(), cap = StrokeCap.Round)
        val inset = stroke.width / 2
        drawCircle(color, radius = size.minDimension / 2 - inset, style = stroke)
        if (angle != null) {
            drawArc(
                Palette.Mint, angle.value - 90f, 90f, useCenter = false, style = stroke,
                topLeft = Offset(inset, inset), size = Size(size.width - stroke.width, size.height - stroke.width),
            )
        }
    }
}

/** Bağlanmak beklenenden uzun sürüyor mu? */
@Composable
private fun isSlow(): Boolean {
    val slow by produceState(false) {
        delay(6_000)
        value = true
    }
    return slow
}

@Composable
private fun elapsed(since: Long): String {
    val text by produceState(duration(SystemClock.elapsedRealtime() - since), since) {
        while (true) {
            val passed = SystemClock.elapsedRealtime() - since
            value = duration(passed)
            delay(1000 - passed % 1000)
        }
    }
    return text
}

@Composable
private fun Terms() {
    val link = TextLinkStyles(SpanStyle(textDecoration = TextDecoration.Underline))
    Text(
        buildAnnotatedString {
            append("Cloudflare WARP ağını kullanır, Cloudflare'in uygulaması değildir. Bağlanınca ")
            withLink(LinkAnnotation.Url(TERMS, link)) { append("Cloudflare'in koşullarını") }
            append(" kabul etmiş olursun.")
        },
        Modifier.widthIn(max = 340.dp),
        color = Palette.Muted,
        fontSize = 12.sp,
        lineHeight = 17.sp,
        textAlign = TextAlign.Center,
    )
}
