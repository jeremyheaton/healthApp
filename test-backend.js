const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testBackend() {
    console.log('🧪 Testing Health App Backend...\n');
    
    try {
        // Test health endpoint
        console.log('1. Testing health endpoint...');
        const healthResponse = await axios.get(`${BASE_URL}/health`);
        console.log('✅ Health check passed:', healthResponse.data);
        
        // Test adding a workout
        console.log('\n2. Testing workout creation...');
        const workoutData = {
            userId: 'testuser123',
            workout: {
                id: 'workout1',
                timestamp: Date.now(),
                duration: 3600, // 1 hour
                calories: 450,
                heartRateMax: 165,
                heartRateAvg: 140,
                workoutType: 'running'
            }
        };
        
        const workoutResponse = await axios.post(`${BASE_URL}/api/workouts`, workoutData);
        console.log('✅ Workout created:', workoutResponse.data);
        
        // Test getting user stats
        console.log('\n3. Testing user stats retrieval...');
        const statsResponse = await axios.get(`${BASE_URL}/api/stats/testuser123`);
        console.log('✅ User stats retrieved:', statsResponse.data);
        
        // Test getting user workouts
        console.log('\n4. Testing workout retrieval...');
        const workoutsResponse = await axios.get(`${BASE_URL}/api/workouts/testuser123`);
        console.log('✅ User workouts retrieved:', workoutsResponse.data);
        
        // Test getting all stats
        console.log('\n5. Testing all stats retrieval...');
        const allStatsResponse = await axios.get(`${BASE_URL}/api/stats`);
        console.log('✅ All stats retrieved:', allStatsResponse.data);
        
        console.log('\n🎉 All tests passed! Backend is working correctly.');
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        if (error.response) {
            console.error('Response data:', error.response.data);
            console.error('Response status:', error.response.status);
        }
    }
}

// Check if axios is available
try {
    require('axios');
    testBackend();
} catch (error) {
    console.log('📦 Installing axios for testing...');
    const { execSync } = require('child_process');
    try {
        execSync('npm install axios', { stdio: 'inherit' });
        console.log('✅ Axios installed successfully');
        testBackend();
    } catch (installError) {
        console.error('❌ Failed to install axios:', installError.message);
        console.log('Please run: npm install axios');
    }
}
