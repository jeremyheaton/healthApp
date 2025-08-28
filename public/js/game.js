class AvatarGame {
    constructor() {
        this.canvas = document.getElementById('avatarCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.userId = 'user123';
        this.userStats = null;
        this.animationId = null;
        
        // Auto-refresh settings
        this.autoRefreshInterval = null;
        this.autoRefreshEnabled = false;
        this.refreshIntervalMs = 10000; // 10 seconds
        
        // Hat system
        this.hatEnabled = false;
        this.currentHatIndex = 0;
        this.hats = ['🎩', '🎧', '👑', '🎪', '🎭', '🎨', '🌟', '💫'];
        
        this.init();
    }
    
    init() {
        this.setupCanvas();
        this.setupHatControls();
        this.loadUserData();
        this.startAnimation();
    }
    
    setupCanvas() {
        // Set canvas size to match display size
        const rect = this.canvas.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
        
        // Handle resize
        window.addEventListener('resize', () => {
            const rect = this.canvas.getBoundingClientRect();
            this.canvas.width = rect.width;
            this.canvas.height = rect.height;
        });
    }
    
    setupHatControls() {
        const toggleHatBtn = document.getElementById('toggleHatBtn');
        const cycleHatBtn = document.getElementById('cycleHatBtn');
        
        // Test API button
        const testApiBtn = document.getElementById('testApiBtn');
        if (testApiBtn) {
            testApiBtn.addEventListener('click', () => {
                this.testApiConnection();
            });
        }
        
        if (toggleHatBtn) {
            toggleHatBtn.addEventListener('click', () => {
                this.hatEnabled = !this.hatEnabled;
                toggleHatBtn.textContent = this.hatEnabled ? '🎩 Remove Hat' : '🎩 Put on Hat';
                toggleHatBtn.classList.toggle('active', this.hatEnabled);
                console.log(`🎩 Hat ${this.hatEnabled ? 'enabled' : 'disabled'}`);
            });
        }
        
        if (cycleHatBtn) {
            cycleHatBtn.addEventListener('click', () => {
                this.currentHatIndex = (this.currentHatIndex + 1) % this.hats.length;
                const hat = this.hats[this.currentHatIndex];
                cycleHatBtn.textContent = `🎨 ${hat}`;
                console.log(`🎩 Changed hat to: ${hat}`);
            });
        }
    }
    
    async loadUserData() {
        try {
            console.log('🔄 Loading user data...');
            const userId = document.getElementById('userId').value;
            console.log('👤 User ID from input:', userId);
            this.userId = userId;
            
            const apiUrl = `/api/stats/${userId}`;
            console.log(`🌐 Fetching stats from: ${apiUrl}`);
            console.log(`🌐 Full URL: ${window.location.origin}${apiUrl}`);
            
            const response = await fetch(apiUrl);
            console.log('📡 Response status:', response.status);
            console.log('📡 Response headers:', response.headers);
            
            if (response.ok) {
                const newStats = await response.json();
                const wasLevelUp = this.userStats && newStats.currentLevel > this.userStats.currentLevel;
                
                this.userStats = newStats;
                console.log('✅ User stats loaded:', this.userStats);
                this.updateStatsDisplay();
                
                // Start auto-refresh if we have valid data
                if (this.userStats && !this.autoRefreshEnabled) {
                    this.startAutoRefresh();
                }
                
                // Show level up celebration
                if (wasLevelUp) {
                    this.showLevelUpCelebration();
                }
            } else {
                console.log(`❌ API Error: ${response.status} ${response.statusText}`);
                try {
                    const errorData = await response.text();
                    console.log('❌ Error response body:', errorData);
                } catch (e) {
                    console.log('❌ Could not read error response body');
                }
                
                this.userStats = null;
                this.updateStatsDisplay();
                this.stopAutoRefresh();
            }
        } catch (error) {
            console.error('❌ Error loading user data:', error);
            this.stopAutoRefresh();
        }
    }
    
    startAutoRefresh() {
        if (this.autoRefreshEnabled) return;
        
        console.log(`🔄 Starting auto-refresh every ${this.refreshIntervalMs / 1000} seconds`);
        this.autoRefreshEnabled = true;
        
        this.autoRefreshInterval = setInterval(() => {
            if (this.userId && this.userId !== 'user123') {
                console.log('🔄 Auto-refreshing user data...');
                this.loadUserData();
            }
        }, this.refreshIntervalMs);
    }
    
    stopAutoRefresh() {
        if (this.autoRefreshInterval) {
            console.log('⏹️ Stopping auto-refresh');
            clearInterval(this.autoRefreshInterval);
            this.autoRefreshInterval = null;
            this.autoRefreshEnabled = false;
        }
    }
    
    setRefreshInterval(intervalMs) {
        this.refreshIntervalMs = intervalMs;
        console.log(`⚙️ Setting refresh interval to ${intervalMs / 1000} seconds`);
        
        // Restart auto-refresh with new interval if it's currently running
        if (this.autoRefreshEnabled) {
            this.stopAutoRefresh();
            this.startAutoRefresh();
        }
    }
    
    showLevelUpCelebration() {
        console.log('🎉 LEVEL UP CELEBRATION!');
        // Add visual effects for level up
        this.createLevelUpParticles();
    }
    
    createLevelUpParticles() {
        // Create burst of particles for level up
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        
        for (let i = 0; i < 20; i++) {
            const angle = (i / 20) * Math.PI * 2;
            const velocity = 5 + Math.random() * 5;
            const particle = {
                x: centerX,
                y: centerY,
                vx: Math.cos(angle) * velocity,
                vy: Math.sin(angle) * velocity,
                life: 60,
                maxLife: 60,
                color: `hsl(${Math.random() * 360}, 70%, 60%)`
            };
            
            // Store particles for animation (you can add a particles array to the class)
            if (!this.levelUpParticles) this.levelUpParticles = [];
            this.levelUpParticles.push(particle);
        }
    }
    
    async testApiConnection() {
        console.log('🧪 Testing API connection...');
        
        try {
            // Test health endpoint
            const healthResponse = await fetch('/health');
            console.log('🏥 Health endpoint:', healthResponse.status, healthResponse.statusText);
            
            // Test API endpoint
            const apiResponse = await fetch('/api/stats/testuser123');
            console.log('📡 API endpoint:', apiResponse.status, apiResponse.statusText);
            
            if (apiResponse.ok) {
                const data = await apiResponse.json();
                console.log('✅ API test successful:', data);
                alert('✅ API connection successful! Check console for details.');
            } else {
                console.log('❌ API test failed');
                alert('❌ API test failed. Check console for details.');
            }
        } catch (error) {
            console.error('❌ API test error:', error);
            alert('❌ API test error. Check console for details.');
        }
    }
    
    updateStatsDisplay() {
        if (!this.userStats) {
            document.getElementById('overallLevel').textContent = '-';
            document.getElementById('xpLevel').textContent = '-';
            document.getElementById('totalXP').textContent = '-';
            document.getElementById('xpToNext').textContent = '-';
            document.getElementById('strengthLevel').textContent = '-';
            document.getElementById('speedLevel').textContent = '-';
            document.getElementById('enduranceLevel').textContent = '-';
            document.getElementById('totalWorkouts').textContent = '-';
            document.getElementById('lastWorkout').textContent = '-';
            return;
        }
        
        document.getElementById('overallLevel').textContent = `Level ${this.userStats.overallLevel}`;
        document.getElementById('xpLevel').textContent = `Level ${this.userStats.currentLevel || 1}`;
        document.getElementById('totalXP').textContent = this.userStats.totalXP || 0;
        document.getElementById('xpToNext').textContent = this.userStats.xpToNextLevel || 0;
        document.getElementById('strengthLevel').textContent = `Level ${this.userStats.strengthLevel}`;
        document.getElementById('speedLevel').textContent = `Level ${this.userStats.speedLevel}`;
        document.getElementById('enduranceLevel').textContent = `Level ${this.userStats.enduranceLevel}`;
        document.getElementById('totalWorkouts').textContent = this.userStats.totalWorkouts;
        
        if (this.userStats.lastWorkout) {
            const lastWorkoutDate = new Date(this.userStats.lastWorkout);
            document.getElementById('lastWorkout').textContent = lastWorkoutDate.toLocaleDateString();
        } else {
            document.getElementById('lastWorkout').textContent = 'Never';
        }
    }
    
    startAnimation() {
        const animate = () => {
            this.draw();
            this.animationId = requestAnimationFrame(animate);
        };
        animate();
    }
    
    draw() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw background
        this.drawBackground();
        
        // Draw avatar
        this.drawAvatar();
        
        // Draw effects
        this.drawEffects();
    }
    
    drawBackground() {
        // Create gradient background
        const gradient = this.ctx.createRadialGradient(
            this.canvas.width / 2, this.canvas.height / 2, 0,
            this.canvas.width / 2, this.canvas.height / 2, this.canvas.width / 2
        );
        
        if (this.userStats) {
            // Dynamic background based on overall level
            const level = this.userStats.overallLevel;
            if (level >= 10) {
                gradient.addColorStop(0, '#ffd700'); // Gold for high levels
                gradient.addColorStop(1, '#ff8c00');
            } else if (level >= 5) {
                gradient.addColorStop(0, '#00ff00'); // Green for medium levels
                gradient.addColorStop(1, '#008000');
            } else {
                gradient.addColorStop(0, '#4169e1'); // Blue for low levels
                gradient.addColorStop(1, '#000080');
            }
        } else {
            gradient.addColorStop(0, '#4169e1');
            gradient.addColorStop(1, '#000080');
        }
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
    
    drawAvatar() {
        if (!this.userStats) {
            this.drawDefaultAvatar();
            return;
        }
        
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        const time = Date.now() * 0.001;
        
        // Avatar size based on XP level (more dramatic growth)
        const baseSize = 80;
        const xpLevel = this.userStats.currentLevel || 1;
        const sizeMultiplier = 1 + (xpLevel - 1) * 0.15;
        const avatarSize = baseSize * sizeMultiplier;
        
        // Rotation speed based on level (faster spinning for higher levels)
        const rotationSpeed = 0.5 + (xpLevel - 1) * 0.1;
        const rotation = time * rotationSpeed;
        
        // Save context for rotation
        this.ctx.save();
        this.ctx.translate(centerX, centerY);
        this.ctx.rotate(rotation);
        
        // Draw avatar body (circle)
        this.ctx.fillStyle = this.getAvatarColor();
        this.ctx.beginPath();
        this.ctx.arc(0, 0, avatarSize, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Add glow effect based on level
        const glowIntensity = Math.min(xpLevel * 2, 30);
        this.ctx.shadowColor = this.getAvatarColor();
        this.ctx.shadowBlur = glowIntensity;
        this.ctx.fill();
        this.ctx.shadowBlur = 0;
        
        // Draw avatar features
        this.drawAvatarFeatures(0, 0, avatarSize, time);
        
        // Draw hat if enabled
        if (this.hatEnabled) {
            this.drawHat(0, 0, avatarSize);
        }
        
        // Restore context
        this.ctx.restore();
        
        // Draw level indicators
        this.drawLevelIndicators(centerX, centerY, avatarSize);
        
        // Draw XP progress bar
        this.drawXPProgressBar(centerX, centerY + avatarSize + 30);
    }
    
    drawHat(x, y, avatarSize) {
        const hat = this.hats[this.currentHatIndex];
        const hatSize = avatarSize * 0.8;
        
        this.ctx.font = `${hatSize}px Arial`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(hat, x, y - avatarSize - hatSize * 0.3);
    }
    
    drawXPProgressBar(centerX, y) {
        if (!this.userStats || !this.userStats.levelProgress) return;
        
        const barWidth = 200;
        const barHeight = 12;
        const x = centerX - barWidth / 2;
        
        // Background
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        this.ctx.fillRect(x, y, barWidth, barHeight);
        
        // Progress fill
        const progressWidth = (this.userStats.levelProgress / 100) * barWidth;
        const gradient = this.ctx.createLinearGradient(x, y, x + barWidth, y);
        gradient.addColorStop(0, '#4ade80');
        gradient.addColorStop(1, '#22c55e');
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(x, y, progressWidth, barHeight);
        
        // Border
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(x, y, barWidth, barHeight);
        
        // Progress text
        this.ctx.fillStyle = 'white';
        this.ctx.font = '12px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(`${Math.round(this.userStats.levelProgress)}%`, centerX, y + barHeight + 15);
    }
    
    drawDefaultAvatar() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        const avatarSize = 60;
        
        // Draw placeholder avatar
        this.ctx.fillStyle = '#666';
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, avatarSize, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw question mark
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '48px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('?', centerX, centerY + 16);
    }
    
    drawAvatarFeatures(centerX, centerY, avatarSize, time) {
        // Eyes
        const eyeSize = avatarSize * 0.15;
        const eyeOffset = avatarSize * 0.3;
        
        this.ctx.fillStyle = '#fff';
        this.ctx.beginPath();
        this.ctx.arc(centerX - eyeOffset, centerY - eyeOffset, eyeSize, 0, Math.PI * 2);
        this.ctx.arc(centerX + eyeOffset, centerY - eyeOffset, eyeSize, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Pupils with animation
        const pupilSize = eyeSize * 0.6;
        const pupilMovement = Math.sin(time * 2) * 5;
        
        this.ctx.fillStyle = '#000';
        this.ctx.beginPath();
        this.ctx.arc(centerX - eyeOffset + pupilMovement, centerY - eyeOffset, pupilSize, 0, Math.PI * 2);
        this.ctx.arc(centerX + eyeOffset + pupilMovement, centerY - eyeOffset, pupilSize, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Mouth
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY + eyeOffset, avatarSize * 0.2, 0, Math.PI);
        this.ctx.stroke();
    }
    
    drawLevelIndicators(centerX, centerY, avatarSize) {
        const indicatorSize = 20;
        const distance = avatarSize + 40;
        
        // Strength indicator (left)
        this.drawStatIndicator(
            centerX - distance, 
            centerY, 
            indicatorSize, 
            this.userStats.strengthLevel, 
            '#ff6b6b'
        );
        
        // Speed indicator (top)
        this.drawStatIndicator(
            centerX, 
            centerY - distance, 
            indicatorSize, 
            this.userStats.speedLevel, 
            '#4ecdc4'
        );
        
        // Endurance indicator (right)
        this.drawStatIndicator(
            centerX + distance, 
            centerY, 
            indicatorSize, 
            this.userStats.enduranceLevel, 
            '#45b7d1'
        );
    }
    
    drawStatIndicator(x, y, size, level, color) {
        // Background circle
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        this.ctx.beginPath();
        this.ctx.arc(x, y, size, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Level number
        this.ctx.fillStyle = color;
        this.ctx.font = `${size * 0.6}px Arial`;
        this.ctx.textAlign = 'center';
        this.ctx.fillText(level.toString(), x, y + size * 0.2);
    }
    
    getAvatarColor() {
        if (!this.userStats) return '#4169e1';
        
        // Color based on dominant stat
        const stats = [
            { name: 'strength', level: this.userStats.strengthLevel, color: '#ff6b6b' },
            { name: 'speed', level: this.userStats.speedLevel, color: '#4ecdc4' },
            { name: 'endurance', level: this.userStats.enduranceLevel, color: '#45b7d1' }
        ];
        
        const dominantStat = stats.reduce((prev, current) => 
            (prev.level > current.level) ? prev : current
        );
        
        return dominantStat.color;
    }
    
    drawEffects() {
        if (!this.userStats) return;
        
        const time = Date.now() * 0.001;
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        
        // Draw floating particles based on XP level
        const xpLevel = this.userStats.currentLevel || 1;
        const particleCount = Math.min(xpLevel * 3, 30);
        
        for (let i = 0; i < particleCount; i++) {
            const angle = (i / particleCount) * Math.PI * 2 + time;
            const radius = 120 + Math.sin(time + i) * 30;
            const x = centerX + Math.cos(angle) * radius;
            const y = centerY + Math.sin(angle) * radius;
            
            this.ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + Math.sin(time + i) * 0.3})`;
            this.ctx.beginPath();
            this.ctx.arc(x, y, 4, 0, Math.PI * 2);
            this.ctx.fill();
        }
        
        // Draw level up particles
        if (this.levelUpParticles && this.levelUpParticles.length > 0) {
            this.drawLevelUpParticles();
        }
    }
    
    drawLevelUpParticles() {
        if (!this.levelUpParticles) return;
        
        for (let i = this.levelUpParticles.length - 1; i >= 0; i--) {
            const particle = this.levelUpParticles[i];
            
            // Update particle
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.life--;
            
            // Draw particle
            const alpha = particle.life / particle.maxLife;
            this.ctx.fillStyle = particle.color.replace(')', `, ${alpha})`);
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, 6 * alpha, 0, Math.PI * 2);
            this.ctx.fill();
            
            // Remove dead particles
            if (particle.life <= 0) {
                this.levelUpParticles.splice(i, 1);
            }
        }
    }
}

// Add event listener for the Load Data button
function setupEventListeners() {
    const loadDataBtn = document.getElementById('loadDataBtn');
    if (loadDataBtn) {
        loadDataBtn.addEventListener('click', () => {
            console.log('🔘 Load User Data button clicked - event listener triggered');
            if (window.avatarGame) {
                console.log('✅ AvatarGame instance found, calling loadUserData');
                window.avatarGame.loadUserData();
            } else {
                console.log('❌ AvatarGame instance not found!');
            }
        });
        console.log('✅ Event listener attached to Load Data button');
    } else {
        console.log('❌ Load Data button not found!');
    }
    
    // Add refresh interval control
    const refreshIntervalInput = document.createElement('input');
    refreshIntervalInput.type = 'number';
    refreshIntervalInput.min = '5';
    refreshIntervalInput.max = '60';
    refreshIntervalInput.value = '10';
    refreshIntervalInput.style.cssText = `
        position: absolute;
        top: 20px;
        right: 250px;
        background: rgba(0, 0, 0, 0.7);
        color: white;
        border: 1px solid rgba(255, 255, 255, 0.3);
        border-radius: 8px;
        padding: 8px;
        width: 60px;
    `;
    
    const refreshLabel = document.createElement('label');
    refreshLabel.textContent = 'Refresh (s):';
    refreshLabel.style.cssText = `
        position: absolute;
        top: 20px;
        right: 320px;
        color: white;
        font-size: 12px;
        background: rgba(0, 0, 0, 0.7);
        padding: 8px;
        border-radius: 8px;
    `;
    
    document.body.appendChild(refreshLabel);
    document.body.appendChild(refreshIntervalInput);
    
    refreshIntervalInput.addEventListener('change', () => {
        if (window.avatarGame) {
            const newInterval = parseInt(refreshIntervalInput.value) * 1000;
            window.avatarGame.setRefreshInterval(newInterval);
        }
    });
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.avatarGame = new AvatarGame();
    setupEventListeners();
});
