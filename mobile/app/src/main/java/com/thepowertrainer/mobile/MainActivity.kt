package com.thepowertrainer.mobile

import android.os.Bundle
import android.os.SystemClock
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import com.thepowertrainer.mobile.core.designsystem.theme.TptTheme
import com.thepowertrainer.mobile.navigation.AppNavHost
import dagger.hilt.android.AndroidEntryPoint

/** Upper bound on holding the system splash if the session check stalls. */
private const val MAX_SPLASH_HOLD_MS = 2_000L

@AndroidEntryPoint
class MainActivity : ComponentActivity() {

    @Volatile
    private var startupResolved = false

    override fun onCreate(savedInstanceState: Bundle?) {
        // Must run before super.onCreate. The system splash stays up until the
        // session gate (SplashRoute) has decided Home/Login/Onboarding, so the
        // Compose SplashRoute is never visible as a second splash. Recreation
        // (rotation, process restore) skips the hold.
        val splash = installSplashScreen()
        val start = SystemClock.uptimeMillis()
        if (savedInstanceState != null) startupResolved = true
        splash.setKeepOnScreenCondition {
            !startupResolved && SystemClock.uptimeMillis() - start < MAX_SPLASH_HOLD_MS
        }

        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            // AppNavHost owns the single Scaffold (bottom nav bar + content
            // inset padding) so it can react to the current back stack entry
            // — don't reintroduce an outer Scaffold here, it would double up
            // insets/padding.
            TptTheme {
                AppNavHost(onStartupResolved = { startupResolved = true })
            }
        }
    }
}
