/**
 * Background Manager - Handles rotating backgrounds every 20 seconds
 */

class BackgroundManager {
    constructor() {
        this.backgrounds = [
            'assets/backgrounds/bg-space-1.svg',
            'assets/backgrounds/bg-nebula-2.svg',
            'assets/backgrounds/bg-cyber-3.svg',
            'assets/backgrounds/bg-aurora-4.svg',
            'assets/backgrounds/bg-galaxy-5.svg'
        ];
        
        this.currentIndex = 0;
        this.rotationInterval = 20000; // 20 seconds
        this.transitionDuration = 1000; // 1 second fade
        this.timer = null;
        this.isRunning = false;
        
        // DOM elements
        this.currentLayer = document.getElementById('background-current');
        this.nextLayer = document.getElementById('background-next');
    }

    /**
     * Initialize and start background rotation
     */
    init() {
        // Preload all backgrounds
        this.preloadBackgrounds();
        
        // Set initial background (random)
        this.currentIndex = Math.floor(Math.random() * this.backgrounds.length);
        this.setBackground(this.currentLayer, this.backgrounds[this.currentIndex]);
    }

    /**
     * Preload all background images
     */
    preloadBackgrounds() {
        this.backgrounds.forEach(bg => {
            const img = new Image();
            img.src = bg;
        });
    }

    /**
     * Set background on a layer
     */
    setBackground(layer, url) {
        if (layer) {
            layer.style.backgroundImage = `url('${url}')`;
        }
    }

    /**
     * Start the rotation timer
     */
    start() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.timer = setInterval(() => this.rotate(), this.rotationInterval);
        console.log('Background rotation started');
    }

    /**
     * Stop the rotation timer
     */
    stop() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
        this.isRunning = false;
        console.log('Background rotation stopped');
    }

    /**
     * Rotate to the next background with fade transition
     */
    rotate() {
        // Get next background index
        const nextIndex = (this.currentIndex + 1) % this.backgrounds.length;
        
        // Set the next background on the hidden layer
        this.setBackground(this.nextLayer, this.backgrounds[nextIndex]);
        
        // Fade in the next layer
        this.nextLayer.style.opacity = '1';
        
        // After transition completes, swap layers
        setTimeout(() => {
            // Update current layer with new background
            this.setBackground(this.currentLayer, this.backgrounds[nextIndex]);
            
            // Reset next layer
            this.nextLayer.style.opacity = '0';
            
            // Update index
            this.currentIndex = nextIndex;
            
            console.log(`Background changed to: ${this.backgrounds[this.currentIndex]}`);
        }, this.transitionDuration);
    }

    /**
     * Manually set a specific background
     */
    setBackgroundByIndex(index) {
        if (index >= 0 && index < this.backgrounds.length) {
            this.currentIndex = index;
            this.setBackground(this.currentLayer, this.backgrounds[index]);
        }
    }

    /**
     * Add a new background to the rotation
     */
    addBackground(url) {
        this.backgrounds.push(url);
        // Preload the new background
        const img = new Image();
        img.src = url;
    }

    /**
     * Get current background info
     */
    getCurrentBackground() {
        return {
            index: this.currentIndex,
            url: this.backgrounds[this.currentIndex],
            total: this.backgrounds.length
        };
    }
}

// Global background manager instance
const backgroundManager = new BackgroundManager();
