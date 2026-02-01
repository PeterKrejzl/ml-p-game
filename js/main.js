/**
 * Main entry point - Initialize and start the game
 */

// Global instances
let game = null;
let handTracker = null;
let currentScore = 0;
let scoreSaved = false;

// DOM elements
const videoElement = document.getElementById('video');
const gameCanvas = document.getElementById('game-canvas');
const previewCanvas = document.getElementById('camera-preview');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const startButton = document.getElementById('start-button');
const restartButton = document.getElementById('restart-button');
const loadingStatus = document.getElementById('loading-status');
const finalScoreElement = document.getElementById('final-score');
const playerNameInput = document.getElementById('player-name');
const saveScoreButton = document.getElementById('save-score-button');
const leaderboardList = document.getElementById('leaderboard-list');
const nameInputSection = document.getElementById('name-input-section');

/**
 * Initialize the application
 */
async function init() {
    console.log('Initializing Finger Shooter Game...');
    
    // Initialize leaderboard (load from JSON if exists)
    await leaderboard.init();
    
    // Initialize background manager
    backgroundManager.init();
    
    // Set preview canvas size
    previewCanvas.width = 200;
    previewCanvas.height = 150;
    
    // Create game instance
    game = new Game(gameCanvas, previewCanvas);
    
    // Set game over callback
    game.onGameOver = handleGameOver;
    
    // Create hand tracker
    handTracker = new HandTracker();
    
    // Set up hand tracker callbacks
    handTracker.onReady = () => {
        console.log('Hand tracking ready!');
        loadingStatus.textContent = 'Ready! Click Start to play.';
        startButton.disabled = false;
    };
    
    // Initialize hand tracking
    try {
        // #region agent log
        fetch('http://127.0.0.1:7245/ingest/3346a79b-3fc6-4c83-87b7-4667662e2177',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'main.js:59',message:'before handTracker.initialize',data:{hasMediaDevices:!!navigator.mediaDevices,getUserMediaExists:!!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),protocol:window.location.protocol,isSecureContext:window.isSecureContext},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
        // #endregion
        loadingStatus.textContent = 'Requesting camera access...';
        await handTracker.initialize(videoElement);
        
        // Connect hand tracker to game
        game.setHandTracker(handTracker);
        // #region agent log
        fetch('http://127.0.0.1:7245/ingest/3346a79b-3fc6-4c83-87b7-4667662e2177',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'main.js:65',message:'handTracker.initialize succeeded',data:{},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
        // #endregion
        
    } catch (error) {
        // #region agent log
        fetch('http://127.0.0.1:7245/ingest/3346a79b-3fc6-4c83-87b7-4667662e2177',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'main.js:68',message:'handTracker.initialize error caught',data:{errorMessage:error.message,errorName:error.name,errorStack:error.stack,hasMediaDevices:!!navigator.mediaDevices,getUserMediaExists:!!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
        // #endregion
        console.error('Failed to initialize hand tracking:', error);
        
        // Check if error is due to getUserMedia not being available
        if (error.message && error.message.includes('getUserMedia not available')) {
            loadingStatus.textContent = 'Camera not available (requires HTTPS). Using mouse/keyboard controls.';
            loadingStatus.style.color = '#fbbf24'; // Yellow/orange warning color
        } else {
            loadingStatus.textContent = 'Error: Could not access camera. Please allow camera access and refresh.';
            loadingStatus.style.color = '#ef4444';
        }
        
        // Game can still work without hand tracker (mouse/keyboard controls)
        // Don't prevent game from starting
    }
}

/**
 * Start the game
 */
function startGame() {
    console.log('Starting game...');
    
    // Initialize sound (requires user interaction)
    soundManager.init();
    
    // Start background rotation
    backgroundManager.start();
    
    // Reset state
    scoreSaved = false;
    
    // Hide start screen
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    
    // Start the game
    game.start();
}

/**
 * Handle game over (called when out of ammo)
 */
function handleGameOver(score) {
    currentScore = score;
    scoreSaved = false;
    
    // Stop background rotation
    backgroundManager.stop();
    
    // Update final score display
    finalScoreElement.textContent = score.toLocaleString();
    
    // Show name input section
    nameInputSection.style.display = 'flex';
    saveScoreButton.disabled = false;
    playerNameInput.value = '';
    playerNameInput.focus();
    
    // Render current leaderboard
    leaderboard.render(leaderboardList);
    
    // Show game over screen
    gameOverScreen.classList.remove('hidden');
}

/**
 * Save score to leaderboard
 */
function saveScore() {
    if (scoreSaved) return;
    
    const name = playerNameInput.value.trim() || 'Anonymous';
    leaderboard.addScore(name, currentScore);
    
    // Mark as saved
    scoreSaved = true;
    saveScoreButton.disabled = true;
    
    // Re-render leaderboard with current score highlighted
    leaderboard.render(leaderboardList, currentScore);
    
    // Hide input section
    nameInputSection.style.display = 'none';
}

/**
 * Restart the game
 */
function restartGame() {
    gameOverScreen.classList.add('hidden');
    scoreSaved = false;
    game.start();
}

// Event listeners
startButton.addEventListener('click', startGame);
restartButton.addEventListener('click', restartGame);

// Export leaderboard button
const exportButton = document.getElementById('export-leaderboard-button');
if (exportButton) {
    exportButton.addEventListener('click', () => {
        leaderboard.exportToJson();
    });
}
saveScoreButton.addEventListener('click', saveScore);

// Save score on Enter key
playerNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        saveScore();
    }
});

// Keyboard controls
document.addEventListener('keydown', (e) => {
    // Press 'P' to pause
    if (e.key === 'p' || e.key === 'P') {
        if (game && game.isRunning) {
            game.togglePause();
        }
    }
    
    // Press 'M' to toggle sound
    if (e.key === 'm' || e.key === 'M') {
        const enabled = soundManager.toggle();
        console.log('Sound:', enabled ? 'ON' : 'OFF');
    }
    
    // Press 'Escape' to end game
    if (e.key === 'Escape') {
        if (game && game.isRunning) {
            game.stop();
            handleGameOver(game.getScore());
        }
    }
    
    // Press 'Space' to shoot (for testing without camera)
    if (e.key === ' ') {
        if (game && game.isRunning && game.canShoot) {
            game.shoot();
        }
    }
});

// Mouse controls (for testing without camera)
gameCanvas.addEventListener('mousemove', (e) => {
    if (game && game.isRunning && !handTracker.isHandDetected()) {
        game.crosshairTargetX = e.clientX;
        game.crosshairTargetY = e.clientY;
    }
});

gameCanvas.addEventListener('click', (e) => {
    if (game && game.isRunning && game.canShoot && !handTracker.isHandDetected()) {
        game.crosshairTargetX = e.clientX;
        game.crosshairTargetY = e.clientY;
        game.shoot();
    }
});

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', init);
