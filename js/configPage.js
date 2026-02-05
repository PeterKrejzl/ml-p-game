/**
 * Config Page Controller
 * Handles UI interactions for the configuration page
 */

document.addEventListener('DOMContentLoaded', async () => {
    // Initialize
    await loadLeaderboard();
    loadGameSettings();
    loadTargetSettings('easy');
    loadPowerupSettings('ammo');
    loadMusicSettings();
    setupEventListeners();
});

// ==================== TOAST NOTIFICATIONS ====================

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type}`;
    
    // Show toast
    setTimeout(() => toast.classList.remove('hidden'), 10);
    
    // Hide after 3 seconds
    setTimeout(() => toast.classList.add('hidden'), 3000);
}

// ==================== LEADERBOARD ====================

async function loadLeaderboard() {
    const entries = await configManager.getLeaderboard();
    const list = document.getElementById('leaderboard-list');
    
    list.innerHTML = '';
    
    if (entries.length === 0) {
        list.innerHTML = '<li class="empty-message">No scores yet</li>';
        return;
    }
    
    entries.forEach((entry, index) => {
        const li = document.createElement('li');
        const date = entry.date ? new Date(entry.date).toLocaleDateString() : 'N/A';
        
        li.innerHTML = `
            <span class="rank">#${index + 1}</span>
            <span class="name">${escapeHtml(entry.name)}</span>
            <span class="score">${entry.score.toLocaleString()}</span>
            <span class="date">${date}</span>
            <button class="delete-btn" data-index="${index}" title="Delete">×</button>
        `;
        
        list.appendChild(li);
    });
    
    // Add delete handlers
    list.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const index = parseInt(e.target.dataset.index);
            if (confirm('Delete this score?')) {
                await configManager.removeScore(index);
                await loadLeaderboard();
                showToast('Score deleted', 'success');
            }
        });
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ==================== GAME SETTINGS ====================

function loadGameSettings() {
    const config = configManager.getConfig();
    
    // Game settings
    document.getElementById('initial-ammo').value = config.game.initialAmmo;
    document.getElementById('shoot-cooldown').value = config.game.shootCooldownMs;
    document.getElementById('max-combo').value = config.game.maxCombo;
    
    // Spawning settings
    document.getElementById('spawn-interval').value = config.spawning.initialIntervalMs;
    document.getElementById('min-spawn-interval').value = config.spawning.minIntervalMs;
    
    // Movement settings
    const smoothing = config.movement.crosshairSmoothing;
    document.getElementById('crosshair-smoothing').value = smoothing;
    document.getElementById('smoothing-value').textContent = smoothing;
}

function saveGameSettings() {
    const config = configManager.getConfig();
    
    config.game.initialAmmo = parseInt(document.getElementById('initial-ammo').value);
    config.game.shootCooldownMs = parseInt(document.getElementById('shoot-cooldown').value);
    config.game.maxCombo = parseInt(document.getElementById('max-combo').value);
    
    config.spawning.initialIntervalMs = parseInt(document.getElementById('spawn-interval').value);
    config.spawning.minIntervalMs = parseInt(document.getElementById('min-spawn-interval').value);
    
    config.movement.crosshairSmoothing = parseFloat(document.getElementById('crosshair-smoothing').value);
    
    return config;
}

// ==================== TARGET SETTINGS ====================

function loadTargetSettings(targetType) {
    const config = configManager.getConfig();
    const target = config.targets[targetType];
    
    const container = document.getElementById('target-settings');
    
    container.innerHTML = `
        <div class="settings-grid">
            <div class="setting-item">
                <label>Color</label>
                <div class="color-preview">
                    <input type="color" id="target-color" value="${target.color}">
                    <div class="color-swatch" style="background: ${target.color}"></div>
                </div>
            </div>
            <div class="setting-item">
                <label>Speed</label>
                <input type="number" id="target-speed" value="${target.speed}" step="0.5" min="0.5" max="10">
            </div>
            <div class="setting-item">
                <label>Points</label>
                <input type="number" id="target-points" value="${target.points}" min="0" max="500">
            </div>
            <div class="setting-item">
                <label>Radius</label>
                <input type="number" id="target-radius" value="${target.radius}" min="10" max="100">
            </div>
            <div class="setting-item">
                <label>Spawn Weight</label>
                <input type="number" id="target-spawn-weight" value="${target.spawnWeight}" min="1" max="100">
                <small style="color: #888;">Higher = more frequent</small>
            </div>
        </div>
    `;
    
    // Update color swatch on change
    document.getElementById('target-color').addEventListener('input', (e) => {
        container.querySelector('.color-swatch').style.background = e.target.value;
    });
}

function saveTargetSettings(targetType) {
    const config = configManager.getConfig();
    
    config.targets[targetType].color = document.getElementById('target-color').value;
    config.targets[targetType].speed = parseFloat(document.getElementById('target-speed').value);
    config.targets[targetType].points = parseInt(document.getElementById('target-points').value);
    config.targets[targetType].radius = parseInt(document.getElementById('target-radius').value);
    config.targets[targetType].spawnWeight = parseInt(document.getElementById('target-spawn-weight').value);
    
    // Update glow color based on main color
    const color = config.targets[targetType].color;
    const rgb = hexToRgb(color);
    config.targets[targetType].glowColor = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.5)`;
    
    return config;
}

function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
    } : { r: 0, g: 0, b: 0 };
}

// ==================== POWERUP SETTINGS ====================

function loadPowerupSettings(powerupType) {
    const config = configManager.getConfig();
    const powerup = config.powerups[powerupType];
    
    const container = document.getElementById('powerup-settings');
    
    let html = `
        <div class="settings-grid">
            <div class="setting-item">
                <label>Name</label>
                <input type="text" id="powerup-name" value="${powerup.name}">
            </div>
            <div class="setting-item">
                <label>Icon</label>
                <input type="text" id="powerup-icon" value="${powerup.icon}" maxlength="3">
            </div>
            <div class="setting-item">
                <label>Description</label>
                <input type="text" id="powerup-description" value="${powerup.description}">
            </div>
    `;
    
    // Type-specific settings
    if (powerupType === 'ammo') {
        html += `
            <div class="setting-item">
                <label>Ammo Value</label>
                <input type="number" id="powerup-value" value="${powerup.value}" min="1" max="50">
            </div>
        `;
    } else if (powerupType === 'shotgun') {
        html += `
            <div class="setting-item">
                <label>Duration (ms)</label>
                <input type="number" id="powerup-duration" value="${powerup.durationMs}" min="1000" max="60000" step="1000">
            </div>
            <div class="setting-item">
                <label>Hit Radius</label>
                <input type="number" id="powerup-hit-radius" value="${powerup.hitRadius}" min="20" max="150">
            </div>
        `;
    } else if (powerupType === 'grenade') {
        html += `
            <div class="setting-item">
                <label>Duration (ms)</label>
                <input type="number" id="powerup-duration" value="${powerup.durationMs}" min="1000" max="60000" step="1000">
            </div>
            <div class="setting-item">
                <label>Fire Interval (ms)</label>
                <input type="number" id="powerup-fire-interval" value="${powerup.fireIntervalMs}" min="200" max="5000" step="100">
            </div>
            <div class="setting-item">
                <label>Explosion Radius</label>
                <input type="number" id="powerup-explosion-radius" value="${powerup.explosionRadius}" min="30" max="200">
            </div>
        `;
    } else if (powerupType === 'machinegun') {
        html += `
            <div class="setting-item">
                <label>Duration (ms)</label>
                <input type="number" id="powerup-duration" value="${powerup.durationMs}" min="1000" max="60000" step="1000">
            </div>
            <div class="setting-item">
                <label>Fire Interval (ms)</label>
                <input type="number" id="powerup-fire-interval" value="${powerup.fireIntervalMs}" min="50" max="500" step="10">
                <small style="color: #888;">Lower = faster fire rate</small>
            </div>
        `;
    } else if (powerupType === 'laser') {
        html += `
            <div class="setting-item">
                <label>Duration (ms)</label>
                <input type="number" id="powerup-duration" value="${powerup.durationMs}" min="1000" max="60000" step="1000">
            </div>
        `;
    } else if (powerupType === 'chain') {
        html += `
            <div class="setting-item">
                <label>Duration (ms)</label>
                <input type="number" id="powerup-duration" value="${powerup.durationMs}" min="1000" max="60000" step="1000">
            </div>
            <div class="setting-item">
                <label>Chain Radius</label>
                <input type="number" id="powerup-chain-radius" value="${powerup.chainRadius}" min="50" max="300">
                <small style="color: #888;">How far lightning can jump</small>
            </div>
            <div class="setting-item">
                <label>Max Chains</label>
                <input type="number" id="powerup-max-chains" value="${powerup.maxChains}" min="1" max="10">
                <small style="color: #888;">Number of targets to chain to</small>
            </div>
        `;
    } else if (powerupType === 'nuke') {
        html += `
            <div class="setting-item" style="grid-column: 1 / -1;">
                <p style="color: #888;">Nuke is an instant effect - destroys all targets on screen immediately.</p>
            </div>
        `;
    } else if (powerupType === 'shield') {
        html += `
            <div class="setting-item">
                <label>Duration (ms)</label>
                <input type="number" id="powerup-duration" value="${powerup.durationMs}" min="1000" max="60000" step="1000">
            </div>
        `;
    } else if (powerupType === 'timeslow') {
        html += `
            <div class="setting-item">
                <label>Duration (ms)</label>
                <input type="number" id="powerup-duration" value="${powerup.durationMs}" min="1000" max="60000" step="1000">
            </div>
            <div class="setting-item">
                <label>Slow Factor</label>
                <input type="range" id="powerup-slow-factor" value="${powerup.slowFactor}" min="0.1" max="0.9" step="0.1">
                <span id="slow-factor-value">${powerup.slowFactor}</span>
                <small style="color: #888;">Lower = slower targets</small>
            </div>
        `;
    }
    
    html += '</div>';
    container.innerHTML = html;
    
    // Add event listener for slow factor slider if present
    const slowFactorSlider = document.getElementById('powerup-slow-factor');
    if (slowFactorSlider) {
        slowFactorSlider.addEventListener('input', (e) => {
            document.getElementById('slow-factor-value').textContent = e.target.value;
        });
    }
}

function savePowerupSettings(powerupType) {
    const config = configManager.getConfig();
    
    config.powerups[powerupType].name = document.getElementById('powerup-name').value;
    config.powerups[powerupType].icon = document.getElementById('powerup-icon').value;
    config.powerups[powerupType].description = document.getElementById('powerup-description').value;
    
    // Type-specific settings
    if (powerupType === 'ammo') {
        config.powerups[powerupType].value = parseInt(document.getElementById('powerup-value').value);
    } else if (powerupType === 'shotgun') {
        config.powerups[powerupType].durationMs = parseInt(document.getElementById('powerup-duration').value);
        config.powerups[powerupType].hitRadius = parseInt(document.getElementById('powerup-hit-radius').value);
    } else if (powerupType === 'grenade') {
        config.powerups[powerupType].durationMs = parseInt(document.getElementById('powerup-duration').value);
        config.powerups[powerupType].fireIntervalMs = parseInt(document.getElementById('powerup-fire-interval').value);
        config.powerups[powerupType].explosionRadius = parseInt(document.getElementById('powerup-explosion-radius').value);
    } else if (powerupType === 'machinegun') {
        config.powerups[powerupType].durationMs = parseInt(document.getElementById('powerup-duration').value);
        config.powerups[powerupType].fireIntervalMs = parseInt(document.getElementById('powerup-fire-interval').value);
    } else if (powerupType === 'laser') {
        config.powerups[powerupType].durationMs = parseInt(document.getElementById('powerup-duration').value);
    } else if (powerupType === 'chain') {
        config.powerups[powerupType].durationMs = parseInt(document.getElementById('powerup-duration').value);
        config.powerups[powerupType].chainRadius = parseInt(document.getElementById('powerup-chain-radius').value);
        config.powerups[powerupType].maxChains = parseInt(document.getElementById('powerup-max-chains').value);
    } else if (powerupType === 'shield') {
        config.powerups[powerupType].durationMs = parseInt(document.getElementById('powerup-duration').value);
    } else if (powerupType === 'timeslow') {
        config.powerups[powerupType].durationMs = parseInt(document.getElementById('powerup-duration').value);
        config.powerups[powerupType].slowFactor = parseFloat(document.getElementById('powerup-slow-factor').value);
    }
    // Note: nuke has no configurable settings (instant effect)
    
    return config;
}

// ==================== EVENT LISTENERS ====================

function setupEventListeners() {
    // Leaderboard buttons
    document.getElementById('export-btn').addEventListener('click', async () => {
        await configManager.exportLeaderboard();
        showToast('Leaderboard exported!', 'success');
    });
    
    document.getElementById('import-file').addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file) {
            try {
                await configManager.importLeaderboard(file);
                await loadLeaderboard();
                showToast('Leaderboard imported!', 'success');
            } catch (err) {
                showToast('Import failed: ' + err.message, 'error');
            }
            e.target.value = '';
        }
    });
    
    document.getElementById('clear-btn').addEventListener('click', async () => {
        if (confirm('Are you sure you want to clear all scores? This cannot be undone.')) {
            await configManager.clearLeaderboard();
            await loadLeaderboard();
            showToast('Leaderboard cleared', 'success');
        }
    });
    
    // Add score manually
    document.getElementById('add-score-btn').addEventListener('click', async () => {
        const name = document.getElementById('manual-name').value.trim();
        const score = parseInt(document.getElementById('manual-score').value);
        
        if (!name) {
            showToast('Please enter a name', 'error');
            return;
        }
        
        if (isNaN(score) || score < 0) {
            showToast('Please enter a valid score', 'error');
            return;
        }
        
        await configManager.addScore(name, score);
        await loadLeaderboard();
        
        // Clear inputs
        document.getElementById('manual-name').value = '';
        document.getElementById('manual-score').value = '';
        
        showToast('Score added!', 'success');
    });
    
    // Crosshair smoothing slider
    document.getElementById('crosshair-smoothing').addEventListener('input', (e) => {
        document.getElementById('smoothing-value').textContent = e.target.value;
    });
    
    // Target tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Update active state
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            
            // Load settings for selected target
            loadTargetSettings(e.target.dataset.target);
        });
    });
    
    // Powerup tabs
    document.querySelectorAll('.powerup-tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Update active state
            document.querySelectorAll('.powerup-tab-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            
            // Load settings for selected powerup
            loadPowerupSettings(e.target.dataset.powerup);
        });
    });
    
    // Save all settings
    document.getElementById('save-config-btn').addEventListener('click', () => {
        // Get current active tabs
        const activeTargetTab = document.querySelector('.tab-btn.active');
        const activePowerupTab = document.querySelector('.powerup-tab-btn.active');
        
        // Save all settings
        let config = saveGameSettings();
        config = saveTargetSettings(activeTargetTab.dataset.target);
        config = savePowerupSettings(activePowerupTab.dataset.powerup);
        
        configManager.saveConfig(config);
        showToast('Settings saved!', 'success');
    });
    
    // Reset to defaults
    document.getElementById('reset-config-btn').addEventListener('click', () => {
        if (confirm('Reset all settings to defaults? This cannot be undone.')) {
            configManager.resetToDefaults();
            loadGameSettings();
            loadTargetSettings('easy');
            loadPowerupSettings('ammo');
            
            // Reset tabs to first
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelector('.tab-btn').classList.add('active');
            document.querySelectorAll('.powerup-tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelector('.powerup-tab-btn').classList.add('active');
            
            showToast('Settings reset to defaults', 'success');
        }
    });
    
    // Export config
    document.getElementById('export-config-btn').addEventListener('click', () => {
        configManager.exportConfig();
        showToast('Configuration exported!', 'success');
    });
    
    // Import config
    document.getElementById('import-config-file').addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file) {
            try {
                await configManager.importConfig(file);
                loadGameSettings();
                loadTargetSettings('easy');
                loadPowerupSettings('ammo');
                showToast('Configuration imported!', 'success');
            } catch (err) {
                showToast('Import failed: ' + err.message, 'error');
            }
            e.target.value = '';
        }
    });
    
    // Music style buttons
    document.querySelectorAll('.music-style-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            // Update UI
            document.querySelectorAll('.music-style-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Save style
            const style = btn.dataset.style;
            soundManager.setMusicStyle(style);
            showToast(`Music style: ${style.charAt(0).toUpperCase() + style.slice(1)}`, 'info');
        });
    });
    
    // Preview music button
    document.getElementById('preview-music-btn').addEventListener('click', () => {
        soundManager.init();
        soundManager.bgMusicEnabled = true;
        soundManager.stopBgMusic();
        setTimeout(() => {
            soundManager.startBgMusic();
            showToast('Playing preview...', 'info');
        }, 600);
    });
    
    // Stop preview button
    document.getElementById('stop-preview-btn').addEventListener('click', () => {
        soundManager.stopBgMusic();
        showToast('Preview stopped', 'info');
    });
}

// ==================== MUSIC SETTINGS ====================

function loadMusicSettings() {
    // Load current music style from localStorage
    const currentStyle = soundManager.musicStyle || 'arcade';
    
    // Update button states
    document.querySelectorAll('.music-style-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.style === currentStyle) {
            btn.classList.add('active');
        }
    });
}
