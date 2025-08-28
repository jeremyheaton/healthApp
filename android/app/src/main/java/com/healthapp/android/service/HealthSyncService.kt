package com.healthapp.android.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.healthapp.android.R
import com.healthapp.android.api.ApiClient
import com.healthapp.android.models.WorkoutData
import kotlinx.coroutines.*
import java.time.Instant
import java.time.temporal.ChronoUnit

class HealthSyncService : Service() {
    
    companion object {
        private const val TAG = "HealthSyncService"
        private const val NOTIFICATION_ID = 1001
        private const val CHANNEL_ID = "health_sync_channel"
        private const val SYNC_INTERVAL_MS = 60 * 1000L // 1 minute (for development/testing)
    }
    
    private val serviceScope = CoroutineScope(Dispatchers.IO + SupervisorJob())
    private var syncJob: Job? = null
    
    override fun onCreate() {
        super.onCreate()
        Log.d(TAG, "HealthSyncService created")
        createNotificationChannel()
    }
    
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        Log.d(TAG, "HealthSyncService started")
        
        // Start foreground service
        startForeground(NOTIFICATION_ID, createNotification("Health sync active"))
        
        // Start periodic sync
        startPeriodicSync()
        
        return START_STICKY
    }
    
    override fun onDestroy() {
        super.onDestroy()
        Log.d(TAG, "HealthSyncService destroyed")
        
        syncJob?.cancel()
        serviceScope.cancel()
    }
    
    override fun onBind(intent: Intent?): IBinder? = null
    
    private fun startPeriodicSync() {
        syncJob = serviceScope.launch {
            while (isActive) {
                try {
                    Log.d(TAG, "Performing periodic health sync")
                    performHealthSync()
                    
                    // Wait for next sync interval
                    delay(SYNC_INTERVAL_MS)
                } catch (e: Exception) {
                    Log.e(TAG, "Error during periodic sync", e)
                    // Wait a bit before retrying
                    delay(10 * 1000L) // 10 seconds (for development/testing)
                }
            }
        }
    }
    
    private suspend fun performHealthSync() {
        Log.d(TAG, "🔄 Starting comprehensive health data sync...")
        
        try {
            // 1. Read recent health data from Health Connect
            Log.d(TAG, "📱 Step 1: Initializing Health Connect client")
            val healthConnectClient = HealthConnectClient.getOrCreate(this)
            
            // Check permissions first
            Log.d(TAG, "🔐 Step 1a: Checking Health Connect permissions")
            val grantedPermissions = healthConnectClient.permissionController.getGrantedPermissions()
            val requiredPermissions = setOf(
                "android.permission.health.READ_EXERCISE",
                "android.permission.health.READ_HEART_RATE",
                "android.permission.health.READ_ACTIVE_CALORIES_BURNED"
            )
            
            if (!grantedPermissions.containsAll(requiredPermissions)) {
                val missingPermissions = requiredPermissions - grantedPermissions
                Log.w(TAG, "❌ Missing required permissions: $missingPermissions")
                updateNotification("Sync failed - missing permissions")
                return
            }
            
            Log.d(TAG, "✅ All required permissions granted")
            
            // Read exercise sessions from last 24 hours
            Log.d(TAG, "🏃 Step 1b: Reading exercise sessions from last 24 hours")
            val endTime = Instant.now()
            val startTime = endTime.minus(24, ChronoUnit.HOURS)
            val timeFilter = TimeRangeFilter.between(startTime, endTime)
            
            val exerciseRequest = ReadRecordsRequest(
                recordType = ExerciseSessionRecord::class,
                timeRangeFilter = timeFilter
            )
            
            val exerciseResult = healthConnectClient.readRecords(exerciseRequest)
            Log.d(TAG, "📊 Found ${exerciseResult.records.size} exercise sessions")
            
            if (exerciseResult.records.isEmpty()) {
                Log.d(TAG, "ℹ️ No exercise sessions found in the last 24 hours")
                updateNotification("Last sync: ${getCurrentTime()} (no new workouts)")
                return
            }
            
            // 2. Process and format the data
            Log.d(TAG, "⚙️ Step 2: Processing exercise sessions")
            var totalWorkouts = 0
            var totalDuration = 0L
            var totalCalories = 0
            var workoutsWithHeartRate = 0
            
            for (exercise in exerciseResult.records) {
                try {
                    Log.d(TAG, "🏋️ Processing workout: ${exercise.exerciseType} (${exercise.startTime} to ${exercise.endTime})")
                    
                    // Calculate workout duration
                    val duration = exercise.endTime.epochSecond - exercise.startTime.epochSecond
                    totalDuration += duration
                    
                    // Try to read heart rate data for this workout
                    var maxHeartRate = 0
                    var avgHeartRate = 0
                    
                    try {
                        Log.d(TAG, "💓 Reading heart rate data for workout ${exercise.metadata.id}")
                        val heartRateRequest = ReadRecordsRequest(
                            recordType = HeartRateRecord::class,
                            timeRangeFilter = TimeRangeFilter.between(
                                exercise.startTime,
                                exercise.endTime
                            )
                        )
                        
                        val heartRateResult = healthConnectClient.readRecords(heartRateRequest)
                        if (heartRateResult.records.isNotEmpty()) {
                            val heartRates = mutableListOf<Int>()
                            for (record in heartRateResult.records) {
                                try {
                                    val heartRateRecord = record as HeartRateRecord
                                    if (heartRateRecord.samples.isNotEmpty()) {
                                        for (sample in heartRateRecord.samples) {
                                            val bpm = sample.beatsPerMinute.toInt()
                                            heartRates.add(bpm)
                                        }
                                    }
                                } catch (e: Exception) {
                                    Log.w(TAG, "⚠️ Could not process heart rate record: ${e.message}")
                                }
                            }
                            
                            if (heartRates.isNotEmpty()) {
                                maxHeartRate = heartRates.maxOrNull() ?: 0
                                avgHeartRate = heartRates.average().toInt()
                                workoutsWithHeartRate++
                                Log.d(TAG, "💓 Heart rate data: max=$maxHeartRate, avg=$avgHeartRate BPM")
                            }
                        }
                    } catch (e: Exception) {
                        Log.w(TAG, "⚠️ Could not read heart rate data: ${e.message}")
                    }
                    
                    // Estimate calories
                    val durationHours = duration / 3600.0
                    val intensityFactor = if (maxHeartRate > 150) 1.5 else 1.0
                    val estimatedCalories = (durationHours * 300 * intensityFactor).toInt()
                    totalCalories += estimatedCalories
                    
                    // Create workout data
                    val workoutData = WorkoutData(
                        id = exercise.metadata.id,
                        timestamp = exercise.startTime.toEpochMilli(),
                        duration = duration,
                        calories = estimatedCalories,
                        heartRateMax = maxHeartRate,
                        heartRateAvg = avgHeartRate,
                        workoutType = exercise.exerciseType.toString(),
                        source = "health_connect"
                    )
                    
                    Log.d(TAG, "📝 Created workout data: $workoutData")
                    
                    // 3. Send to backend API
                    Log.d(TAG, "🌐 Step 3: Sending workout data to backend")
                    try {
                        val workoutRequest = com.healthapp.android.api.WorkoutRequest(workout = workoutData)
                        Log.d(TAG, "📤 Sending workout request: userId=${workoutRequest.userId}, workout=${workoutRequest.workout}")
                        
                        val response = ApiClient.backendService.sendWorkout(workoutRequest)
                        
                        if (response.isSuccessful) {
                            Log.d(TAG, "✅ Workout sent successfully to backend")
                            totalWorkouts++
                        } else {
                            Log.e(TAG, "❌ Failed to send workout to backend: ${response.code()} ${response.message()}")
                        }
                    } catch (e: Exception) {
                        Log.e(TAG, "❌ Error sending workout to backend: ${e.message}")
                    }
                    
                } catch (e: Exception) {
                    Log.e(TAG, "❌ Error processing exercise session ${exercise.metadata.id}: ${e.message}")
                }
            }
            
            // 4. Update notification with sync status
            Log.d(TAG, "📊 Step 4: Updating notification with sync results")
            val syncSummary = "Last sync: ${getCurrentTime()} | ${totalWorkouts} workouts | ${totalDuration/60}min | ${totalCalories}cal | ${workoutsWithHeartRate} with HR"
            updateNotification(syncSummary)
            
            Log.d(TAG, "🎉 Health sync completed successfully!")
            Log.d(TAG, "📈 Sync Summary: $totalWorkouts workouts, ${totalDuration/60} minutes, $totalCalories calories, $workoutsWithHeartRate with heart rate data")
            
        } catch (e: Exception) {
            Log.e(TAG, "❌ Fatal error during health sync", e)
            updateNotification("Sync failed: ${e.message?.take(50)}...")
        }
    }
    
    private fun updateNotification(content: String) {
        try {
            val notificationManager = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
            notificationManager.notify(NOTIFICATION_ID, createNotification(content))
            Log.d(TAG, "🔔 Notification updated: $content")
        } catch (e: Exception) {
            Log.e(TAG, "❌ Error updating notification: ${e.message}")
        }
    }
    
    private fun getCurrentTime(): String {
        return java.text.SimpleDateFormat("HH:mm", java.util.Locale.getDefault())
            .format(java.util.Date())
    }
    
    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Health Sync Service",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Background health data synchronization"
                setShowBadge(false)
            }
            
            val notificationManager = getSystemService(NotificationManager::class.java)
            notificationManager.createNotificationChannel(channel)
        }
    }
    
    private fun createNotification(content: String): Notification {
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Health App")
            .setContentText(content)
            .setSmallIcon(R.drawable.ic_launcher_foreground)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setOngoing(true)
            .build()
    }
}
