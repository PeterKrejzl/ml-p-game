/**
 * Express server for Finger Shooter Game
 * Serves static files and provides REST API for global leaderboard
 */

const express = require('express');
const path = require('path');
const fs = require('fs').promises;

const app = express();
const PORT = 3000;
const LEADERBOARD_FILE = path.join(__dirname, 'assets', 'data', 'leaderboard.json');
const MAX_ENTRIES = 5;

// Middleware
app.use(express.json());
app.use(express.static(__dirname));

/**
 * Ensure leaderboard.json exists with proper structure
 */
async function ensureLeaderboardFile() {
    try {
        await fs.access(LEADERBOARD_FILE);
    } catch (error) {
        // File doesn't exist, create it
        const initialData = {
            gameName: "Finger Shooter",
            exportDate: new Date().toISOString(),
            scores: []
        };
        await fs.mkdir(path.dirname(LEADERBOARD_FILE), { recursive: true });
        await fs.writeFile(LEADERBOARD_FILE, JSON.stringify(initialData, null, 2));
        console.log('Created leaderboard.json');
    }
}

/**
 * Read leaderboard from file
 */
async function readLeaderboard() {
    try {
        const data = await fs.readFile(LEADERBOARD_FILE, 'utf8');
        const json = JSON.parse(data);
        return json.scores || [];
    } catch (error) {
        console.error('Error reading leaderboard:', error);
        return [];
    }
}

/**
 * Write leaderboard to file
 */
async function writeLeaderboard(scores) {
    try {
        const data = {
            gameName: "Finger Shooter",
            exportDate: new Date().toISOString(),
            scores: scores
        };
        await fs.writeFile(LEADERBOARD_FILE, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error('Error writing leaderboard:', error);
        return false;
    }
}

/**
 * Sort and limit scores to top N
 */
function sortAndLimit(scores, maxEntries) {
    // Remove duplicates (same name and score)
    const unique = scores.filter((entry, index, self) =>
        index === self.findIndex(e => 
            e.name === entry.name && e.score === entry.score && e.date === entry.date
        )
    );
    
    // Sort by score (highest first)
    unique.sort((a, b) => b.score - a.score);
    
    // Keep only top entries
    return unique.slice(0, maxEntries);
}

// API Routes

/**
 * GET /api/scores
 * Returns top 5 scores
 */
app.get('/api/scores', async (req, res) => {
    try {
        const scores = await readLeaderboard();
        const topScores = sortAndLimit(scores, MAX_ENTRIES);
        res.json(topScores);
    } catch (error) {
        console.error('Error getting scores:', error);
        res.status(500).json({ error: 'Failed to get scores' });
    }
});

/**
 * POST /api/scores
 * Adds a new score
 * Body: { name: string, score: number }
 */
app.post('/api/scores', async (req, res) => {
    try {
        const { name, score } = req.body;
        
        // Validation
        if (typeof name !== 'string' || typeof score !== 'number' || score < 0) {
            return res.status(400).json({ error: 'Invalid name or score' });
        }
        
        // Read current scores
        const scores = await readLeaderboard();
        
        // Add new entry
        const newEntry = {
            name: name.trim() || 'Anonymous',
            score: Math.floor(score),
            date: new Date().toISOString()
        };
        
        scores.push(newEntry);
        
        // Sort and limit
        const topScores = sortAndLimit(scores, MAX_ENTRIES);
        
        // Write back to file
        const success = await writeLeaderboard(topScores);
        
        if (!success) {
            return res.status(500).json({ error: 'Failed to save score' });
        }
        
        // Find position of new entry
        const position = topScores.findIndex(e => 
            e.name === newEntry.name && 
            e.score === newEntry.score && 
            e.date === newEntry.date
        );
        
        res.json({
            success: true,
            position: position >= 0 ? position + 1 : 0,
            scores: topScores
        });
    } catch (error) {
        console.error('Error adding score:', error);
        res.status(500).json({ error: 'Failed to add score' });
    }
});

/**
 * DELETE /api/scores
 * Clears all scores
 */
app.delete('/api/scores', async (req, res) => {
    try {
        const success = await writeLeaderboard([]);
        
        if (!success) {
            return res.status(500).json({ error: 'Failed to clear scores' });
        }
        
        res.json({ success: true, scores: [] });
    } catch (error) {
        console.error('Error clearing scores:', error);
        res.status(500).json({ error: 'Failed to clear scores' });
    }
});

/**
 * DELETE /api/scores/:index
 * Deletes a score at specific index
 */
app.delete('/api/scores/:index', async (req, res) => {
    try {
        const index = parseInt(req.params.index);
        
        if (isNaN(index) || index < 0) {
            return res.status(400).json({ error: 'Invalid index' });
        }
        
        const scores = await readLeaderboard();
        const sortedScores = sortAndLimit(scores, MAX_ENTRIES);
        
        if (index >= sortedScores.length) {
            return res.status(404).json({ error: 'Index out of range' });
        }
        
        // Remove score at index
        sortedScores.splice(index, 1);
        
        // Write back
        const success = await writeLeaderboard(sortedScores);
        
        if (!success) {
            return res.status(500).json({ error: 'Failed to delete score' });
        }
        
        res.json({ success: true, scores: sortedScores });
    } catch (error) {
        console.error('Error deleting score:', error);
        res.status(500).json({ error: 'Failed to delete score' });
    }
});

// Start server
async function startServer() {
    // Ensure leaderboard file exists
    await ensureLeaderboardFile();
    
    app.listen(PORT, () => {
        console.log(`Finger Shooter server running on http://localhost:${PORT}`);
        console.log(`Game: http://localhost:${PORT}/index.html`);
        console.log(`Config: http://localhost:${PORT}/config.html`);
    });
}

startServer().catch(console.error);
