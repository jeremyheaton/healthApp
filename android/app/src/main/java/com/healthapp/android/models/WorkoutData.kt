package com.healthapp.android.models

// Data class for workout information
data class WorkoutData(
    val id: String,
    val timestamp: Long,
    val duration: Long,
    val calories: Int,
    val heartRateMax: Int,
    val heartRateAvg: Int,
    val workoutType: String,
    val source: String
)
