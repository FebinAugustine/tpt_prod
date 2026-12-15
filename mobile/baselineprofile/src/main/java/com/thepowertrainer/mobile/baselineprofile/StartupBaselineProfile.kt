package com.thepowertrainer.mobile.baselineprofile

import androidx.benchmark.macro.junit4.BaselineProfileRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.uiautomator.By
import androidx.test.uiautomator.Until
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import java.util.regex.Pattern

private val FIRST_SCREEN: Pattern = Pattern.compile("Skip|Log in")

/**
 * Generates the startup baseline profile for :app.
 *
 * Run (emulator/device API 33+ connected, no login needed):
 *   gradlew :app:generateReleaseBaselineProfile
 * Output: app/src/release/generated/baselineProfiles/ — commit it.
 *
 * Covers cold start -> system splash -> session gate -> first screen
 * (onboarding on a fresh install, Login after it). Logged-in screens are
 * deliberately not scripted: that would need the review account's
 * credentials on the device/CI.
 */
@RunWith(AndroidJUnit4::class)
class StartupBaselineProfile {

    @get:Rule
    val rule = BaselineProfileRule()

    @Test
    fun startup() = rule.collect(
        packageName = "com.thepowertrainer.app",
        includeInStartupProfile = true,
    ) {
        pressHome()
        startActivityAndWait()
        // Wait for the first Compose screen after the session gate:
        // onboarding ("Skip") on a fresh install, otherwise Login.
        device.wait(Until.hasObject(By.text(FIRST_SCREEN).pkg(packageName)), 10_000)
    }
}
