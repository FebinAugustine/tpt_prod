plugins {
    id("thepowertrainer.android.application")
    id("thepowertrainer.android.hilt")
    alias(libs.plugins.baselineprofile)
}

/*
 * Release signing — NO KEY MATERIAL IN THE REPO. The TPT upload keystore lives
 * outside it; path and passwords come from ~/.gradle/gradle.properties:
 *   TPT_UPLOAD_STORE_FILE=C:/keys/tpt-upload.jks
 *   TPT_UPLOAD_STORE_PASSWORD=...
 *   TPT_UPLOAD_KEY_ALIAS=upload
 *   TPT_UPLOAD_KEY_PASSWORD=...
 * Play App Signing holds the real app-signing key; this is only the upload key
 * (separate from the NexaVelos app's key). Without these, release is unsigned.
 */
val uploadStore = providers.gradleProperty("TPT_UPLOAD_STORE_FILE").orNull

android {
    namespace = "com.thepowertrainer.mobile"

    defaultConfig {
        // PERMANENT once uploaded to Play (decided by Febin 2026-12-15). The Kotlin
        // namespace (com.thepowertrainer.mobile) is internal and independent of this.
        applicationId = "com.thepowertrainer.app"
        versionCode = 1
        versionName = "1.0.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    signingConfigs {
        if (uploadStore != null) {
            create("upload") {
                storeFile = file(uploadStore)
                storePassword = providers.gradleProperty("TPT_UPLOAD_STORE_PASSWORD").orNull
                keyAlias = providers.gradleProperty("TPT_UPLOAD_KEY_ALIAS").orNull
                keyPassword = providers.gradleProperty("TPT_UPLOAD_KEY_PASSWORD").orNull
            }
        }
    }

    buildTypes {
        release {
            // R8 code + resource shrinking for release.
            optimization {
                enable = true
            }
            proguardFiles("proguard-rules.pro")
            if (uploadStore != null) signingConfig = signingConfigs.getByName("upload")
        }
        debug {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }
        // Release-equivalent (R8, prod API, not debuggable) but debug-signed so it
        // can be installed locally to smoke-test R8 output. Never uploaded.
        create("benchmark") {
            initWith(getByName("release"))
            signingConfig = signingConfigs.getByName("debug")
            matchingFallbacks += listOf("release")
            applicationIdSuffix = ".benchmark"
            isDebuggable = false
            isProfileable = true
        }
    }
    dependenciesInfo {
        includeInBundle = true
    }
    buildToolsVersion = "36.0.0"

    // Needed so TptApplication can gate the debug-only Coil DebugLogger on
    // BuildConfig.DEBUG (added 2026-07-23) — the application convention
    // plugin doesn't enable this by default, only AndroidCompose.kt's
    // buildFeatures.compose.
    buildFeatures {
        buildConfig = true
    }
}

// Startup baseline profile: generated on demand (`:app:generateReleaseBaselineProfile`
// with an emulator/device connected), saved to src/release/generated/baselineProfiles
// and committed. Never regenerated automatically during a normal build.
baselineProfile {
    automaticGenerationDuringBuild = false
    saveInSrc = true
    dexLayoutOptimization = true
}

// The baseline-profile plugin's helper build types (nonMinifiedRelease,
// benchmarkRelease) copy release's signing. When no upload key is configured
// (CI, or before Slice 5) they'd be unsigned and uninstallable, so sign those
// two — never `release` itself — with the debug key.
androidComponents {
    // AGP 9's `optimization { enable = true }` on release is copied into the
    // plugin's nonMinifiedRelease build type, so R8 still obfuscated it and the
    // generated profile was mostly useless obfuscated names. Profiles must be
    // collected on unobfuscated code; R8 rewrites them for the real release.
    finalizeDsl { extension ->
        extension.buildTypes.findByName("nonMinifiedRelease")?.optimization?.enable = false
    }
    onVariants { variant ->
        if (uploadStore == null && variant.buildType in setOf("nonMinifiedRelease", "benchmarkRelease")) {
            variant.signingConfig.setConfig(android.signingConfigs.getByName("debug"))
        }
    }
}

dependencies {
    // Core (foundational, generic)
    implementation(project(":core:common"))
    implementation(project(":core:network"))
    implementation(project(":core:designsystem"))

    // Features — :app only wires navigation between them; it doesn't
    // contain feature business logic itself.
    implementation(project(":feature:auth"))
    implementation(project(":feature:home"))
    implementation(project(":feature:catalog"))
    implementation(project(":feature:cart"))
    implementation(project(":feature:checkout"))
    implementation(project(":feature:orders"))
    implementation(project(":feature:wishlist"))
    implementation(project(":feature:profile"))
    implementation(project(":feature:addresses"))
    implementation(project(":feature:content"))
    implementation(project(":feature:admin"))

    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.compose.material3)
    // Storefront / AdminPanelSettings icons on the admin view-switch FAB.
    implementation(libs.androidx.compose.material.icons.extended)
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.core.ktx)
    // System splash (Android 12+ API, backported to 23+): single splash, no
    // second Compose splash flash. See MainActivity.
    implementation(libs.androidx.core.splashscreen)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.navigation.compose)
    implementation(libs.hilt.lifecycle.viewmodel.compose)

    // Coil's SingletonImageLoader.Factory (wired in TptApplication) needs
    // these directly in :app — see TptApplication.kt kdoc for why this was
    // necessary (coil3 does NOT auto-register a network fetcher just because
    // coil-network-okhttp is on the classpath, unlike coil2).
    implementation(libs.coil.compose)
    implementation(libs.coil.network.okhttp)

    // Installs the bundled baseline profile on devices that don't get it from Play.
    implementation(libs.androidx.profileinstaller)
    baselineProfile(project(":baselineprofile"))

    testImplementation(libs.junit)
    androidTestImplementation(platform(libs.androidx.compose.bom))
    androidTestImplementation(libs.androidx.compose.ui.test.junit4)
    androidTestImplementation(libs.androidx.espresso.core)
    androidTestImplementation(libs.androidx.junit)
    debugImplementation(libs.androidx.compose.ui.test.manifest)
    debugImplementation(libs.androidx.compose.ui.tooling)
}
