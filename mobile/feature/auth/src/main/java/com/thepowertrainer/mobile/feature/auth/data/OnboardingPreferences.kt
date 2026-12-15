package com.thepowertrainer.mobile.feature.auth.data

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import javax.inject.Inject
import javax.inject.Singleton

private val Context.onboardingDataStore by preferencesDataStore(name = "tpt_onboarding")

/** Remembers that the first-run onboarding was seen, so it shows once per install. */
@Singleton
class OnboardingPreferences @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val completedKey = booleanPreferencesKey("completed_v1")

    suspend fun isCompleted(): Boolean =
        context.onboardingDataStore.data.map { it[completedKey] ?: false }.first()

    suspend fun markCompleted() {
        context.onboardingDataStore.edit { it[completedKey] = true }
    }
}
