package com.healthapp.android.service

import android.content.Context
import android.util.Log
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.healthapp.android.api.ApiClient
import com.healthapp.android.models.WorkoutData
import java.time.Instant
import java.time.temporal.ChronoUnit

class HealthSyncWorker(
    context: Context,
    params: WorkerParameters
) : CoroutineWorker(context, params) {
    
    companion object {
        private const val TAG = "HealthSyncWorker"
        private const val SYNC_WINDOW_DAYS = 1L // Sync last 24 hours
    }
    
    override suspend fun doWork(): Result {
        Log.d(TAG, "Starting background health sync")
        
        try {
            val healthConnectClient = HealthConnectClient.getOrCreate(applicationContext)
            
            // Check if we have permissions
            val grantedPermissions = healthConnectClient.permissionController.getGrantedPermissions()
            val requiredPermissions = setOf(
                "android.permission.health.READ_EXERCISE",
                "android.permission.health.READ_HEART_RATE",
                "android.permission.health.READ_ACTIVE_CALORIES_BURNED"
            )
            
            if (!grantedPermissions.containsAll(requiredPermissions)) {
                val missingPermissions = requiredPermissions - grantedPermissions
                Log.w(TAG, "Missing required permissions for background sync: $missingPermissions")
                return Result.failure()
            }
            
            // Read recent exercise sessions
            val endTime = Instant.now()
            val startTime = endTime.minus(SYNC_WINDOW_DAYS, ChronoUnit.DAYS)
            val timeFilter = TimeRangeFilter.between(startTime, endTime)
            
            val exerciseRequest = ReadRecordsRequest(
                recordType = ExerciseSessionRecord::class,
                timeRangeFilter = timeFilter
            )
            
            val exerciseResult = healthConnectClient.readRecords(exerciseRequest)
            Log.d(TAG, "Found ${exerciseResult.records.size} exercise sessions")
            
            // Process each exercise session
            exerciseResult.records.forEach { exercise ->
                processExerciseSession(healthConnectClient, exercise)
            }
            
            Log.d(TAG, "Background sync completed successfully")
            return Result.success()
            
        } catch (e: Exception) {
            Log.e(TAG, "Background sync failed", e)
            return Result.failure()
        }
    }

    private suspend fun processExerciseSession(
        healthConnectClient: HealthConnectClient,
        exercise: ExerciseSessionRecord
    ) {
        try {
            // Read heart rate data for this exercise session
            var maxHeartRate = 0
            var avgHeartRate = 0
            
            try {
                val heartRateRequest = ReadRecordsRequest(
                    recordType = HeartRateRecord::class,
                    timeRangeFilter = TimeRangeFilter.between(
                        exercise.startTime,
                        exercise.endTime
                    )
                )
                
                val heartRateResult = healthConnectClient.readRecords(heartRateRequest)
                if (heartRateResult.records.isNotEmpty()) {
                    // Extract heart rate values from HeartRateRecord samples
                    val heartRates = mutableListOf<Int>()
                    for (record in heartRateResult.records) {
                        try {
                            val heartRateRecord = record as HeartRateRecord
                            
                            // HeartRateRecord has a samples property with HeartRateRecord.Sample objects
                            // Each sample has a beatsPerMinute property
                            if (heartRateRecord.samples.isNotEmpty()) {
                                for (sample in heartRateRecord.samples) {
                                    try {
                                        val bpm = sample.beatsPerMinute.toInt()
                                        heartRates.add(bpm)
                                        Log.d(TAG, "Found heart rate sample: $bpm BPM")
                                    } catch (e: Exception) {
                                        Log.w(TAG, "Could not read BPM from sample: ${e.message}")
                                    }
                                }
                            }
                        } catch (e: Exception) {
                            Log.w(TAG, "Could not cast record to HeartRateRecord: ${e.message}")
                        }
                    }
                    
                    if (heartRates.isNotEmpty()) {
                        maxHeartRate = heartRates.maxOrNull() ?: 0
                        avgHeartRate = heartRates.average().toInt()
                        Log.d(TAG, "Heart rate summary: max=$maxHeartRate, avg=$avgHeartRate")
                    }
                }
            } catch (e: Exception) {
                Log.w(TAG, "Could not read heart rate data: ${e.message}")
            }
            
            // Create workout data with complete information
            val workoutData = WorkoutData(
                id = exercise.metadata.id,
                timestamp = exercise.startTime.toEpochMilli(),
                duration = exercise.endTime.epochSecond - exercise.startTime.epochSecond,
                calories = estimateCalories(exercise, maxHeartRate),
                heartRateMax = maxHeartRate,
                heartRateAvg = avgHeartRate,
                workoutType = exercise.exerciseType.toString(),
                source = "health_connect"
            )
            
            Log.d(TAG, "Processed workout: $workoutData")
            
            // Send to backend
            sendWorkoutToBackend(workoutData)
            
        } catch (e: Exception) {
            Log.e(TAG, "Error processing exercise session ${exercise.metadata.id}", e)
        }
    }
    
    private fun estimateCalories(exercise: ExerciseSessionRecord, maxHeartRate: Int): Int {
        // Simple calorie estimation based on duration and heart rate
        // This is a basic formula - can be improved with more sophisticated algorithms
        val durationHours = (exercise.endTime.epochSecond - exercise.startTime.epochSecond) / 3600.0
        val intensityFactor = if (maxHeartRate > 150) 1.5 else 1.0
        
        return (durationHours * 300 * intensityFactor).toInt()
    }
    
    private suspend fun sendWorkoutToBackend(workout: WorkoutData) {
        try {
            Log.d(TAG, "Sending workout to backend: $workout")
            
            val workoutRequest = com.healthapp.android.api.WorkoutRequest(workout = workout)
            Log.d(TAG, "📤 Sending workout request: userId=${workoutRequest.userId}, workout=${workoutRequest.workout}")
            
            val response = ApiClient.backendService.sendWorkout(workoutRequest)
            
            if (response.isSuccessful) {
                Log.d(TAG, "Workout sent successfully to backend")
            } else {
                Log.e(TAG, "Failed to send workout to backend: ${response.code()} ${response.message()}")
            }
            
        } catch (e: Exception) {
            Log.e(TAG, "Error sending workout to backend", e)
        }
    }
}


