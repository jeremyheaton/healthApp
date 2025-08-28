import { Router, Request, Response } from 'express';
import { DataStore } from '../services/dataStore';
import { WorkoutData } from '../types/workout';

const router = Router();
const dataStore = new DataStore();

// POST /api/workouts - Add a new workout
router.post('/workouts', (req: Request, res: Response) => {
  try {
    const { userId, workout } = req.body;
    
    console.log(`🏃‍♂️ Processing workout for user: ${userId}`);
    console.log(`📊 Workout data:`, JSON.stringify(workout, null, 2));
    
    if (!userId || !workout) {
      console.log(`❌ Missing required fields: userId=${userId}, workout=${!!workout}`);
      return res.status(400).json({ 
        error: 'Missing required fields: userId and workout' 
      });
    }

    // Validate workout data
    const requiredFields = ['id', 'timestamp', 'duration', 'calories', 'heartRateMax', 'heartRateAvg', 'workoutType'];
    for (const field of requiredFields) {
      if (!(field in workout)) {
        console.log(`❌ Missing required workout field: ${field}`);
        return res.status(400).json({ 
          error: `Missing required workout field: ${field}` 
        });
      }
    }

    console.log(`✅ Workout validation passed, processing...`);
    const processedWorkout = dataStore.addWorkout(userId, workout);
    
    console.log(`🎯 Workout processed successfully:`, JSON.stringify(processedWorkout, null, 2));
    
    res.status(201).json({
      message: 'Workout added successfully',
      workout: processedWorkout
    });
    
  } catch (error) {
    console.error('❌ Error adding workout:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/workouts/:userId - Get all workouts for a user
router.get('/workouts/:userId', (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    console.log(`📋 Fetching workouts for user: ${userId}`);
    
    const workouts = dataStore.getUserWorkouts(userId);
    console.log(`📊 Found ${workouts.length} workouts for user ${userId}`);
    
    res.json({
      userId,
      workouts,
      count: workouts.length
    });
    
  } catch (error) {
    console.error('❌ Error getting workouts:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/stats/:userId - Get user stats
router.get('/stats/:userId', (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    console.log(`📈 Fetching stats for user: ${userId}`);
    
    const stats = dataStore.getUserStats(userId);
    
    if (!stats) {
      console.log(`❌ User not found: ${userId}`);
      return res.status(404).json({ error: 'User not found' });
    }
    
    console.log(`📊 User stats retrieved:`, JSON.stringify(stats, null, 2));
    res.json(stats);
    
  } catch (error) {
    console.error('❌ Error getting user stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/stats - Get all user stats (for debugging)
router.get('/stats', (req: Request, res: Response) => {
  try {
    console.log(`📊 Fetching all user stats...`);
    
    const allStats = dataStore.getAllUserStats();
    const summary = dataStore.getDataSummary();
    
    console.log(`📈 Data summary:`, JSON.stringify(summary, null, 2));
    console.log(`👥 Total users: ${allStats.length}`);
    
    res.json({
      summary,
      users: allStats
    });
    
  } catch (error) {
    console.error('❌ Error getting all stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/data - Clear all data (for testing)
router.delete('/data', (req: Request, res: Response) => {
  try {
    console.log(`🗑️ Clearing all data...`);
    dataStore.clearAllData();
    console.log(`✅ All data cleared successfully`);
    res.json({ message: 'All data cleared successfully' });
  } catch (error) {
    console.error('❌ Error clearing data:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
