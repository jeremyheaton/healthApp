export interface WorkoutData {
  id: string;
  timestamp: number;
  duration: number; // in seconds
  calories: number;
  heartRateMax: number;
  heartRateAvg: number;
  workoutType: string;
  source: 'garmin' | 'health_connect';
}

export interface ProcessedWorkout {
  id: string;
  timestamp: number;
  duration: number;
  calories: number;
  heartRateMax: number;
  heartRateAvg: number;
  workoutType: string;
  source: string;
  // Calculated stats for the game
  strengthScore: number;
  speedScore: number;
  enduranceScore: number;
  totalScore: number;
}

export interface UserStats {
  userId: string;
  totalWorkouts: number;
  totalDuration: number;
  totalCalories: number;
  averageHeartRate: number;
  maxHeartRate: number;
  strengthLevel: number;
  speedLevel: number;
  enduranceLevel: number;
  overallLevel: number;
  lastWorkout: number;
  // XP and leveling system
  totalXP: number;
  currentLevel: number;
  xpToNextLevel: number;
  levelProgress: number;
  // Achievement tracking
  consecutiveWorkouts: number;
  longestWorkout: number;
  highestCalorieBurn: number;
}
