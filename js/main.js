/**
 * Main entry point - Initialize and start the game
 * Supports single player and 2-player multiplayer
 */

// Global instances
let game = null;
let handTracker = null;
let currentScore = 0;
let scoreSaved = false;
let gameMode = 1; // 1 = single player, 2 = multiplayer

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
const configLink = document.getElementById('config-link');
const soundToggleBtn = document.getElementById('sound-toggle');
const musicToggleBtn = document.getElementById('music-toggle');

// Mode selector elements
const mode1pBtn = document.getElementById('mode-1p');
const mode2pBtn = document.getElementById('mode-2p');
const multiplayerNames = document.getElementById('multiplayer-names');
const p1NameInput = document.getElementById('p1-name');
const p2NameInput = document.getElementById('p2-name');

// Stats display elements
const spStats = document.getElementById('sp-stats');
const mpStats = document.getElementById('mp-stats');

// Game over elements
const spFinal = document.getElementById('sp-final');
const mpFinal = document.getElementById('mp-final');

/**
 * Initialize the application
 */
async function init() {
    console.log('Initializing Finger Shooter Game...');
    
    // Initialize sound manager early
    soundManager.init();
    
    // Initialize leaderboard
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
    
    // Initialize hand tracking (start with 1 hand, will reconfigure for multiplayer)
    try {
        loadingStatus.textContent = 'Requesting camera access...';
        await handTracker.initialize(videoElement, 1);
        
        // Connect hand tracker to game
        game.setHandTracker(handTracker);
        
    } catch (error) {
        console.error('Failed to initialize hand tracking:', error);
        loadingStatus.textContent = 'Error: Could not access camera. Please allow camera access and refresh.';
        loadingStatus.style.color = '#ef4444';
    }
}

/**
 * Start the game
 */
function startGame() {
    console.log('Starting game...');
    
    if (!game) {
        console.error('Game not initialized!');
        alert('Game not ready. Please refresh the page.');
        return;
    }
    
    // Ensure sound is initialized
    if (!soundManager.audioContext) {
        soundManager.init();
    }
    
    // Stop background music
    soundManager.stopBgMusic();
    
    // Configure hand tracker for the right number of hands
    handTracker.setMaxHands(gameMode);
    
    // Configure game for the selected mode
    if (gameMode === 2) {
        const p1Name = (p1NameInput.value.trim()) || 'P1';
        const p2Name = (p2NameInput.value.trim()) || 'P2';
        game.setMultiplayer(2, [p1Name, p2Name]);
        
        // Show multiplayer stats, hide single player stats
        if (spStats) spStats.classList.add('hidden');
        if (mpStats) mpStats.classList.remove('hidden');
    } else {
        game.setMultiplayer(1, ['Player 1']);
        
        // Show single player stats
        if (spStats) spStats.classList.remove('hidden');
        if (mpStats) mpStats.classList.add('hidden');
    }
    
    // Start background rotation
    backgroundManager.start();
    
    // Reset state
    scoreSaved = false;
    
    // Hide screens
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    
    // Start the game
    game.start();
}

/**
 * Handle game over
 * @param {number} totalScore - combined score
 * @param {Array} players - array of player objects
 */
async function handleGameOver(totalScore, players) {
    currentScore = totalScore;
    scoreSaved = false;
    
    // Stop background rotation
    backgroundManager.stop();
    
    // Restart background music
    if (soundManager.bgMusicEnabled) {
        soundManager.startBgMusic();
    }
    
    if (gameMode === 2 && players) {
        // ---- MULTIPLAYER GAME OVER ----
        if (spFinal) spFinal.classList.add('hidden');
        if (mpFinal) mpFinal.classList.remove('hidden');
        
        // Show individual scores
        const mpP1Name = document.getElementById('mp-p1-name');
        const mpP1Score = document.getElementById('mp-p1-score');
        const mpP2Name = document.getElementById('mp-p2-name');
        const mpP2Score = document.getElementById('mp-p2-score');
        const mpTeamScore = document.getElementById('mp-team-score');
        const mpScoreSaved = document.getElementById('mp-score-saved');
        
        if (mpP1Name) mpP1Name.textContent = players[0].name;
        if (mpP1Score) mpP1Score.textContent = players[0].score.toLocaleString();
        if (mpP2Name) mpP2Name.textContent = players[1].name;
        if (mpP2Score) mpP2Score.textContent = players[1].score.toLocaleString();
        if (mpTeamScore) mpTeamScore.textContent = totalScore.toLocaleString();
        if (mpScoreSaved) mpScoreSaved.classList.add('hidden');
        
        // Auto-save team score
        const teamName = `${players[0].name} & ${players[1].name}`;
        await leaderboard.addScore(teamName, totalScore);
        scoreSaved = true;
        if (mpScoreSaved) mpScoreSaved.classList.remove('hidden');
        
    } else {
        // ---- SINGLE PLAYER GAME OVER ----
        if (spFinal) spFinal.classList.remove('hidden');
        if (mpFinal) mpFinal.classList.add('hidden');
        
        finalScoreElement.textContent = totalScore.toLocaleString();
        
        nameInputSection.style.display = 'flex';
        saveScoreButton.disabled = false;
        playerNameInput.value = '';
        playerNameInput.focus();
    }
    
    // Refresh and render leaderboard
    await leaderboard.fetchEntries();
    leaderboard.render(leaderboardList, totalScore);
    
    // Show game over screen
    gameOverScreen.classList.remove('hidden');
}

/**
 * Save score to leaderboard (single player only)
 */
async function saveScore() {
    if (scoreSaved) return;
    
    const name = playerNameInput.value.trim() || 'Anonymous';
    await leaderboard.addScore(name, currentScore);
    
    scoreSaved = true;
    saveScoreButton.disabled = true;
    
    leaderboard.render(leaderboardList, currentScore);
    nameInputSection.style.display = 'none';
}

/**
 * Restart the game
 */
function restartGame() {
    gameOverScreen.classList.add('hidden');
    scoreSaved = false;
    
    // Stop background music
    soundManager.stopBgMusic();
    
    game.start();
}

// ==================== MODE SELECTOR ====================

if (mode1pBtn) {
    mode1pBtn.addEventListener('click', () => {
        soundManager.init();
        soundManager.playBlip();
        gameMode = 1;
        mode1pBtn.classList.add('active');
        mode2pBtn.classList.remove('active');
        if (multiplayerNames) multiplayerNames.classList.add('hidden');
    });
}

if (mode2pBtn) {
    mode2pBtn.addEventListener('click', () => {
        soundManager.init();
        soundManager.playBlip();
        gameMode = 2;
        mode2pBtn.classList.add('active');
        mode1pBtn.classList.remove('active');
        if (multiplayerNames) multiplayerNames.classList.remove('hidden');
    });
}

// ==================== START BUTTON ====================

startButton.addEventListener('click', () => {
    if (startButton.disabled) return;
    
    try {
        soundManager.init();
        try { soundManager.playStart(); } catch (e) {}
        if (!soundManager.bgMusicPlaying && soundManager.bgMusicEnabled) {
            try { soundManager.startBgMusic(); } catch (e) {}
        }
    } catch (e) {}
    
    setTimeout(() => {
        try {
            startGame();
        } catch (e) {
            console.error('Error starting game:', e);
            alert('Error starting game. Please refresh the page.');
        }
    }, 200);
});

startButton.addEventListener('mouseenter', () => {
    if (!startButton.disabled) soundManager.playBlip();
});

restartButton.addEventListener('click', () => {
    soundManager.playStart();
    setTimeout(() => restartGame(), 200);
});

restartButton.addEventListener('mouseenter', () => {
    soundManager.playBlip();
});

// ==================== AUDIO CONTROLS ====================

if (configLink) {
    configLink.addEventListener('mouseenter', () => soundManager.playBlip());
    configLink.addEventListener('click', () => soundManager.playCoin());
}

if (soundToggleBtn) {
    soundToggleBtn.addEventListener('click', () => {
        soundManager.init();
        const enabled = soundManager.toggle();
        soundToggleBtn.textContent = enabled ? 'SFX: ON' : 'SFX: OFF';
        soundToggleBtn.classList.toggle('off', !enabled);
        if (enabled) soundManager.playBlip();
    });
}

if (musicToggleBtn) {
    musicToggleBtn.addEventListener('click', () => {
        soundManager.init();
        const enabled = soundManager.toggleBgMusic();
        musicToggleBtn.textContent = enabled ? 'MUSIC: ON' : 'MUSIC: OFF';
        musicToggleBtn.classList.toggle('off', !enabled);
        if (enabled) soundManager.playBlip();
    });
}

// ==================== OTHER CONTROLS ====================

const exportButton = document.getElementById('export-leaderboard-button');
if (exportButton) {
    exportButton.addEventListener('click', () => leaderboard.exportToJson());
}

saveScoreButton.addEventListener('click', saveScore);

playerNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveScore();
});

// Keyboard controls
document.addEventListener('keydown', (e) => {
    if (e.key === 'p' || e.key === 'P') {
        if (game && game.isRunning) game.togglePause();
    }
    
    if (e.key === 'm' || e.key === 'M') {
        const enabled = soundManager.toggle();
        if (soundToggleBtn) {
            soundToggleBtn.textContent = enabled ? 'SFX: ON' : 'SFX: OFF';
            soundToggleBtn.classList.toggle('off', !enabled);
        }
    }
    
    if (e.key === 'b' || e.key === 'B') {
        const enabled = soundManager.toggleBgMusic();
        if (musicToggleBtn) {
            musicToggleBtn.textContent = enabled ? 'MUSIC: ON' : 'MUSIC: OFF';
            musicToggleBtn.classList.toggle('off', !enabled);
        }
    }
    
    if (e.key === 'Escape') {
        if (game && game.isRunning) {
            game.stop();
            const totalScore = game.getScore();
            handleGameOver(totalScore, game.players);
        }
    }
    
    if (e.key === ' ') {
        if (game && game.isRunning && game.canShoot) {
            game.shoot();
        }
    }
});

// Mouse controls (single player testing)
gameCanvas.addEventListener('mousemove', (e) => {
    if (game && game.isRunning && handTracker && !handTracker.isHandDetected()) {
        game.crosshairTargetX = e.clientX;
        game.crosshairTargetY = e.clientY;
    }
});

gameCanvas.addEventListener('click', (e) => {
    if (game && game.isRunning && game.canShoot && handTracker && !handTracker.isHandDetected()) {
        game.crosshairTargetX = e.clientX;
        game.crosshairTargetY = e.clientY;
        game.shoot();
    }
});

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', init);
