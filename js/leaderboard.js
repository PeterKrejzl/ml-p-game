/**
 * Leaderboard Manager - Handles top 5 players
 * Uses server API for global leaderboard
 */

class LeaderboardManager {
    constructor() {
        this.apiBase = '/api/scores';
        this.maxEntries = 5;
        this.initialized = false;
        this.entries = []; // Cache scores in memory
    }

    /**
     * Initialize leaderboard - fetch from server
     */
    async init() {
        if (this.initialized) return;
        
        try {
            const response = await fetch(this.apiBase);
            if (response.ok) {
                this.entries = await response.json();
                console.log('Leaderboard loaded from server');
            } else {
                console.error('Failed to load leaderboard:', response.status);
                this.entries = [];
            }
        } catch (e) {
            console.error('Could not load leaderboard from server:', e.message);
            this.entries = [];
        }
        
        this.initialized = true;
    }

    /**
     * Fetch latest scores from server
     */
    async fetchEntries() {
        try {
            const response = await fetch(this.apiBase);
            if (response.ok) {
                this.entries = await response.json();
                return this.entries;
            } else {
                console.error('Failed to fetch leaderboard:', response.status);
                return this.entries; // Return cached entries on error
            }
        } catch (e) {
            console.error('Error fetching leaderboard:', e);
            return this.entries; // Return cached entries on error
        }
    }

    /**
     * Get all leaderboard entries (from cache)
     */
    getEntries() {
        return this.entries;
    }

    /**
     * Add a new score to the leaderboard
     * Returns the position (1-5) if made it to leaderboard, or 0 if not
     */
    async addScore(name, score) {
        try {
            const response = await fetch(this.apiBase, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: name.trim() || 'Anonymous',
                    score: score
                })
            });
            
            if (response.ok) {
                const result = await response.json();
                this.entries = result.scores || [];
                return result.position || 0;
            } else {
                console.error('Failed to add score:', response.status);
                return 0;
            }
        } catch (e) {
            console.error('Error adding score:', e);
            return 0;
        }
    }

    /**
     * Check if a score would make it to the leaderboard
     */
    wouldMakeLeaderboard(score) {
        if (this.entries.length < this.maxEntries) {
            return true;
        }
        
        // Check if score is higher than the lowest entry
        const lowestScore = this.entries[this.entries.length - 1].score;
        return score > lowestScore;
    }

    /**
     * Render leaderboard to a list element
     */
    render(listElement, currentScore = null) {
        listElement.innerHTML = '';
        
        if (this.entries.length === 0) {
            const li = document.createElement('li');
            li.textContent = 'No scores yet. Be the first!';
            li.style.textAlign = 'center';
            li.style.color = '#9d9da0';
            listElement.appendChild(li);
            return;
        }
        
        this.entries.forEach((entry, index) => {
            const li = document.createElement('li');
            
            // Check if this is the current player's score
            if (currentScore !== null && entry.score === currentScore) {
                li.classList.add('current-player');
            }
            
            li.innerHTML = `
                <span class="rank">#${index + 1}</span>
                <span class="name">${this.escapeHtml(entry.name)}</span>
                <span class="player-score">${entry.score.toLocaleString()}</span>
            `;
            
            listElement.appendChild(li);
        });
    }

    /**
     * Escape HTML to prevent XSS
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Clear all leaderboard data
     */
    async clear() {
        try {
            const response = await fetch(this.apiBase, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                const result = await response.json();
                this.entries = result.scores || [];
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
     * Export leaderboard to JSON (triggers download)
     */
    exportToJson() {
        const data = {
            gameName: "Finger Shooter",
            exportDate: new Date().toISOString(),
            scores: this.entries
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
        
        console.log('Leaderboard exported to leaderboard.json');
    }

    /**
     * Import leaderboard from JSON file
     */
    async importFromJson(file) {
        return new Promise(async (resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = async (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    if (data.scores && Array.isArray(data.scores)) {
                        // Post each score to the server
                        for (const scoreEntry of data.scores) {
                            try {
                                await fetch(this.apiBase, {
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
                        
                        // Refresh entries from server
                        await this.fetchEntries();
                        
                        console.log('Leaderboard imported successfully');
                        resolve(this.entries);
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

// Global leaderboard instance
const leaderboard = new LeaderboardManager();
