/**
 * Leaderboard Manager - Handles top 5 players
 * Loads from JSON file on startup, saves to localStorage and can export to JSON
 */

class LeaderboardManager {
    constructor() {
        this.storageKey = 'fingerShooterLeaderboard';
        this.jsonPath = 'assets/data/leaderboard.json';
        this.maxEntries = 5;
        this.initialized = false;
    }

    /**
     * Initialize leaderboard - try to load from JSON file first
     */
    async init() {
        if (this.initialized) return;
        
        // Try to load from JSON file
        try {
            const response = await fetch(this.jsonPath);
            if (response.ok) {
                const data = await response.json();
                if (data.scores && Array.isArray(data.scores)) {
                    // Merge with localStorage (keep highest scores)
                    const localEntries = this.getEntriesFromStorage();
                    const mergedEntries = this.mergeEntries(data.scores, localEntries);
                    this.saveEntriesToStorage(mergedEntries);
                    console.log('Leaderboard loaded from JSON file');
                }
            } else {
                console.log('No leaderboard JSON file found, using localStorage');
            }
        } catch (e) {
            console.log('Could not load leaderboard JSON, using localStorage:', e.message);
        }
        
        this.initialized = true;
    }

    /**
     * Merge two entry arrays, keeping top scores
     */
    mergeEntries(entries1, entries2) {
        const allEntries = [...entries1, ...entries2];
        
        // Remove duplicates (same name and score)
        const unique = allEntries.filter((entry, index, self) =>
            index === self.findIndex(e => 
                e.name === entry.name && e.score === entry.score
            )
        );
        
        // Sort by score and keep top entries
        unique.sort((a, b) => b.score - a.score);
        return unique.slice(0, this.maxEntries);
    }

    /**
     * Get entries from localStorage
     */
    getEntriesFromStorage() {
        try {
            const data = localStorage.getItem(this.storageKey);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            console.error('Error reading leaderboard from storage:', e);
            return [];
        }
    }

    /**
     * Save entries to localStorage
     */
    saveEntriesToStorage(entries) {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(entries));
        } catch (e) {
            console.error('Error saving leaderboard to storage:', e);
        }
    }

    /**
     * Get all leaderboard entries
     */
    getEntries() {
        return this.getEntriesFromStorage();
    }

    /**
     * Save entries (to localStorage)
     */
    saveEntries(entries) {
        this.saveEntriesToStorage(entries);
    }

    /**
     * Export leaderboard to JSON (triggers download)
     */
    exportToJson() {
        const entries = this.getEntries();
        const data = {
            gameName: "Finger Shooter",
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
        
        console.log('Leaderboard exported to leaderboard.json');
    }

    /**
     * Import leaderboard from JSON file
     */
    async importFromJson(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    if (data.scores && Array.isArray(data.scores)) {
                        const currentEntries = this.getEntries();
                        const mergedEntries = this.mergeEntries(data.scores, currentEntries);
                        this.saveEntries(mergedEntries);
                        console.log('Leaderboard imported successfully');
                        resolve(mergedEntries);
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

    /**
     * Add a new score to the leaderboard
     * Returns the position (1-5) if made it to leaderboard, or 0 if not
     */
    addScore(name, score) {
        const entries = this.getEntries();
        
        // Create new entry
        const newEntry = {
            name: name.trim() || 'Anonymous',
            score: score,
            date: new Date().toISOString()
        };
        
        // Add to entries
        entries.push(newEntry);
        
        // Sort by score (highest first)
        entries.sort((a, b) => b.score - a.score);
        
        // Keep only top 5
        const topEntries = entries.slice(0, this.maxEntries);
        
        // Save
        this.saveEntries(topEntries);
        
        // Find position of new entry
        const position = topEntries.findIndex(e => 
            e.name === newEntry.name && 
            e.score === newEntry.score && 
            e.date === newEntry.date
        );
        
        return position >= 0 ? position + 1 : 0;
    }

    /**
     * Check if a score would make it to the leaderboard
     */
    wouldMakeLeaderboard(score) {
        const entries = this.getEntries();
        
        if (entries.length < this.maxEntries) {
            return true;
        }
        
        // Check if score is higher than the lowest entry
        const lowestScore = entries[entries.length - 1].score;
        return score > lowestScore;
    }

    /**
     * Render leaderboard to a list element
     */
    render(listElement, currentScore = null) {
        const entries = this.getEntries();
        
        listElement.innerHTML = '';
        
        if (entries.length === 0) {
            const li = document.createElement('li');
            li.textContent = 'No scores yet. Be the first!';
            li.style.textAlign = 'center';
            li.style.color = '#9d9da0';
            listElement.appendChild(li);
            return;
        }
        
        entries.forEach((entry, index) => {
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
    clear() {
        localStorage.removeItem(this.storageKey);
    }
}

// Global leaderboard instance
const leaderboard = new LeaderboardManager();
