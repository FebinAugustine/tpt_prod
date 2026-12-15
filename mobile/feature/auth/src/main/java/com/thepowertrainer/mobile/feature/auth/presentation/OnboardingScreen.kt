package com.thepowertrainer.mobile.feature.auth.presentation

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.LocalOffer
import androidx.compose.material.icons.filled.LocalShipping
import androidx.compose.material.icons.filled.QrCode2
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import com.thepowertrainer.mobile.core.designsystem.component.PttPrimaryButton
import com.thepowertrainer.mobile.core.designsystem.component.PttSecondaryButton
import com.thepowertrainer.mobile.core.designsystem.theme.Amber
import com.thepowertrainer.mobile.core.designsystem.theme.Green
import com.thepowertrainer.mobile.core.designsystem.theme.GreenDark
import com.thepowertrainer.mobile.core.designsystem.theme.GreenPale
import com.thepowertrainer.mobile.core.designsystem.theme.Navy
import com.thepowertrainer.mobile.core.designsystem.theme.Sky
import com.thepowertrainer.mobile.core.designsystem.theme.Slate200
import com.thepowertrainer.mobile.core.designsystem.theme.Slate400
import kotlinx.coroutines.launch

private data class OnboardingPage(
    val icon: ImageVector,
    val accent: Color,
    val title: String,
    val body: String,
)

private val pages = listOf(
    OnboardingPage(
        icon = Icons.Filled.VerifiedUser,
        accent = Green,
        title = "Authentic supplements",
        body = "Genuine whey, pre-workouts and essentials from brands you trust.",
    ),
    OnboardingPage(
        icon = Icons.Filled.QrCode2,
        accent = Sky,
        title = "Pay in seconds with UPI",
        body = "Scan the QR with any UPI app, enter your reference and your order is placed.",
    ),
    OnboardingPage(
        icon = Icons.Filled.LocalShipping,
        accent = Amber,
        title = "Delivered to your door",
        body = "Track every order from checkout to delivery, with easy returns when you need them.",
    ),
    OnboardingPage(
        icon = Icons.Filled.LocalOffer,
        accent = GreenDark,
        title = "Offers and trainer pricing",
        body = "Save favourites to your wishlist, catch the latest offers, and unlock trainer prices once verified.",
    ),
)

@Composable
fun OnboardingRoute(
    onCreateAccount: () -> Unit,
    onLogIn: () -> Unit,
    viewModel: OnboardingViewModel = hiltViewModel(),
) {
    OnboardingScreen(
        onCreateAccount = { viewModel.finish(onCreateAccount) },
        onLogIn = { viewModel.finish(onLogIn) },
    )
}

@Composable
private fun OnboardingScreen(
    onCreateAccount: () -> Unit,
    onLogIn: () -> Unit,
) {
    val pagerState = rememberPagerState(pageCount = { pages.size })
    val scope = rememberCoroutineScope()
    val isLast = pagerState.currentPage == pages.lastIndex

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            // System-bar insets are already applied by the app Scaffold.
            .padding(horizontal = 24.dp, vertical = 8.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().height(48.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text(
                "THE POWER TRAINER",
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold,
                color = GreenDark,
            )
            if (!isLast) {
                TextButton(onClick = onLogIn) {
                    Text("Skip", color = Slate400, fontWeight = FontWeight.SemiBold)
                }
            }
        }

        HorizontalPager(
            state = pagerState,
            modifier = Modifier.weight(1f).fillMaxWidth(),
        ) { index ->
            PageContent(pages[index])
        }

        PageIndicator(
            count = pages.size,
            current = pagerState.currentPage,
            modifier = Modifier.align(Alignment.CenterHorizontally),
        )

        Spacer(Modifier.height(28.dp))

        if (isLast) {
            PttPrimaryButton(text = "Create account", onClick = onCreateAccount)
            Spacer(Modifier.height(12.dp))
            PttSecondaryButton(
                text = "I already have an account",
                onClick = onLogIn,
                modifier = Modifier.fillMaxWidth(),
            )
        } else {
            PttPrimaryButton(
                text = "Next",
                onClick = { scope.launch { pagerState.animateScrollToPage(pagerState.currentPage + 1) } },
            )
        }
    }
}

@Composable
private fun PageContent(page: OnboardingPage) {
    Column(
        modifier = Modifier.fillMaxSize(),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Illustration(page)
        Spacer(Modifier.height(40.dp))
        Text(
            page.title,
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.onBackground,
            textAlign = TextAlign.Center,
        )
        Spacer(Modifier.height(12.dp))
        Text(
            page.body,
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center,
            modifier = Modifier.padding(horizontal = 8.dp),
        )
    }
}

/** Layered rings + gradient badge: brand-consistent with the splash and login marks. */
@Composable
private fun Illustration(page: OnboardingPage) {
    Box(modifier = Modifier.size(260.dp), contentAlignment = Alignment.Center) {
        Box(
            Modifier
                .size(260.dp)
                .clip(CircleShape)
                .background(GreenPale),
        )
        Box(
            Modifier
                .size(196.dp)
                .clip(CircleShape)
                .background(page.accent.copy(alpha = 0.16f)),
        )
        Box(
            modifier = Modifier
                .size(132.dp)
                .clip(RoundedCornerShape(36.dp))
                .background(Brush.linearGradient(listOf(Green, GreenDark))),
            contentAlignment = Alignment.Center,
        ) {
            Icon(page.icon, contentDescription = null, tint = Color.White, modifier = Modifier.size(64.dp))
        }
        Box(
            Modifier
                .offset(x = 96.dp, y = (-84).dp)
                .size(22.dp)
                .clip(CircleShape)
                .background(page.accent),
        )
        Box(
            Modifier
                .offset(x = (-104).dp, y = 72.dp)
                .size(14.dp)
                .clip(CircleShape)
                .background(Navy.copy(alpha = 0.85f)),
        )
    }
}

@Composable
private fun PageIndicator(count: Int, current: Int, modifier: Modifier = Modifier) {
    Row(
        modifier = modifier.semantics { contentDescription = "Page ${current + 1} of $count" },
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        repeat(count) { i ->
            val selected = i == current
            val width by animateDpAsState(if (selected) 24.dp else 8.dp, label = "dotWidth")
            val color by animateColorAsState(if (selected) Green else Slate200, label = "dotColor")
            Box(
                Modifier
                    .height(8.dp)
                    .width(width)
                    .clip(CircleShape)
                    .background(color),
            )
        }
    }
}
