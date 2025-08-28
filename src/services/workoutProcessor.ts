import { WorkoutData, ProcessedWorkout } from '../types/workout';

export class WorkoutProcessor {
  // XP and leveling constants
  private static readonly XP_PER_LEVEL = 100; // Base XP needed per level
  private static readonly XP_MULTIPLIER = 1.2; // XP increases by 20% each level
  
  // Simple scoring algorithm for MVP - can be refined later
  private static readonly HEART_RATE_WEIGHTS = {
    strength: 0.4,    // Higher max HR = more strength
    speed: 0.3,       // Higher avg HR = more speed
    endurance: 0.3    // Longer duration = more endurance
  };

  private static readonly DURATION_WEIGHTS = {
    strength: 0.2,    // Shorter, intense workouts
    speed: 0.3,       // Medium duration
    endurance: 0.5    // Longer workouts
  };

  private static readonly CALORIE_WEIGHTS = {
    strength: 0.4,    // High calorie burn
    speed: 0.3,       // Medium calorie burn
    endurance: 0.3    // Sustained calorie burn
  };

  static processWorkout(workout: WorkoutData): ProcessedWorkout {
    console.log(`⚙️ Processing workout: ${workout.workoutType} (${workout.duration}s, ${workout.calories} cal)`);
    
    // Normalize heart rate scores (assuming max HR of 220-age, using 180 as baseline)
    const maxHRBaseline = 180;
    const heartRateMaxScore = Math.min(workout.heartRateMax / maxHRBaseline, 1.2);
    const heartRateAvgScore = Math.min(workout.heartRateAvg / maxHRBaseline, 1.0);

    // Normalize duration scores (assuming 1 hour = 3600 seconds as baseline)
    const durationBaseline = 3600;
    const durationScore = Math.min(workout.duration / durationBaseline, 2.0);

    // Normalize calorie scores (assuming 500 calories as baseline)
    const calorieBaseline = 500;
    const calorieScore = Math.min(workout.calories / calorieBaseline, 1.5);
    
    console.log(`📊 Normalized scores:`, {
      heartRateMax: heartRateMaxScore.toFixed(3),
      heartRateAvg: heartRateAvgScore.toFixed(3),
      duration: durationScore.toFixed(3),
      calories: calorieScore.toFixed(3)
    });

    // Calculate individual stat scores
    const strengthScore = this.calculateStrengthScore(
      heartRateMaxScore,
      durationScore,
      calorieScore
    );

    const speedScore = this.calculateSpeedScore(
      heartRateAvgScore,
      durationScore,
      calorieScore
    );

    const enduranceScore = this.calculateEnduranceScore(
      heartRateAvgScore,
      durationScore,
      calorieScore
    );

    const totalScore = strengthScore + speedScore + enduranceScore;

    const processedWorkout = {
      ...workout,
      strengthScore: Math.round(strengthScore * 100) / 100,
      speedScore: Math.round(speedScore * 100) / 100,
      enduranceScore: Math.round(enduranceScore * 100) / 100,
      totalScore: Math.round(totalScore * 100) / 100
    };
    
    console.log(`🎯 Final workout scores:`, {
      strength: processedWorkout.strengthScore,
      speed: processedWorkout.speedScore,
      endurance: processedWorkout.enduranceScore,
      total: processedWorkout.totalScore
    });
    
    return processedWorkout;
  }

  // Calculate XP earned from this workout
  static calculateWorkoutXP(processedWorkout: ProcessedWorkout): number {
    const baseXP = Math.round(processedWorkout.totalScore * 50); // Base XP from total score
    const durationBonus = Math.round(processedWorkout.duration / 60 * 2); // 2 XP per minute
    const heartRateBonus = Math.round(processedWorkout.heartRateMax / 10); // 1 XP per 10 BPM over baseline
    
    const totalXP = baseXP + durationBonus + heartRateBonus;
    console.log(`🎯 XP Calculation: base=${baseXP}, duration=${durationBonus}, heartRate=${heartRateBonus}, total=${totalXP}`);
    
    return Math.max(totalXP, 10); // Minimum 10 XP per workout
  }

  // Calculate level from total XP
  static calculateLevel(totalXP: number): number {
    let level = 1;
    let xpNeeded = this.XP_PER_LEVEL;
    let remainingXP = totalXP;
    
    while (remainingXP >= xpNeeded) {
      remainingXP -= xpNeeded;
      level++;
      xpNeeded = Math.round(xpNeeded * this.XP_MULTIPLIER);
    }
    
    return level;
  }

  // Calculate XP progress to next level
  static calculateLevelProgress(totalXP: number): { level: number; currentXP: number; xpToNext: number; progress: number } {
    let level = 1;
    let xpNeeded = this.XP_PER_LEVEL;
    let remainingXP = totalXP;
    
    while (remainingXP >= xpNeeded) {
      remainingXP -= xpNeeded;
      level++;
      xpNeeded = Math.round(xpNeeded * this.XP_MULTIPLIER);
    }
    
    const progress = (remainingXP / xpNeeded) * 100;
    
    return {
      level,
      currentXP: remainingXP,
      xpToNext: xpNeeded,
      progress: Math.round(progress * 100) / 100
    };
  }

  private static calculateStrengthScore(
    heartRateMax: number,
    duration: number,
    calories: number
  ): number {
    return (
      heartRateMax * this.HEART_RATE_WEIGHTS.strength +
      (1 / duration) * this.DURATION_WEIGHTS.strength + // Inverse relationship
      calories * this.CALORIE_WEIGHTS.strength
    ) / 3;
  }

  private static calculateSpeedScore(
    heartRateAvg: number,
    duration: number,
    calories: number
  ): number {
    return (
      heartRateAvg * this.HEART_RATE_WEIGHTS.speed +
      duration * this.DURATION_WEIGHTS.speed +
      calories * this.CALORIE_WEIGHTS.speed
    ) / 3;
  }

  private static calculateEnduranceScore(
    heartRateAvg: number,
    duration: number,
    calories: number
  ): number {
    return (
      heartRateAvg * this.HEART_RATE_WEIGHTS.endurance +
      duration * this.DURATION_WEIGHTS.endurance +
      calories * this.CALORIE_WEIGHTS.endurance
    ) / 3;
  }
}
