import { WorkoutData, ProcessedWorkout, UserStats } from '../types/workout';
import { WorkoutProcessor } from './workoutProcessor';

export class DataStore {
  private workouts: Map<string, ProcessedWorkout> = new Map();
  private userStats: Map<string, UserStats> = new Map();

  // Add a new workout and update user stats
  addWorkout(userId: string, workout: WorkoutData): ProcessedWorkout {
    console.log(`💾 Adding workout to data store for user: ${userId}`);
    console.log(`🆔 Workout ID: ${workout.id}`);
    
    const processedWorkout = WorkoutProcessor.processWorkout(workout);
    const workoutId = `${userId}_${workout.id}`;
    
    console.log(`⚡ Workout processed with scores:`, {
      strength: processedWorkout.strengthScore,
      speed: processedWorkout.speedScore,
      endurance: processedWorkout.enduranceScore,
      total: processedWorkout.totalScore
    });
    
    this.workouts.set(workoutId, processedWorkout);
    this.updateUserStats(userId, processedWorkout);
    
    console.log(`✅ Workout stored successfully with ID: ${workoutId}`);
    return processedWorkout;
  }

  // Get all workouts for a user
  getUserWorkouts(userId: string): ProcessedWorkout[] {
    console.log(`🔍 Retrieving workouts for user: ${userId}`);
    
    const userWorkouts: ProcessedWorkout[] = [];
    
    for (const [key, workout] of this.workouts.entries()) {
      if (key.startsWith(`${userId}_`)) {
        userWorkouts.push(workout);
      }
    }
    
    const sortedWorkouts = userWorkouts.sort((a, b) => b.timestamp - a.timestamp);
    console.log(`📊 Found ${sortedWorkouts.length} workouts for user ${userId}`);
    
    return sortedWorkouts;
  }

  // Get user stats
  getUserStats(userId: string): UserStats | null {
    const stats = this.userStats.get(userId) || null;
    if (stats) {
      console.log(`📈 Retrieved stats for user ${userId}:`, {
        overallLevel: stats.overallLevel,
        strengthLevel: stats.strengthLevel,
        speedLevel: stats.speedLevel,
        enduranceLevel: stats.enduranceLevel,
        totalWorkouts: stats.totalWorkouts,
        currentLevel: stats.currentLevel,
        totalXP: stats.totalXP,
        levelProgress: stats.levelProgress
      });
    } else {
      console.log(`❌ No stats found for user: ${userId}`);
    }
    return stats;
  }

  // Get all user stats (for admin/debug purposes)
  getAllUserStats(): UserStats[] {
    const allStats = Array.from(this.userStats.values());
    console.log(`👥 Retrieved stats for ${allStats.length} users`);
    return allStats;
  }

  // Update user stats when a new workout is added
  private updateUserStats(userId: string, workout: ProcessedWorkout): void {
    const existingStats = this.userStats.get(userId);
    const userWorkouts = this.getUserWorkouts(userId);
    
    // Calculate XP for this workout
    const workoutXP = WorkoutProcessor.calculateWorkoutXP(workout);
    console.log(`🎯 Workout earned ${workoutXP} XP`);
    
    if (existingStats) {
      // Update existing stats
      const previousLevel = existingStats.currentLevel || 1;
      existingStats.totalWorkouts = userWorkouts.length;
      existingStats.totalDuration += workout.duration;
      existingStats.totalCalories += workout.calories;
      existingStats.lastWorkout = workout.timestamp;
      existingStats.totalXP = (existingStats.totalXP || 0) + workoutXP;
      
      // Recalculate averages and max values
      existingStats.averageHeartRate = Math.round(
        userWorkouts.reduce((sum, w) => sum + w.heartRateAvg, 0) / userWorkouts.length
      );
      existingStats.maxHeartRate = Math.max(
        existingStats.maxHeartRate,
        workout.heartRateMax
      );
      
      // Update levels based on accumulated scores
      const totalStrength = userWorkouts.reduce((sum, w) => sum + w.strengthScore, 0);
      const totalSpeed = userWorkouts.reduce((sum, w) => sum + w.speedScore, 0);
      const totalEndurance = userWorkouts.reduce((sum, w) => sum + w.enduranceScore, 0);
      
      existingStats.strengthLevel = Math.floor(totalStrength / 10) + 1; // Level up every 10 points
      existingStats.speedLevel = Math.floor(totalSpeed / 10) + 1;
      existingStats.enduranceLevel = Math.floor(totalEndurance / 10) + 1;
      existingStats.overallLevel = Math.floor((totalStrength + totalSpeed + totalEndurance) / 30) + 1;
      
      // Update achievement tracking
      existingStats.longestWorkout = Math.max(existingStats.longestWorkout || 0, workout.duration);
      existingStats.highestCalorieBurn = Math.max(existingStats.highestCalorieBurn || 0, workout.calories);
      
      // Check for consecutive workouts (within 24 hours)
      const lastWorkoutTime = existingStats.lastWorkout;
      const currentWorkoutTime = workout.timestamp;
      const hoursDiff = (currentWorkoutTime - lastWorkoutTime) / (1000 * 60 * 60);
      
      if (hoursDiff <= 24) {
        existingStats.consecutiveWorkouts = (existingStats.consecutiveWorkouts || 0) + 1;
      } else {
        existingStats.consecutiveWorkouts = 1;
      }
      
      // Update XP-based leveling
      const levelProgress = WorkoutProcessor.calculateLevelProgress(existingStats.totalXP);
      existingStats.currentLevel = levelProgress.level;
      existingStats.xpToNextLevel = levelProgress.xpToNext;
      existingStats.levelProgress = levelProgress.progress;
      
      // Check for level up
      if (existingStats.currentLevel > previousLevel) {
        console.log(`🎉 LEVEL UP! User ${userId} reached level ${existingStats.currentLevel}!`);
        console.log(`📊 Level progress: ${existingStats.levelProgress}% to next level`);
      }
      
    } else {
      // Create new user stats
      const levelProgress = WorkoutProcessor.calculateLevelProgress(workoutXP);
      const newStats: UserStats = {
        userId,
        totalWorkouts: 1,
        totalDuration: workout.duration,
        totalCalories: workout.calories,
        averageHeartRate: workout.heartRateAvg,
        maxHeartRate: workout.heartRateMax,
        strengthLevel: Math.floor(workout.strengthScore / 10) + 1,
        speedLevel: Math.floor(workout.speedScore / 10) + 1,
        enduranceLevel: Math.floor(workout.enduranceScore / 10) + 1,
        overallLevel: Math.floor(workout.totalScore / 30) + 1,
        lastWorkout: workout.timestamp,
        // XP and leveling
        totalXP: workoutXP,
        currentLevel: levelProgress.level,
        xpToNextLevel: levelProgress.xpToNext,
        levelProgress: levelProgress.progress,
        // Achievements
        consecutiveWorkouts: 1,
        longestWorkout: workout.duration,
        highestCalorieBurn: workout.calories
      };
      
      this.userStats.set(userId, newStats);
      console.log(`🆕 New user ${userId} created with ${workoutXP} XP, level ${levelProgress.level}`);
    }
  }

  // Clear all data (useful for testing or when switching to persistent storage)
  clearAllData(): void {
    this.workouts.clear();
    this.userStats.clear();
  }

  // Get data summary for debugging
  getDataSummary(): { workoutCount: number; userCount: number } {
    const summary = {
      workoutCount: this.workouts.size,
      userCount: this.userStats.size
    };
    console.log(`📊 Data summary:`, summary);
    return summary;
  }
}
