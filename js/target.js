/**
 * Target class - Represents a shootable circle target
 */

// Default target type configurations - Emplifi Brand Colors
const DEFAULT_TARGET_TYPES = {
    easy: {
        color: '#42C9F2',      // Emplifi Cyan (Ocean 40)
        glowColor: 'rgba(66, 201, 242, 0.5)',
        speed: 1.5,
        points: 10,
        radius: 45,
        spawnWeight: 40
    },
    medium: {
        color: '#6666FF',      // Emplifi Indigo (Indigo 50)
        glowColor: 'rgba(102, 102, 255, 0.5)',
        speed: 2.5,
        points: 25,
        radius: 35,
        spawnWeight: 35
    },
    hard: {
        color: '#7c2df0',      // Emplifi Violet (Violet 60)
        glowColor: 'rgba(124, 45, 240, 0.5)',
        speed: 4,
        points: 50,
        radius: 25,
        spawnWeight: 20
    },
    bonus: {
        color: '#00a19a',      // Emplifi Teal (Teal 60)
        glowColor: 'rgba(0, 161, 154, 0.5)',
        speed: 5.5,
        points: 100,
        radius: 18,
        spawnWeight: 5
    },
    powerup: {
        color: '#f6d84e',      // Yellow (Yellow 30)
        glowColor: 'rgba(246, 216, 78, 0.6)',
        speed: 2,              // Slower so easier to hit
        points: 0,             // No points, gives power-up instead
        radius: 45,            // Larger for visibility
        spawnWeight: 10,       // More frequent spawn (~10% chance)
        isPowerUp: true
    }
};

// Default power-up types
const DEFAULT_POWERUP_TYPES = {
    ammo: {
        name: 'Extra Ammo',
        icon: '+5',
        description: '+5 Bullets'
    },
    shotgun: {
        name: 'Shotgun',
        icon: '◎',
        description: 'Shotgun mode for 20s'
    },
    grenade: {
        name: 'Grenade',
        icon: '💥',
        description: 'Grenade mode for 15s'
    },
    machinegun: {
        name: 'Machine Gun',
        icon: '⚡',
        description: 'Auto-fire for 15s'
    },
    laser: {
        name: 'Laser Beam',
        icon: '═',
        description: 'Laser beam for 10s'
    },
    chain: {
        name: 'Chain Lightning',
        icon: '⚡⚡',
        description: 'Chain lightning!'
    },
    nuke: {
        name: 'Nuke',
        icon: '☢',
        description: 'NUKE!'
    },
    shield: {
        name: 'Shield',
        icon: '🛡',
        description: 'Shield for 15s'
    },
    timeslow: {
        name: 'Time Slow',
        icon: '⏱',
        description: 'Time slow for 10s'
    }
};

// Load config from localStorage and merge with defaults
function loadTargetConfig() {
    try {
        const saved = localStorage.getItem('fingerShooterConfig');
        if (saved) {
            const config = JSON.parse(saved);
            
            // Merge target configs
            const targets = { ...DEFAULT_TARGET_TYPES };
            if (config.targets) {
                for (const type in config.targets) {
                    if (targets[type]) {
                        targets[type] = { ...targets[type], ...config.targets[type] };
                    }
                }
            }
            
            // Merge powerup configs
            const powerups = { ...DEFAULT_POWERUP_TYPES };
            if (config.powerups) {
                for (const type in config.powerups) {
                    if (powerups[type]) {
                        powerups[type] = { ...powerups[type], ...config.powerups[type] };
                    }
                }
            }
            
            return { targets, powerups };
        }
    } catch (e) {
        console.error('Error loading target config:', e);
    }
    return { targets: DEFAULT_TARGET_TYPES, powerups: DEFAULT_POWERUP_TYPES };
}

// Initialize configs
const loadedConfig = loadTargetConfig();
const TARGET_TYPES = loadedConfig.targets;
const POWERUP_TYPES = loadedConfig.powerups;

class Target {
    constructor(canvasWidth, canvasHeight, type = null) {
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        
        // Select random type if not specified
        this.type = type || this.selectRandomType();
        const config = TARGET_TYPES[this.type];
        
        // Apply configuration
        this.color = config.color;
        this.glowColor = config.glowColor;
        this.baseSpeed = config.speed;
        this.points = config.points;
        this.radius = config.radius;
        this.isPowerUp = config.isPowerUp || false;
        
        // If this is a power-up, randomly select which type
        if (this.isPowerUp) {
            const powerUpKeys = Object.keys(POWERUP_TYPES);
            this.powerUpType = powerUpKeys[Utils.randomInt(0, powerUpKeys.length - 1)];
            this.powerUpConfig = POWERUP_TYPES[this.powerUpType];
        }
        
        // Spawn position and direction
        this.spawn();
        
        // Animation state
        this.pulsePhase = Math.random() * Math.PI * 2;
        this.pulseSpeed = 2 + Math.random();
        
        // State
        this.isAlive = true;
        this.hitAnimation = 0;
    }

    /**
     * Select random target type based on spawn weights
     */
    selectRandomType() {
        const totalWeight = Object.values(TARGET_TYPES)
            .reduce((sum, t) => sum + t.spawnWeight, 0);
        
        let random = Math.random() * totalWeight;
        
        for (const [type, config] of Object.entries(TARGET_TYPES)) {
            random -= config.spawnWeight;
            if (random <= 0) {
                return type;
            }
        }
        
        return 'easy';
    }

    /**
     * Spawn target at random edge position
     */
    spawn() {
        const edge = Utils.randomInt(0, 3);
        const padding = this.radius + 10;
        
        switch (edge) {
            case 0: // Top
                this.x = Utils.random(padding, this.canvasWidth - padding);
                this.y = -this.radius;
                break;
            case 1: // Right
                this.x = this.canvasWidth + this.radius;
                this.y = Utils.random(padding, this.canvasHeight - padding);
                break;
            case 2: // Bottom
                this.x = Utils.random(padding, this.canvasWidth - padding);
                this.y = this.canvasHeight + this.radius;
                break;
            case 3: // Left
                this.x = -this.radius;
                this.y = Utils.random(padding, this.canvasHeight - padding);
                break;
        }
        
        // Calculate direction toward center area with some randomness
        const targetX = Utils.random(this.canvasWidth * 0.2, this.canvasWidth * 0.8);
        const targetY = Utils.random(this.canvasHeight * 0.2, this.canvasHeight * 0.8);
        
        const angle = Math.atan2(targetY - this.y, targetX - this.x);
        const angleVariation = Utils.random(-0.3, 0.3);
        
        this.vx = Math.cos(angle + angleVariation) * this.baseSpeed;
        this.vy = Math.sin(angle + angleVariation) * this.baseSpeed;
    }

    /**
     * Update target position and state
     */
    update(deltaTime) {
        if (!this.isAlive) {
            this.hitAnimation += deltaTime * 5;
            return;
        }
        
        // Move target
        this.x += this.vx;
        this.y += this.vy;
        
        // Update pulse animation
        this.pulsePhase += deltaTime * this.pulseSpeed;
    }

    /**
     * Check if target is out of bounds
     */
    isOutOfBounds() {
        const margin = this.radius + 50;
        return (
            this.x < -margin ||
            this.x > this.canvasWidth + margin ||
            this.y < -margin ||
            this.y > this.canvasHeight + margin
        );
    }

    /**
     * Check collision with a point (crosshair)
     */
    checkHit(x, y, hitRadius = 15) {
        if (!this.isAlive) return false;
        
        const distance = Utils.distance(this.x, this.y, x, y);
        return distance < this.radius + hitRadius;
    }

    /**
     * Mark target as hit
     */
    hit() {
        this.isAlive = false;
        this.hitAnimation = 0;
        return this.points;
    }

    /**
     * Check if hit animation is complete
     */
    isHitAnimationComplete() {
        return !this.isAlive && this.hitAnimation > 1;
    }

    /**
     * Draw target on canvas
     */
    draw(ctx) {
        ctx.save();
        
        if (this.isAlive) {
            // Calculate pulse effect (stronger for power-ups)
            const pulseAmount = this.isPowerUp ? 0.15 : 0.1;
            const pulse = Math.sin(this.pulsePhase) * pulseAmount + 1;
            const currentRadius = this.radius * pulse;
            
            // Draw glow (larger for power-ups)
            ctx.beginPath();
            const glowSize = this.isPowerUp ? 20 : 10;
            ctx.arc(this.x, this.y, currentRadius + glowSize, 0, Math.PI * 2);
            ctx.fillStyle = this.glowColor;
            ctx.fill();
            
            // Draw outer ring
            ctx.beginPath();
            ctx.arc(this.x, this.y, currentRadius, 0, Math.PI * 2);
            ctx.strokeStyle = this.color;
            ctx.lineWidth = this.isPowerUp ? 4 : 3;
            ctx.stroke();
            
            // Draw inner circle
            ctx.beginPath();
            ctx.arc(this.x, this.y, currentRadius * 0.6, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.globalAlpha = this.isPowerUp ? 0.5 : 0.3;
            ctx.fill();
            ctx.globalAlpha = 1;
            
            // Draw center dot
            ctx.beginPath();
            ctx.arc(this.x, this.y, currentRadius * 0.2, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.fill();
            
            // Draw text (power-up icon or points)
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            
            if (this.isPowerUp) {
                // Draw power-up icon
                ctx.font = 'bold 18px Arial';
                ctx.fillStyle = '#111114';
                ctx.fillText(this.powerUpConfig.icon, this.x, this.y);
            } else {
                // Draw points text
                ctx.font = 'bold 14px Arial';
                ctx.fillStyle = '#ffffff';
                ctx.fillText(`${this.points}`, this.x, this.y);
            }
            
        } else {
            // Hit animation - expanding ring that fades out
            const progress = Utils.easeOutCubic(this.hitAnimation);
            const expandedRadius = this.radius * (1 + progress * 2);
            const alpha = 1 - progress;
            
            // Expanding glow
            ctx.beginPath();
            ctx.arc(this.x, this.y, expandedRadius, 0, Math.PI * 2);
            ctx.strokeStyle = this.color;
            ctx.lineWidth = 4 * (1 - progress);
            ctx.globalAlpha = alpha;
            ctx.stroke();
            
            // Particles effect
            const numParticles = this.isPowerUp ? 12 : 8;
            for (let i = 0; i < numParticles; i++) {
                const angle = (i / numParticles) * Math.PI * 2;
                const particleDistance = expandedRadius * 0.8;
                const px = this.x + Math.cos(angle) * particleDistance;
                const py = this.y + Math.sin(angle) * particleDistance;
                
                ctx.beginPath();
                ctx.arc(px, py, 4 * (1 - progress), 0, Math.PI * 2);
                ctx.fillStyle = this.color;
                ctx.globalAlpha = alpha * 0.8;
                ctx.fill();
            }
            
            // Popup text
            if (this.hitAnimation < 0.8) {
                const popupY = this.y - 30 * progress;
                ctx.font = 'bold 24px Arial';
                ctx.fillStyle = this.color;
                ctx.textAlign = 'center';
                ctx.globalAlpha = alpha;
                
                if (this.isPowerUp) {
                    ctx.fillText(this.powerUpConfig.description, this.x, popupY);
                } else {
                    ctx.fillText(`+${this.points}`, this.x, popupY);
                }
            }
        }
        
        ctx.restore();
    }
}
