package com.thepowertrainer.mobile.feature.admin.presentation

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.automirrored.filled.Article
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.CloudDownload
import androidx.compose.material.icons.filled.Category
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.CurrencyRupee
import androidx.compose.material.icons.filled.HourglassEmpty
import androidx.compose.material.icons.filled.Inventory2
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.People
import androidx.compose.material.icons.filled.PersonOutline
import androidx.compose.material.icons.filled.Receipt
import androidx.compose.material.icons.filled.ShoppingBag
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.filled.ViewCarousel
import androidx.compose.material.icons.filled.Work
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import com.thepowertrainer.mobile.core.designsystem.theme.Amber
import com.thepowertrainer.mobile.core.designsystem.theme.Emerald
import com.thepowertrainer.mobile.core.designsystem.theme.Green
import com.thepowertrainer.mobile.core.designsystem.theme.GreenDark
import com.thepowertrainer.mobile.core.designsystem.theme.Navy
import com.thepowertrainer.mobile.core.designsystem.theme.Rose
import com.thepowertrainer.mobile.core.designsystem.theme.Slate400
import com.thepowertrainer.mobile.core.designsystem.theme.Sky
import com.thepowertrainer.mobile.feature.admin.domain.DashboardStats
import com.thepowertrainer.mobile.core.common.format.Money

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AdminDashboardRoute(
    onBack: () -> Unit,
    onLoggedOut: () -> Unit,
    onUsers: () -> Unit,
    onProducts: () -> Unit,
    onOrders: () -> Unit,
    onCategories: () -> Unit,
    onBanners: () -> Unit,
    onOfferCards: () -> Unit,
    onCareers: () -> Unit,
    onPress: () -> Unit,
    onUpiSettings: () -> Unit,
    onBackup: () -> Unit,
    viewModel: AdminDashboardViewModel = hiltViewModel(),
) {
    val uiState by viewModel.uiState.collectAsState()

    LaunchedEffect(uiState.loggedOut) {
        if (uiState.loggedOut) onLoggedOut()
    }

    Column(modifier = Modifier.fillMaxSize()) {
        TopAppBar(
            title = { Text("Admin Panel", fontWeight = FontWeight.Bold) },
            navigationIcon = {
                IconButton(onClick = onBack) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                }
            },
            actions = {
                IconButton(onClick = viewModel::logout) {
                    Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = "Log out", tint = Rose)
                }
            },
        )

        when {
            uiState.isLoading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = GreenDark)
            }
            uiState.error != null -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text(uiState.error!!, color = MaterialTheme.colorScheme.error)
            }
            else -> {
                val links = listOf(
                    AdminLinkSpec("Users", Icons.Filled.People, Sky, onUsers),
                    AdminLinkSpec("Products", Icons.Filled.Inventory2, GreenDark, onProducts),
                    AdminLinkSpec("Orders", Icons.Filled.Receipt, Emerald, onOrders),
                    AdminLinkSpec("Categories", Icons.Filled.Category, Rose, onCategories),
                    AdminLinkSpec("Banners", Icons.Filled.ViewCarousel, Sky, onBanners),
                    AdminLinkSpec("Offer Cards", Icons.Filled.ShoppingBag, GreenDark, onOfferCards),
                    AdminLinkSpec("Careers", Icons.Filled.Work, Emerald, onCareers),
                    AdminLinkSpec("Press", Icons.AutoMirrored.Filled.Article, Rose, onPress),
                    AdminLinkSpec("UPI Settings", Icons.Filled.AccountBalanceWallet, Sky, onUpiSettings),
                    AdminLinkSpec("Backup & Export", Icons.Filled.CloudDownload, GreenDark, onBackup),
                )

                // CRITICAL (2026-07-24 bugfix): this whole screen used to be a plain,
                // non-scrolling Column — the stats grid (its own LazyVerticalGrid,
                // unbounded height) plus 10 AdminLink cards below it added up to far
                // more content than fits one screen, and nothing here scrolled, so
                // everything past the first couple of links was simply clipped off
                // and unreachable. Febin: "i can see only two buttons." Fixed by
                // making the ENTIRE body (stats + Manage links) one LazyColumn, so
                // it all scrolls together — stat cards render as 2-per-row items,
                // not a nested LazyVerticalGrid (Compose doesn't support an unbounded
                // lazy grid nested inside a lazy column).
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    item {
                        // (2026-07-24) Febin: "add a similar Title above the
                        // overview cards section, similar design like manage
                        // title card."
                        SectionTitleCard(
                            title = "OVERVIEW",
                            tagline = "Your store performance at a glance",
                        )
                    }

                    uiState.stats?.let { stats ->
                        val statCards = statSpecs(stats)
                        items(statCards.chunked(2)) { rowSpecs ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                            ) {
                                rowSpecs.forEach { spec ->
                                    StatCard(spec, modifier = Modifier.weight(1f))
                                }
                                if (rowSpecs.size == 1) {
                                    Box(modifier = Modifier.weight(1f))
                                }
                            }
                        }
                    }

                    item {
                        // (2026-07-24) Febin: "add a small tagline 'Now manage
                        // your assets here.' inside the card itself."
                        SectionTitleCard(
                            title = "MANAGE",
                            tagline = "Now manage your assets here.",
                            modifier = Modifier.padding(top = 4.dp),
                        )
                    }

                    items(links) { spec ->
                        AdminLink(spec.label, spec.icon, spec.color, spec.onClick)
                    }

                    item {
                        // (2026-07-24) Febin: "after the manage cards section
                        // give some more space and add a text 'Designed &
                        // Developed By NexaVelos'." Extra top padding here (on
                        // top of the LazyColumn's own 12dp item spacing) is
                        // what creates the visual breathing room before the
                        // footer credit.
                        Text(
                            "Designed & Developed By NexaVelos",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.fillMaxWidth().padding(top = 20.dp, bottom = 8.dp),
                        )
                    }
                }
            }
        }
    }
}

/**
 * Shared section-header style used above both the Overview stats and the
 * Manage links — a solid theme-green card with an all-caps bold white title
 * and a small lighter-white tagline beneath it, inside the same card.
 */
@Composable
private fun SectionTitleCard(title: String, tagline: String, modifier: Modifier = Modifier) {
    Card(
        shape = RoundedCornerShape(14.dp),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
        colors = CardDefaults.cardColors(containerColor = GreenDark),
        modifier = modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp)) {
            Text(
                title,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                color = Color.White,
                letterSpacing = 1.5.sp,
            )
            Text(
                tagline,
                style = MaterialTheme.typography.bodySmall,
                color = Color.White.copy(alpha = 0.85f),
                modifier = Modifier.padding(top = 2.dp),
            )
        }
    }
}

/**
 * (2026-07-24 restyle) Each stat card used to carry its own random accent hue
 * (Sky/Emerald/Amber/GreenDark/Rose) as BOTH the translucent card background
 * AND the value-number text color — Febin: "the text and bg contrast is not
 * there and bg color there is no consistancy... Dark Parrot Green is our
 * theme color so adapt accordingly." Two real problems, one fix each:
 *   1. Consistency: every card now shares the exact same container color
 *      (a subtle green wash over the theme surface, via `chipColor`/`iconTint`
 *      carrying ALL the per-stat color, not the container).
 *   2. Contrast: the big value number and label no longer use a pastel accent
 *      color (Sky/Amber/Emerald/Rose were tuned for icon tints on dark navy
 *      surfaces elsewhere in the app, not as text on a near-white card — that
 *      mismatch is exactly what read as "no contrast"). They now use
 *      `onSurface`/`onSurfaceVariant`, which M3 guarantees is legible against
 *      `surface` in both light and dark theme. The brand green now lives in a
 *      solid, high-contrast icon badge (GreenDark+white / Green+Navy, both
 *      verified >=4.3:1) — Amber is kept ONLY for "Pending Verification",
 *      which is a genuine attention/warning stat, not decorative variety.
 */
private data class StatSpec(
    val label: String,
    val value: String,
    val icon: ImageVector,
    val chipColor: Color,
    val iconTint: Color,
)
private data class AdminLinkSpec(val label: String, val icon: ImageVector, val color: Color, val onClick: () -> Unit)

private fun statSpecs(stats: DashboardStats) = listOf(
    StatSpec("Users", stats.totalUsers.toString(), Icons.Filled.PersonOutline, GreenDark, Color.White),
    StatSpec("Active Users", stats.activeUsers.toString(), Icons.Filled.VerifiedUser, Green, Navy),
    StatSpec("Pending Verification", stats.pendingVerifications.toString(), Icons.Filled.HourglassEmpty, Amber, Navy),
    StatSpec("Revenue", Money.format(stats.totalRevenue), Icons.Filled.CurrencyRupee, GreenDark, Color.White),
    StatSpec("Categories", stats.totalCategories.toString(), Icons.Filled.Category, Green, Navy),
    StatSpec("Products", stats.totalProducts.toString(), Icons.Filled.Inventory2, GreenDark, Color.White),
    StatSpec("Orders", stats.totalOrders.toString(), Icons.Filled.Receipt, Green, Navy),
)

@Composable
private fun StatCard(spec: StatSpec, modifier: Modifier = Modifier) {
    // Same subtle green wash on every single card — this is what makes the
    // grid read as "one consistent, on-brand" surface instead of a rainbow.
    val containerColor = lerp(MaterialTheme.colorScheme.surface, Green, 0.08f)
    Card(
        shape = RoundedCornerShape(20.dp),
        // (2026-07-24) Febin: "give all cards a light shadow so it feels a
        // little elevated and separated from the bg." Kept deliberately small
        // (2dp) — the earlier flattening pass was reacting to a heavy 3dp
        // shadow paired with a much stronger tinted background reading as a
        // hard border; this background is now a subtle 8% wash, so a light
        // shadow here just lifts the card off the page without that effect.
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
        colors = CardDefaults.cardColors(containerColor = containerColor),
        modifier = modifier,
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Box(
                modifier = Modifier
                    .size(38.dp)
                    .clip(CircleShape)
                    .background(spec.chipColor),
                contentAlignment = Alignment.Center,
            ) {
                Icon(spec.icon, contentDescription = null, tint = spec.iconTint, modifier = Modifier.size(20.dp))
            }
            Text(
                spec.value,
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onSurface,
                modifier = Modifier.padding(top = 10.dp),
            )
            Text(spec.label, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
private fun AdminLink(label: String, icon: ImageVector, color: Color, onClick: () -> Unit) {
    // (2026-07-24) Febin: "the border is too high.. just give a light shadow
    // like you gave to the cards." Root cause: this card's containerColor was
    // translucent (surfaceVariant at 35% alpha), so the drop shadow drawn
    // behind the card showed straight through its see-through edges, reading
    // as a hard dark outline rather than a soft lift. The stat cards never had
    // this problem because their containerColor is fully opaque (a solid
    // lerp-blended color, not an alpha-tinted one). Fix: make this opaque too
    // — same 2dp elevation, but now it renders identically soft.
    val containerColor = lerp(MaterialTheme.colorScheme.surface, MaterialTheme.colorScheme.surfaceVariant, 0.6f)
    Card(
        onClick = onClick,
        shape = RoundedCornerShape(18.dp),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
        colors = CardDefaults.cardColors(containerColor = containerColor),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                modifier = Modifier
                    .size(38.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(color.copy(alpha = 0.18f)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(icon, contentDescription = null, tint = color, modifier = Modifier.size(20.dp))
            }
            Text(
                label,
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier.padding(start = 14.dp).weight(1f),
            )
            Icon(Icons.Filled.ChevronRight, contentDescription = null, tint = Slate400)
        }
    }
}
