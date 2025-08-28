package com.healthapp.android

import android.content.Intent
import android.os.Bundle
import android.util.Log
import android.widget.Button
import android.widget.TextView
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.ComponentActivity
import androidx.lifecycle.lifecycleScope
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter

import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Configuration
import com.healthapp.android.service.HealthSyncWorker
import com.healthapp.android.service.HealthSyncService
import com.healthapp.android.api.ApiClient
import com.healthapp.android.models.WorkoutData
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.temporal.ChronoUnit
import java.util.concurrent.TimeUnit

class MainActivity : ComponentActivity() {
    
    private lateinit var healthConnectClient: HealthConnectClient
    private lateinit var statusText: TextView
    private lateinit var syncButton: Button
    private lateinit var startServiceButton: Button
    
    private val requiredPermissions = setOf(
        "android.permission.health.READ_EXERCISE",
        "android.permission.health.READ_HEART_RATE",
        "android.permission.health.READ_STEPS",
        "android.permission.health.READ_ACTIVE_CALORIES_BURNED"
    )
    
    private val requestPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { permissions ->
        val granted = permissions.values.all { it }
        if (granted) {
            Log.d(TAG, "All permissions granted")
            setupBackgroundSync()
            updateStatus("Permissions granted. Background sync enabled.")
        } else {
            Log.w(TAG, "Some permissions denied")
            updateStatus("Some permissions denied. Limited functionality.")
        }
    }
    
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)
        
        statusText = findViewById(R.id.statusText)
        syncButton = findViewById(R.id.syncButton)
        startServiceButton = findViewById(R.id.startServiceButton)
        
        // Initialize WorkManager
        try {
            val config = Configuration.Builder()
                .setMinimumLoggingLevel(android.util.Log.DEBUG)
                .build()
            WorkManager.initialize(this, config)
            Log.d(TAG, "WorkManager initialized successfully")
        } catch (e: Exception) {
            Log.w(TAG, "WorkManager already initialized or failed to initialize", e)
        }
        
        // Initialize Health Connect
        try {
            healthConnectClient = HealthConnectClient.getOrCreate(this)
            updateStatus("Health Connect initialized")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to initialize Health Connect", e)
            updateStatus("Failed to initialize Health Connect: ${e.message}")
            return
        }
        
        // Test API connection
        try {
            ApiClient.testConnection()
            Log.d(TAG, "API client initialized successfully")
        } catch (e: Exception) {
            Log.w(TAG, "API client initialization warning", e)
        }
        
        // Check permissions
        checkPermissions()
        
        // Set up button click listeners
        syncButton.setOnClickListener {
            // Check permissions before manual sync
            lifecycleScope.launch {
                try {
                    val grantedPermissions = healthConnectClient.permissionController.getGrantedPermissions()
                    if (grantedPermissions.containsAll(requiredPermissions)) {
                        performManualSync()
                    } else {
                        val missingPermissions = requiredPermissions - grantedPermissions
                        Log.w(TAG, "Cannot perform manual sync - missing permissions: $missingPermissions")
                        updateStatus("Cannot sync - missing permissions: ${missingPermissions.size} required")
                    }
                } catch (e: Exception) {
                    Log.e(TAG, "Error checking permissions for manual sync", e)
                    updateStatus("Error checking permissions for sync")
                }
            }
        }
        
        startServiceButton.setOnClickListener {
            startBackgroundService()
        }
    }
    
    private fun checkPermissions() {
        lifecycleScope.launch {
            try {
                val grantedPermissions = healthConnectClient.permissionController.getGrantedPermissions()
                Log.d(TAG, "Currently granted permissions: $grantedPermissions")
                
                val missingPermissions = requiredPermissions - grantedPermissions
                Log.d(TAG, "Missing permissions: $missingPermissions")
                
                if (missingPermissions.isEmpty()) {
                    Log.d(TAG, "All permissions already granted")
                    setupBackgroundSync()
                    updateStatus("All permissions granted. Background sync enabled.")
                } else {
                    Log.d(TAG, "Requesting permissions: $missingPermissions")
                    requestPermissionLauncher.launch(missingPermissions.toTypedArray())
                }
            } catch (e: Exception) {
                Log.e(TAG, "Error checking permissions", e)
                updateStatus("Error checking permissions: ${e.message}")
            }
        }
    }
    
    private fun setupBackgroundSync() {
        // Only set up background sync if we have all required permissions
        lifecycleScope.launch {
            try {
                val grantedPermissions = healthConnectClient.permissionController.getGrantedPermissions()
                if (grantedPermissions.containsAll(requiredPermissions)) {
                    // Set up periodic background sync every 1 minute (for development/testing)
                    val syncWorkRequest = PeriodicWorkRequestBuilder<HealthSyncWorker>(
                        1, TimeUnit.MINUTES
                    ).build()
                    
                    WorkManager.getInstance(this@MainActivity).enqueue(syncWorkRequest)
                    Log.d(TAG, "Background sync scheduled every minute")
                    updateStatus("Background sync enabled - syncing every minute")
                } else {
                    Log.w(TAG, "Cannot start background sync - missing permissions: ${requiredPermissions - grantedPermissions}")
                    updateStatus("Background sync disabled - permissions required")
                }
            } catch (e: Exception) {
                Log.e(TAG, "Error setting up background sync", e)
                updateStatus("Error setting up background sync")
            }
        }
    }
    
    private fun startBackgroundService() {
        // Check permissions before starting the service
        lifecycleScope.launch {
            try {
                val grantedPermissions = healthConnectClient.permissionController.getGrantedPermissions()
                if (grantedPermissions.containsAll(requiredPermissions)) {
                    val intent = Intent(this@MainActivity, HealthSyncService::class.java)
                    startForegroundService(intent)
                    updateStatus("Background service started")
                    Log.d(TAG, "Background service started successfully")
                } else {
                    val missingPermissions = requiredPermissions - grantedPermissions
                    Log.w(TAG, "Cannot start background service - missing permissions: $missingPermissions")
                    updateStatus("Cannot start service - missing permissions: ${missingPermissions.size} required")
                }
            } catch (e: Exception) {
                Log.e(TAG, "Error starting background service", e)
                updateStatus("Error starting background service: ${e.message}")
            }
        }
    }
    
        private fun performManualSync() {
        updateStatus("Performing manual sync...")
        
        // Check permissions first
        lifecycleScope.launch {
            try {
                val grantedPermissions = healthConnectClient.permissionController.getGrantedPermissions()
                if (!grantedPermissions.containsAll(requiredPermissions)) {
                    updateStatus("Missing permissions. Please grant Health Connect permissions first.")
                    return@launch
                }
                
                // Read recent exercise sessions (last 7 days)
                val endTime = Instant.now()
                val startTime = endTime.minus(7, ChronoUnit.DAYS)
                val timeRangeFilter = TimeRangeFilter.between(startTime, endTime)
                
                val exerciseRequest = ReadRecordsRequest(
                    recordType = ExerciseSessionRecord::class,
                    timeRangeFilter = timeRangeFilter
                )
                
                val result = healthConnectClient.readRecords(exerciseRequest)
                Log.d(TAG, "Found ${result.records.size} exercise sessions")
                
                // Process each exercise session
                result.records.forEach { exercise ->
                    processExerciseSession(exercise)
                }
                
                updateStatus("Manual sync completed. Found ${result.records.size} workouts.")
                
            } catch (e: Exception) {
                Log.e(TAG, "Error during manual sync", e)
                updateStatus("Sync error: ${e.message}")
            }
        }
    }
    
    private fun processExerciseSession(exercise: ExerciseSessionRecord) {
        // Extract workout data with basic information
        // Note: For manual sync, we'll keep it simple and not read heart rate data
        val workoutData = WorkoutData(
            id = exercise.metadata.id,
            timestamp = exercise.startTime.toEpochMilli(),
            duration = exercise.endTime.epochSecond - exercise.startTime.epochSecond,
            calories = estimateCalories(exercise, 0),
            heartRateMax = 0, // Not reading heart rate in manual sync for now
            heartRateAvg = 0, // Not reading heart rate in manual sync for now
            workoutType = exercise.exerciseType.toString(),
            source = "health_connect"
        )
        
        // Send to backend
        sendWorkoutToBackend(workoutData)
    }
    
    private fun estimateCalories(exercise: ExerciseSessionRecord, maxHeartRate: Int): Int {
        // Simple calorie estimation based on duration
        val durationHours = (exercise.endTime.epochSecond - exercise.startTime.epochSecond) / 3600.0
        val intensityFactor = if (maxHeartRate > 150) 1.5 else 1.0
        
        return (durationHours * 300 * intensityFactor).toInt()
    }
    
    private fun sendWorkoutToBackend(workout: WorkoutData) {
        lifecycleScope.launch {
            try {
                Log.d(TAG, "Sending workout to backend: $workout")
                
                val workoutRequest = com.healthapp.android.api.WorkoutRequest(workout = workout)
                Log.d(TAG, "📤 Sending workout request: userId=${workoutRequest.userId}, workout=${workoutRequest.workout}")
                
                val response = com.healthapp.android.api.ApiClient.backendService.sendWorkout(workoutRequest)
                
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
    
    private fun updateStatus(message: String) {
        runOnUiThread {
            statusText.text = message
            Log.d(TAG, "Status: $message")
        }
    }
    
    companion object {
        private const val TAG = "MainActivity"
    }
}


