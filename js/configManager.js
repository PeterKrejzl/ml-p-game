/**
 * Configuration Manager
 * Handles loading, saving, and managing game configuration
 */

class ConfigManager {
    constructor() {
        this.storageKey = 'fingerShooterConfig';
        this.leaderboardKey = 'fingerShooterLeaderboard';
        
        // Default configurations
        this.defaults = {
            game: {
                initialAmmo: 50,
                shootCooldownMs: 300,
                comboTimeoutMs: 2000,
                maxCombo: 10
            },
            spawning: {
                initialIntervalMs: 1500,
                minIntervalMs: 500,
                difficultyIncreaseIntervalMs: 10000,
                difficultyDecreaseAmount: 100
            },
            movement: {
                crosshairSmoothing: 0.3
            },
            targets: {
                easy: {
                    color: '#42C9F2',
                    glowColor: 'rgba(66, 201, 242, 0.5)',
                    speed: 1.5,
                    points: 10,
                    radius: 45,
                    spawnWeight: 40
                },
                medium: {
                    color: '#6666FF',
                    glowColor: 'rgba(102, 102, 255, 0.5)',
                    speed: 2.5,
                    points: 25,
                    radius: 35,
                    spawnWeight: 35
                },
                hard: {
                    color: '#7c2df0',
                    glowColor: 'rgba(124, 45, 240, 0.5)',
                    speed: 4,
                    points: 50,
                    radius: 25,
                    spawnWeight: 20
                },
                bonus: {
                    color: '#00a19a',
                    glowColor: 'rgba(0, 161, 154, 0.5)',
                    speed: 5.5,
                    points: 100,
                    radius: 18,
                    spawnWeight: 5
                },
                powerup: {
                    color: '#f6d84e',
                    glowColor: 'rgba(246, 216, 78, 0.6)',
                    speed: 2,
                    points: 0,
                    radius: 45,
                    spawnWeight: 10
                }
            },
            powerups: {
                ammo: {
                    name: 'Extra Ammo',
                    icon: '+5',
                    description: '+5 Bullets',
                    value: 5
                },
                shotgun: {
                    name: 'Shotgun',
                    icon: '◎',
                    description: 'Shotgun mode for 20s',
                    durationMs: 20000,
                    hitRadius: 50
                },
                grenade: {
                    name: 'Grenade',
                    icon: '💥',
                    description: 'Grenade mode for 15s',
                    durationMs: 15000,
                    fireIntervalMs: 1000,
                    explosionRadius: 100
                },
                machinegun: {
                    name: 'Machine Gun',
                    icon: '⚡',
                    description: 'Auto-fire for 15s',
                    durationMs: 15000,
                    fireIntervalMs: 100
                },
                laser: {
                    name: 'Laser Beam',
                    icon: '═',
                    description: 'Laser beam for 10s',
                    durationMs: 10000
                },
                chain: {
                    name: 'Chain Lightning',
                    icon: '⚡⚡',
                    description: 'Chain lightning!',
                    durationMs: 10000,
                    chainRadius: 150,
                    maxChains: 3
                },
                nuke: {
                    name: 'Nuke',
                    icon: '☢',
                    description: 'NUKE!'
                },
                shield: {
                    name: 'Shield',
                    icon: '🛡',
                    description: 'Shield for 15s',
                    durationMs: 15000
                },
                timeslow: {
                    name: 'Time Slow',
                    icon: '⏱',
                    description: 'Time slow for 10s',
                    durationMs: 10000,
                    slowFactor: 0.5
                }
            }
        };
        
        this.config = this.loadConfig();
    }

    /**
     * Load configuration from localStorage
     */
    loadConfig() {
        try {
            const saved = localStorage.getItem(this.storageKey);
            if (saved) {
                const parsed = JSON.parse(saved);
                // Deep merge with defaults to ensure all keys exist
                return this.deepMerge(this.defaults, parsed);
            }
        } catch (e) {
            console.error('Error loading config:', e);
        }
        return JSON.parse(JSON.stringify(this.defaults));
    }

    /**
     * Save configuration to localStorage
     */
    saveConfig(config = this.config) {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(config));
            this.config = config;
            return true;
        } catch (e) {
            console.error('Error saving config:', e);
            return false;
        }
    }

    /**
     * Get current configuration
     */
    getConfig() {
        return this.config;
    }

    /**
     * Update a specific config value
     */
    updateConfig(path, value) {
        const keys = path.split('.');
        let obj = this.config;
        
        for (let i = 0; i < keys.length - 1; i++) {
            if (!obj[keys[i]]) obj[keys[i]] = {};
            obj = obj[keys[i]];
        }
        
        obj[keys[keys.length - 1]] = value;
    }

    /**
     * Reset configuration to defaults
     */
    resetToDefaults() {
        this.config = JSON.parse(JSON.stringify(this.defaults));
        this.saveConfig();
    }

    /**
     * Export configuration to JSON file
     */
    exportConfig() {
        const data = {
            exportDate: new Date().toISOString(),
            version: '1.0',
            config: this.config
        };
        
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = 'finger-shooter-config.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    /**
     * Import configuration from JSON file
     */
    async importConfig(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    if (data.config) {
                        this.config = this.deepMerge(this.defaults, data.config);
                        this.saveConfig();
                        resolve(this.config);
                    } else {
                        reject(new Error('Invalid config format'));
                    }
                } catch (err) {
                    reject(err);
                }
            };
            
            reader.onerror = () => reject(reader.error);
            reader.readAsText(file);
        });
    }

    /**
     * Deep merge two objects
     */
    deepMerge(target, source) {
        const result = { ...target };
        
        for (const key in source) {
            if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
                result[key] = this.deepMerge(target[key] || {}, source[key]);
            } else {
                result[key] = source[key];
            }
        }
        
        return result;
    }

    // ==================== LEADERBOARD METHODS ====================

    /**
     * Get leaderboard entries from server
     */
    async getLeaderboard() {
        try {
            const response = await fetch('/api/scores');
            if (response.ok) {
                return await response.json();
            } else {
                console.error('Failed to get leaderboard:', response.status);
                return [];
            }
        } catch (e) {
            console.error('Error reading leaderboard:', e);
            return [];
        }
    }

    /**
     * Save leaderboard entries (not needed - server manages persistence)
     * Kept for compatibility but does nothing
     */
    saveLeaderboard(entries) {
        // Server manages persistence, this method is no longer needed
        return true;
    }

    /**
     * Add a score to leaderboard
     */
    async addScore(name, score) {
        try {
            const response = await fetch('/api/scores', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: name.trim() || 'Anonymous',
                    score: parseInt(score)
                })
            });
            
            if (response.ok) {
                const result = await response.json();
                return result.scores || [];
            } else {
                console.error('Failed to add score:', response.status);
                return [];
            }
        } catch (e) {
            console.error('Error adding score:', e);
            return [];
        }
    }

    /**
     * Remove a score from leaderboard by index
     */
    async removeScore(index) {
        try {
            const response = await fetch(`/api/scores/${index}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                const result = await response.json();
                return result.scores || [];
            } else {
                console.error('Failed to remove score:', response.status);
                return await this.getLeaderboard();
            }
        } catch (e) {
            console.error('Error removing score:', e);
            return await this.getLeaderboard();
        }
    }

    /**
     * Clear all leaderboard entries
     */
    async clearLeaderboard() {
        try {
            const response = await fetch('/api/scores', {
                method: 'DELETE'
            });
            
            if (response.ok) {
                return true;
            } else {
                console.error('Failed to clear leaderboard:', response.status);
                return false;
            }
        } catch (e) {
            console.error('Error clearing leaderboard:', e);
            return false;
        }
    }

    /**
     * Export leaderboard to JSON file
     */
    async exportLeaderboard() {
        const entries = await this.getLeaderboard();
        const data = {
            gameName: 'Finger Shooter',
            exportDate: new Date().toISOString(),
            scores: entries
        };
        
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = 'leaderboard.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    /**
     * Import leaderboard from JSON file
     */
    async importLeaderboard(file) {
        return new Promise(async (resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = async (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    if (data.scores && Array.isArray(data.scores)) {
                        // Post each score to the server
                        for (const scoreEntry of data.scores) {
                            try {
                                await fetch('/api/scores', {
                                    method: 'POST',
                                    headers: {
                                        'Content-Type': 'application/json'
                                    },
                                    body: JSON.stringify({
                                        name: scoreEntry.name,
                                        score: scoreEntry.score
                                    })
                                });
                            } catch (err) {
                                console.error('Error importing score:', err);
                            }
                        }
                        
                        // Get updated leaderboard
                        const topEntries = await this.getLeaderboard();
                        resolve(topEntries);
                    } else {
                        reject(new Error('Invalid leaderboard format'));
                    }
                } catch (err) {
                    reject(err);
                }
            };
            
            reader.onerror = () => reject(reader.error);
            reader.readAsText(file);
        });
    }
}

// Global instance
const configManager = new ConfigManager();
