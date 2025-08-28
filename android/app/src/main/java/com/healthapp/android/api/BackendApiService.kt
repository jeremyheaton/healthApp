package com.healthapp.android.api

import com.healthapp.android.models.WorkoutData
import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.POST

interface BackendApiService {

    @POST("/api/workouts")
    suspend fun sendWorkout(@Body request: WorkoutRequest): Response<Unit>

    companion object {
        // Use Heroku URL in production, local IP for development
        const val BASE_URL = "https://your-heroku-app-name.herokuapp.com"
        // For local development, uncomment this line:
        // const val BASE_URL = "http://192.168.4.68:3000"
    }
}

// Request wrapper to match backend API expectations
data class WorkoutRequest(
    val userId: String = "testuser123", // Preconfigured test user ID
    val workout: WorkoutData
)
