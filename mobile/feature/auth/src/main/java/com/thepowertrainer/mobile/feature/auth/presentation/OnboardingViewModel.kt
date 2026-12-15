package com.thepowertrainer.mobile.feature.auth.presentation

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.thepowertrainer.mobile.feature.auth.data.OnboardingPreferences
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class OnboardingViewModel @Inject constructor(
    private val preferences: OnboardingPreferences,
) : ViewModel() {

    /** Persists completion first, then hands control back to navigation. */
    fun finish(then: () -> Unit) {
        viewModelScope.launch {
            preferences.markCompleted()
            then()
        }
    }
}
