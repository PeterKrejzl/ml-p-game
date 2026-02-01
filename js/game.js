/**
 * Game - Main game loop and state management
 */

class Game {
    constructor(canvas, previewCanvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.previewCanvas = previewCanvas;
        
        // Load configuration from localStorage
        this.loadConfig();
        
        // Set canvas size
        this.resize();
        window.addEventListener('resize', () => this.resize());
        
        // Game state
        this.isRunning = false;
        this.isPaused = false;
        this.score = 0;
        this.combo = 1;
        this.comboTimer = 0;
        this.comboTimeout = this.config.game.comboTimeoutMs || 2000;
        
        // Ammo system
        this.maxAmmo = this.config.game.initialAmmo || 50;
        this.ammo = this.maxAmmo;
        
        // Targets
        this.targets = [];
        this.spawnTimer = 0;
        this.spawnInterval = this.config.spawning.initialIntervalMs || 1500;
        this.minSpawnInterval = this.config.spawning.minIntervalMs || 500;
        this.difficultyTimer = 0;
        
        // Crosshair
        this.crosshairX = this.canvas.width / 2;
        this.crosshairY = this.canvas.height / 2;
        this.crosshairTargetX = this.crosshairX;
        this.crosshairTargetY = this.crosshairY;
        this.crosshairSmoothing = this.config.movement.crosshairSmoothing || 0.3;
        
        // Shooting
        this.shootCooldown = 0;
        this.shootCooldownTime = this.config.game.shootCooldownMs || 300;
        this.canShoot = true;
        this.baseHitRadius = 15;
        this.hitRadius = this.baseHitRadius;
        
        // Shotgun power-up (load from config)
        const shotgunConfig = this.config.powerups?.shotgun || {};
        this.shotgunActive = false;
        this.shotgunTimer = 0;
        this.shotgunDuration = shotgunConfig.durationMs || 20000;
        this.shotgunHitRadius = shotgunConfig.hitRadius || 50;
        
        // Grenade power-up (load from config)
        const grenadeConfig = this.config.powerups?.grenade || {};
        this.grenadeActive = false;
        this.grenadeTimer = 0;
        this.grenadeDuration = grenadeConfig.durationMs || 15000;
        this.grenadeFireTimer = 0;
        this.grenadeFireInterval = grenadeConfig.fireIntervalMs || 1000;
        this.grenadeExplosionRadius = grenadeConfig.explosionRadius || 100;
        
        // Machine gun power-up (load from config)
        const machinegunConfig = this.config.powerups?.machinegun || {};
        this.machineGunActive = false;
        this.machineGunTimer = 0;
        this.machineGunDuration = machinegunConfig.durationMs || 15000;
        this.machineGunFireTimer = 0;
        this.machineGunFireInterval = machinegunConfig.fireIntervalMs || 100;
        
        // Ammo power-up value (load from config)
        this.ammoPowerUpValue = this.config.powerups?.ammo?.value || 5;
        
        // Laser beam power-up
        const laserConfig = this.config.powerups?.laser || {};
        this.laserActive = false;
        this.laserTimer = 0;
        this.laserDuration = laserConfig.durationMs || 10000;
        this.laserDamageTimer = 0;
        this.laserDamageInterval = 100; // Damage check every 100ms
        
        // Chain lightning power-up (instant effect, but lingers for next shots)
        const chainConfig = this.config.powerups?.chain || {};
        this.chainLightningActive = false;
        this.chainLightningTimer = 0;
        this.chainLightningDuration = chainConfig.durationMs || 10000;
        this.chainLightningRadius = chainConfig.chainRadius || 150;
        this.chainLightningMaxChains = chainConfig.maxChains || 3;
        
        // Shield power-up
        const shieldConfig = this.config.powerups?.shield || {};
        this.shieldActive = false;
        this.shieldTimer = 0;
        this.shieldDuration = shieldConfig.durationMs || 15000;
        
        // Time slow power-up
        const timeSlowConfig = this.config.powerups?.timeslow || {};
        this.timeSlowActive = false;
        this.timeSlowTimer = 0;
        this.timeSlowDuration = timeSlowConfig.durationMs || 10000;
        this.timeSlowFactor = timeSlowConfig.slowFactor || 0.5;
        
        // Visual effects
        this.hitEffects = [];
        this.shootEffects = [];
        this.powerUpEffects = [];
        this.explosionEffects = [];
        this.laserEffects = [];
        this.chainEffects = [];
        this.nukeEffect = null;
        
        // Hand tracker reference (set externally)
        this.handTracker = null;
        
        // Timing
        this.lastTime = 0;
        this.deltaTime = 0;
        
        // UI elements
        this.scoreElement = document.getElementById('score');
        this.ammoElement = document.getElementById('ammo');
        this.powerUpIndicator = document.getElementById('powerup-indicator');
        
        // Game over callback
        this.onGameOver = null;
    }

    /**
     * Load configuration from localStorage
     */
    loadConfig() {
        const defaultConfig = {
            game: {
                initialAmmo: 50,
                shootCooldownMs: 300,
                comboTimeoutMs: 2000,
                maxCombo: 10
            },
            spawning: {
                initialIntervalMs: 1500,
                minIntervalMs: 500
            },
            movement: {
                crosshairSmoothing: 0.3
            },
            targets: {},
            powerups: {
                ammo: { value: 5 },
                shotgun: { durationMs: 20000, hitRadius: 50 },
                grenade: { durationMs: 15000, fireIntervalMs: 1000, explosionRadius: 100 },
                machinegun: { durationMs: 15000, fireIntervalMs: 100 },
                laser: { durationMs: 10000 },
                chain: { durationMs: 10000, chainRadius: 150, maxChains: 3 },
                nuke: {},
                shield: { durationMs: 15000 },
                timeslow: { durationMs: 10000, slowFactor: 0.5 }
            }
        };
        
        try {
            const saved = localStorage.getItem('fingerShooterConfig');
            if (saved) {
                const parsed = JSON.parse(saved);
                this.config = this.deepMerge(defaultConfig, parsed);
            } else {
                this.config = defaultConfig;
            }
        } catch (e) {
            console.error('Error loading config:', e);
            this.config = defaultConfig;
        }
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

    /**
     * Resize canvas to window size
     */
    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    /**
     * Set hand tracker reference
     */
    setHandTracker(tracker) {
        this.handTracker = tracker;
    }

    /**
     * Start the game
     */
    start() {
        this.isRunning = true;
        this.score = 0;
        this.combo = 1;
        this.ammo = this.maxAmmo;
        this.targets = [];
        this.hitEffects = [];
        this.shootEffects = [];
        this.powerUpEffects = [];
        this.explosionEffects = [];
        this.spawnTimer = 0;
        this.spawnInterval = 1500;
        this.difficultyTimer = 0;
        this.lastTime = performance.now();
        
        // Reset shotgun
        this.shotgunActive = false;
        this.shotgunTimer = 0;
        
        // Reset grenade
        this.grenadeActive = false;
        this.grenadeTimer = 0;
        this.grenadeFireTimer = 0;
        
        // Reset machine gun
        this.machineGunActive = false;
        this.machineGunTimer = 0;
        this.machineGunFireTimer = 0;
        
        // Reset laser
        this.laserActive = false;
        this.laserTimer = 0;
        this.laserDamageTimer = 0;
        
        // Reset chain lightning
        this.chainLightningActive = false;
        this.chainLightningTimer = 0;
        
        // Reset shield
        this.shieldActive = false;
        this.shieldTimer = 0;
        
        // Reset time slow
        this.timeSlowActive = false;
        this.timeSlowTimer = 0;
        
        // Reset effects
        this.laserEffects = [];
        this.chainEffects = [];
        this.nukeEffect = null;
        
        this.hitRadius = this.baseHitRadius;
        this.hidePowerUpIndicator();
        
        this.updateUI();
        this.gameLoop();
    }

    /**
     * Stop the game
     */
    stop() {
        this.isRunning = false;
    }

    /**
     * Pause/unpause the game
     */
    togglePause() {
        this.isPaused = !this.isPaused;
        if (!this.isPaused) {
            this.lastTime = performance.now();
            this.gameLoop();
        }
    }

    /**
     * Main game loop
     */
    gameLoop() {
        if (!this.isRunning || this.isPaused) return;
        
        const currentTime = performance.now();
        this.deltaTime = (currentTime - this.lastTime) / 1000; // Convert to seconds
        this.lastTime = currentTime;
        
        // Cap delta time to prevent huge jumps
        this.deltaTime = Math.min(this.deltaTime, 0.1);
        
        this.update();
        this.render();
        
        requestAnimationFrame(() => this.gameLoop());
    }

    /**
     * Update game state
     */
    update() {
        // Update crosshair position from hand tracker
        if (this.handTracker && this.handTracker.isHandDetected()) {
            const pos = this.handTracker.getFingerPositionCanvas(
                this.canvas.width,
                this.canvas.height
            );
            this.crosshairTargetX = pos.x;
            this.crosshairTargetY = pos.y;
        }
        
        // Smooth crosshair movement
        this.crosshairX = Utils.lerp(this.crosshairX, this.crosshairTargetX, this.crosshairSmoothing);
        this.crosshairY = Utils.lerp(this.crosshairY, this.crosshairTargetY, this.crosshairSmoothing);
        
        // Update power-up timers
        this.updateShotgun();
        this.updateGrenade();
        this.updateMachineGun();
        this.updateLaser();
        this.updateChainLightning();
        this.updateShield();
        this.updateTimeSlow();
        
        // Handle shooting
        this.updateShooting();
        
        // Update spawn timer and difficulty
        this.updateSpawning();
        
        // Update targets
        this.updateTargets();
        
        // Update effects
        this.updateEffects();
        
        // Update combo timer
        this.updateCombo();
        
        // Draw hand preview
        if (this.handTracker && this.previewCanvas) {
            this.handTracker.drawHandPreview(this.previewCanvas);
        }
    }

    /**
     * Handle shooting logic
     */
    updateShooting() {
        // Update cooldown
        if (this.shootCooldown > 0) {
            this.shootCooldown -= this.deltaTime * 1000;
            this.canShoot = this.shootCooldown <= 0;
        }
        
        // Check for pinch gesture
        if (this.handTracker && this.handTracker.didPinch() && this.canShoot) {
            this.shoot();
        }
    }

    /**
     * Fire at current crosshair position
     */
    shoot() {
        // Check if we have ammo
        if (this.ammo <= 0) {
            return;
        }
        
        this.canShoot = false;
        this.shootCooldown = this.shootCooldownTime;
        
        // Play fire sound
        soundManager.playFire();
        
        // Add shoot effect
        this.shootEffects.push({
            x: this.crosshairX,
            y: this.crosshairY,
            progress: 0,
            radius: this.hitRadius // Store current hit radius for visual
        });
        
        // Check for hits (use current hit radius - larger with shotgun)
        let hitSomething = false;
        let firstHitTarget = null;
        
        for (let i = this.targets.length - 1; i >= 0; i--) {
            const target = this.targets[i];
            
            if (target.checkHit(this.crosshairX, this.crosshairY, this.hitRadius)) {
                // Hit!
                hitSomething = true;
                
                // Check if it's a power-up
                if (target.isPowerUp) {
                    this.applyPowerUp(target);
                    target.hit();
                } else {
                    const points = target.hit() * this.combo;
                    this.score += points;
                    
                    // Add hit effect with points
                    this.hitEffects.push({
                        x: target.x,
                        y: target.y,
                        color: target.color,
                        points: points,
                        progress: 0
                    });
                    
                    // Store first hit for chain lightning
                    if (!firstHitTarget) {
                        firstHitTarget = target;
                    }
                }
                
                // Play hit sound
                soundManager.playHit();
                
                // Reset combo timer
                this.comboTimer = this.comboTimeout;
                
                // With shotgun, can hit multiple targets
                if (!this.shotgunActive) {
                    break; // Only hit one target per shot without shotgun
                }
            }
        }
        
        // Trigger chain lightning if active and hit something
        if (this.chainLightningActive && firstHitTarget) {
            this.triggerChainLightning(firstHitTarget);
        }
        
        // Use ammo (shield prevents ammo loss on miss)
        if (hitSomething || !this.shieldActive) {
            this.ammo--;
        }
        
        // Increase combo if hit
        if (hitSomething) {
            this.combo = Math.min(this.combo + 1, 10);
        } else {
            // Reset combo on miss
            this.combo = 1;
        }
        
        this.updateUI();
        
        // Check if out of ammo - end game
        if (this.ammo <= 0) {
            this.isRunning = false;
            if (this.onGameOver) {
                this.onGameOver(this.score);
            }
        }
    }

    /**
     * Apply power-up effect
     */
    applyPowerUp(target) {
        const powerUpType = target.powerUpType;
        
        // Play power-up sound
        soundManager.playPowerUp();
        
        // Add power-up visual effect
        this.powerUpEffects.push({
            x: target.x,
            y: target.y,
            color: target.color,
            text: target.powerUpConfig.description,
            progress: 0
        });
        
        switch (powerUpType) {
            case 'ammo':
                // Add bullets (configurable amount)
                this.ammo += this.ammoPowerUpValue;
                break;
                
            case 'shotgun':
                // Activate shotgun mode
                this.activateShotgun();
                break;
                
            case 'grenade':
                // Activate grenade mode
                this.activateGrenade();
                break;
                
            case 'machinegun':
                // Activate machine gun mode
                this.activateMachineGun();
                break;
                
            case 'laser':
                // Activate laser beam mode
                this.activateLaser();
                break;
                
            case 'chain':
                // Activate chain lightning mode
                this.activateChainLightning();
                break;
                
            case 'nuke':
                // Instant nuke - destroy all targets
                this.activateNuke();
                break;
                
            case 'shield':
                // Activate shield mode
                this.activateShield();
                break;
                
            case 'timeslow':
                // Activate time slow mode
                this.activateTimeSlow();
                break;
        }
    }

    /**
     * Activate shotgun power-up
     */
    activateShotgun() {
        this.shotgunActive = true;
        this.shotgunTimer = this.shotgunDuration;
        this.hitRadius = this.shotgunHitRadius;
        this.showPowerUpIndicator('SHOTGUN', this.shotgunDuration / 1000);
    }

    /**
     * Update shotgun timer
     */
    updateShotgun() {
        if (this.shotgunActive) {
            this.shotgunTimer -= this.deltaTime * 1000;
            
            // Update indicator with remaining time
            const remaining = Math.ceil(this.shotgunTimer / 1000);
            this.showPowerUpIndicator('SHOTGUN', remaining);
            
            if (this.shotgunTimer <= 0) {
                // Deactivate shotgun
                this.shotgunActive = false;
                this.hitRadius = this.baseHitRadius;
                this.hidePowerUpIndicator();
            }
        }
    }

    /**
     * Activate grenade power-up
     */
    activateGrenade() {
        this.grenadeActive = true;
        this.grenadeTimer = this.grenadeDuration;
        this.grenadeFireTimer = 0; // Fire immediately
        this.showPowerUpIndicator('GRENADE', this.grenadeDuration / 1000);
    }

    /**
     * Update grenade timer and fire grenades
     */
    updateGrenade() {
        if (this.grenadeActive) {
            this.grenadeTimer -= this.deltaTime * 1000;
            this.grenadeFireTimer -= this.deltaTime * 1000;
            
            // Fire grenade every interval
            if (this.grenadeFireTimer <= 0) {
                this.fireGrenade();
                this.grenadeFireTimer = this.grenadeFireInterval;
            }
            
            // Update indicator with remaining time
            const remaining = Math.ceil(this.grenadeTimer / 1000);
            this.showPowerUpIndicator('GRENADE', remaining);
            
            if (this.grenadeTimer <= 0) {
                // Deactivate grenade
                this.grenadeActive = false;
                this.hidePowerUpIndicator();
            }
        }
    }

    /**
     * Fire a grenade at a random location
     */
    fireGrenade() {
        // Random position on screen (with margin)
        const margin = 100;
        const x = Utils.random(margin, this.canvas.width - margin);
        const y = Utils.random(margin, this.canvas.height - margin);
        
        // Play explosion sound
        soundManager.playHit();
        
        // Add explosion effect
        this.explosionEffects.push({
            x: x,
            y: y,
            radius: this.grenadeExplosionRadius,
            progress: 0
        });
        
        // Check for hits in explosion radius
        for (let i = this.targets.length - 1; i >= 0; i--) {
            const target = this.targets[i];
            
            if (target.isAlive && target.checkHit(x, y, this.grenadeExplosionRadius)) {
                // Hit by explosion!
                if (target.isPowerUp) {
                    // Don't apply power-up from grenade hits
                    target.hit();
                } else {
                    const points = target.hit() * this.combo;
                    this.score += points;
                    
                    this.hitEffects.push({
                        x: target.x,
                        y: target.y,
                        color: target.color,
                        points: points,
                        progress: 0
                    });
                }
            }
        }
        
        this.updateUI();
    }

    /**
     * Activate machine gun power-up
     */
    activateMachineGun() {
        this.machineGunActive = true;
        this.machineGunTimer = this.machineGunDuration;
        this.machineGunFireTimer = 0;
        this.showPowerUpIndicator('MACHINE GUN', this.machineGunDuration / 1000);
    }

    /**
     * Update machine gun timer and auto-fire
     */
    updateMachineGun() {
        if (this.machineGunActive) {
            this.machineGunTimer -= this.deltaTime * 1000;
            this.machineGunFireTimer -= this.deltaTime * 1000;
            
            // Auto-fire at crosshair position
            if (this.machineGunFireTimer <= 0) {
                this.fireMachineGun();
                this.machineGunFireTimer = this.machineGunFireInterval;
            }
            
            // Update indicator with remaining time
            const remaining = Math.ceil(this.machineGunTimer / 1000);
            this.showPowerUpIndicator('MACHINE GUN', remaining);
            
            if (this.machineGunTimer <= 0) {
                // Deactivate machine gun
                this.machineGunActive = false;
                this.hidePowerUpIndicator();
            }
        }
    }

    /**
     * Fire machine gun (no ammo cost)
     */
    fireMachineGun() {
        // Play fire sound (quieter for rapid fire)
        soundManager.playFire();
        
        // Add shoot effect
        this.shootEffects.push({
            x: this.crosshairX,
            y: this.crosshairY,
            progress: 0,
            radius: 20 // Smaller effect for rapid fire
        });
        
        // Check for hits at crosshair position
        for (let i = this.targets.length - 1; i >= 0; i--) {
            const target = this.targets[i];
            
            if (target.checkHit(this.crosshairX, this.crosshairY, this.hitRadius)) {
                // Hit!
                if (target.isPowerUp) {
                    this.applyPowerUp(target);
                    target.hit();
                } else {
                    const points = target.hit() * this.combo;
                    this.score += points;
                    
                    soundManager.playHit();
                    
                    this.hitEffects.push({
                        x: target.x,
                        y: target.y,
                        color: target.color,
                        points: points,
                        progress: 0
                    });
                }
                
                this.combo = Math.min(this.combo + 1, 10);
                break; // One hit per shot
            }
        }
        
        this.updateUI();
    }

    // ==================== LASER BEAM POWER-UP ====================
    
    /**
     * Activate laser beam power-up
     */
    activateLaser() {
        this.laserActive = true;
        this.laserTimer = this.laserDuration;
        this.laserDamageTimer = 0;
        this.showPowerUpIndicator('LASER', this.laserDuration / 1000);
    }

    /**
     * Update laser beam - continuous damage
     */
    updateLaser() {
        if (this.laserActive) {
            this.laserTimer -= this.deltaTime * 1000;
            this.laserDamageTimer -= this.deltaTime * 1000;
            
            // Damage targets along the laser beam
            if (this.laserDamageTimer <= 0) {
                this.fireLaser();
                this.laserDamageTimer = this.laserDamageInterval;
            }
            
            // Update indicator
            const remaining = Math.ceil(this.laserTimer / 1000);
            this.showPowerUpIndicator('LASER', remaining);
            
            if (this.laserTimer <= 0) {
                this.laserActive = false;
                this.hidePowerUpIndicator();
            }
        }
    }

    /**
     * Fire laser beam from crosshair
     */
    fireLaser() {
        // Laser fires from crosshair to all edges
        const x = this.crosshairX;
        const y = this.crosshairY;
        
        // Check all targets for laser hit (wider hit area)
        for (let i = this.targets.length - 1; i >= 0; i--) {
            const target = this.targets[i];
            
            // Check if target is within laser beam (horizontal and vertical lines)
            const hitHorizontal = Math.abs(target.y - y) < target.radius + 10;
            const hitVertical = Math.abs(target.x - x) < target.radius + 10;
            
            if (target.isAlive && (hitHorizontal || hitVertical)) {
                if (target.isPowerUp) {
                    this.applyPowerUp(target);
                    target.hit();
                } else {
                    const points = target.hit() * this.combo;
                    this.score += points;
                    
                    this.hitEffects.push({
                        x: target.x,
                        y: target.y,
                        color: '#ff0066',
                        points: points,
                        progress: 0
                    });
                    
                    soundManager.playHit();
                }
                this.combo = Math.min(this.combo + 1, 10);
            }
        }
        
        this.updateUI();
    }

    // ==================== CHAIN LIGHTNING POWER-UP ====================
    
    /**
     * Activate chain lightning power-up
     */
    activateChainLightning() {
        this.chainLightningActive = true;
        this.chainLightningTimer = this.chainLightningDuration;
        this.showPowerUpIndicator('CHAIN', this.chainLightningDuration / 1000);
    }

    /**
     * Update chain lightning timer
     */
    updateChainLightning() {
        if (this.chainLightningActive) {
            this.chainLightningTimer -= this.deltaTime * 1000;
            
            const remaining = Math.ceil(this.chainLightningTimer / 1000);
            this.showPowerUpIndicator('CHAIN', remaining);
            
            if (this.chainLightningTimer <= 0) {
                this.chainLightningActive = false;
                this.hidePowerUpIndicator();
            }
        }
        
        // Update chain effects
        for (let i = this.chainEffects.length - 1; i >= 0; i--) {
            this.chainEffects[i].progress += this.deltaTime * 4;
            if (this.chainEffects[i].progress >= 1) {
                this.chainEffects.splice(i, 1);
            }
        }
    }

    /**
     * Trigger chain lightning from a hit target
     */
    triggerChainLightning(sourceTarget) {
        const chainedTargets = [sourceTarget];
        let currentTarget = sourceTarget;
        
        // Chain to nearby targets
        for (let chain = 0; chain < this.chainLightningMaxChains; chain++) {
            let nearestTarget = null;
            let nearestDist = this.chainLightningRadius;
            
            // Find nearest unchained target
            for (const target of this.targets) {
                if (!target.isAlive || chainedTargets.includes(target) || target.isPowerUp) continue;
                
                const dist = Utils.distance(currentTarget.x, currentTarget.y, target.x, target.y);
                if (dist < nearestDist) {
                    nearestDist = dist;
                    nearestTarget = target;
                }
            }
            
            if (nearestTarget) {
                // Add chain effect
                this.chainEffects.push({
                    x1: currentTarget.x,
                    y1: currentTarget.y,
                    x2: nearestTarget.x,
                    y2: nearestTarget.y,
                    progress: 0
                });
                
                // Damage the chained target
                const points = nearestTarget.hit() * this.combo;
                this.score += points;
                
                this.hitEffects.push({
                    x: nearestTarget.x,
                    y: nearestTarget.y,
                    color: '#00ffff',
                    points: points,
                    progress: 0
                });
                
                soundManager.playHit();
                
                chainedTargets.push(nearestTarget);
                currentTarget = nearestTarget;
                this.combo = Math.min(this.combo + 1, 10);
            } else {
                break; // No more targets to chain to
            }
        }
        
        this.updateUI();
    }

    // ==================== NUKE POWER-UP ====================
    
    /**
     * Activate nuke - instant destruction of all targets
     */
    activateNuke() {
        // Start nuke effect
        this.nukeEffect = {
            progress: 0,
            x: this.canvas.width / 2,
            y: this.canvas.height / 2
        };
        
        // Play big explosion sound
        soundManager.playHit();
        
        // Destroy all non-powerup targets
        let totalPoints = 0;
        for (const target of this.targets) {
            if (target.isAlive && !target.isPowerUp) {
                const points = target.hit() * this.combo;
                totalPoints += points;
                this.combo = Math.min(this.combo + 1, 10);
            }
        }
        
        this.score += totalPoints;
        
        // Show big points popup
        if (totalPoints > 0) {
            this.powerUpEffects.push({
                x: this.canvas.width / 2,
                y: this.canvas.height / 2,
                color: '#ff0000',
                text: `NUKE! +${totalPoints}`,
                progress: 0
            });
        }
        
        this.updateUI();
    }

    // ==================== SHIELD POWER-UP ====================
    
    /**
     * Activate shield power-up
     */
    activateShield() {
        this.shieldActive = true;
        this.shieldTimer = this.shieldDuration;
        this.showPowerUpIndicator('SHIELD', this.shieldDuration / 1000);
    }

    /**
     * Update shield timer
     */
    updateShield() {
        if (this.shieldActive) {
            this.shieldTimer -= this.deltaTime * 1000;
            
            const remaining = Math.ceil(this.shieldTimer / 1000);
            this.showPowerUpIndicator('SHIELD', remaining);
            
            if (this.shieldTimer <= 0) {
                this.shieldActive = false;
                this.hidePowerUpIndicator();
            }
        }
    }

    // ==================== TIME SLOW POWER-UP ====================
    
    /**
     * Activate time slow power-up
     */
    activateTimeSlow() {
        this.timeSlowActive = true;
        this.timeSlowTimer = this.timeSlowDuration;
        this.showPowerUpIndicator('SLOW-MO', this.timeSlowDuration / 1000);
    }

    /**
     * Update time slow timer
     */
    updateTimeSlow() {
        if (this.timeSlowActive) {
            this.timeSlowTimer -= this.deltaTime * 1000;
            
            const remaining = Math.ceil(this.timeSlowTimer / 1000);
            this.showPowerUpIndicator('SLOW-MO', remaining);
            
            if (this.timeSlowTimer <= 0) {
                this.timeSlowActive = false;
                this.hidePowerUpIndicator();
            }
        }
    }

    /**
     * Get current time scale (for target movement)
     */
    getTimeScale() {
        return this.timeSlowActive ? this.timeSlowFactor : 1.0;
    }

    /**
     * Show power-up indicator
     */
    showPowerUpIndicator(name, seconds) {
        if (this.powerUpIndicator) {
            this.powerUpIndicator.textContent = `${name}: ${seconds}s`;
            this.powerUpIndicator.classList.remove('hidden');
        }
    }

    /**
     * Hide power-up indicator
     */
    hidePowerUpIndicator() {
        if (this.powerUpIndicator) {
            this.powerUpIndicator.classList.add('hidden');
        }
    }

    /**
     * Update target spawning
     */
    updateSpawning() {
        this.spawnTimer += this.deltaTime * 1000;
        this.difficultyTimer += this.deltaTime * 1000;
        
        // Increase difficulty over time
        if (this.difficultyTimer > 10000) { // Every 10 seconds
            this.spawnInterval = Math.max(
                this.minSpawnInterval,
                this.spawnInterval - 100
            );
            this.difficultyTimer = 0;
        }
        
        // Spawn new target
        if (this.spawnTimer >= this.spawnInterval) {
            this.spawnTarget();
            this.spawnTimer = 0;
        }
    }

    /**
     * Spawn a new target
     */
    spawnTarget() {
        const target = new Target(this.canvas.width, this.canvas.height);
        this.targets.push(target);
    }

    /**
     * Update all targets
     */
    updateTargets() {
        const timeScale = this.getTimeScale();
        
        for (let i = this.targets.length - 1; i >= 0; i--) {
            const target = this.targets[i];
            target.update(this.deltaTime * timeScale);
            
            // Remove if out of bounds or hit animation complete
            if (target.isOutOfBounds() || target.isHitAnimationComplete()) {
                this.targets.splice(i, 1);
            }
        }
    }

    /**
     * Update visual effects
     */
    updateEffects() {
        // Update hit effects
        for (let i = this.hitEffects.length - 1; i >= 0; i--) {
            this.hitEffects[i].progress += this.deltaTime * 3;
            if (this.hitEffects[i].progress >= 1) {
                this.hitEffects.splice(i, 1);
            }
        }
        
        // Update shoot effects
        for (let i = this.shootEffects.length - 1; i >= 0; i--) {
            this.shootEffects[i].progress += this.deltaTime * 5;
            if (this.shootEffects[i].progress >= 1) {
                this.shootEffects.splice(i, 1);
            }
        }
        
        // Update power-up effects
        for (let i = this.powerUpEffects.length - 1; i >= 0; i--) {
            this.powerUpEffects[i].progress += this.deltaTime * 2;
            if (this.powerUpEffects[i].progress >= 1) {
                this.powerUpEffects.splice(i, 1);
            }
        }
        
        // Update explosion effects
        for (let i = this.explosionEffects.length - 1; i >= 0; i--) {
            this.explosionEffects[i].progress += this.deltaTime * 2;
            if (this.explosionEffects[i].progress >= 1) {
                this.explosionEffects.splice(i, 1);
            }
        }
        
        // Update nuke effect
        if (this.nukeEffect) {
            this.nukeEffect.progress += this.deltaTime * 1.5;
            if (this.nukeEffect.progress >= 1) {
                this.nukeEffect = null;
            }
        }
    }

    /**
     * Update combo timer
     */
    updateCombo() {
        if (this.combo > 1) {
            this.comboTimer -= this.deltaTime * 1000;
            if (this.comboTimer <= 0) {
                this.combo = 1;
                this.updateUI();
            }
        }
    }

    /**
     * Update UI elements
     */
    updateUI() {
        if (this.scoreElement) {
            this.scoreElement.textContent = this.score;
        }
        if (this.ammoElement) {
            this.ammoElement.textContent = this.ammo;
            // Change color when low on ammo
            if (this.ammo <= 10) {
                this.ammoElement.style.color = '#7c2df0'; // Emplifi violet - warning
            } else {
                this.ammoElement.style.color = '#42C9F2'; // Emplifi cyan - normal
            }
        }
    }

    /**
     * Render the game
     */
    render() {
        const ctx = this.ctx;
        
        // Clear canvas
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw background gradient
        this.drawBackground();
        
        // Draw targets
        for (const target of this.targets) {
            target.draw(ctx);
        }
        
        // Draw effects
        this.drawEffects();
        
        // Draw crosshair
        this.drawCrosshair();
    }

    /**
     * Draw background
     * Note: Background is now handled by BackgroundManager with SVG images
     * This method is kept for any overlay effects if needed
     */
    drawBackground() {
        // Background is handled by backgroundManager.js
        // Canvas is transparent to show the background layers behind it
    }

    /**
     * Draw crosshair
     */
    drawCrosshair() {
        const ctx = this.ctx;
        const x = this.crosshairX;
        const y = this.crosshairY;
        const baseSize = 25;
        const size = this.shotgunActive ? 45 : baseSize; // Larger with shotgun
        const isPinching = this.handTracker && this.handTracker.isPinchingNow();
        
        // Determine crosshair color based on active power-up
        let crosshairColor = '#42C9F2'; // Default cyan
        let glowColor = 'rgba(66, 201, 242, 0.3)';
        let activeGlowColor = 'rgba(124, 45, 240, 0.5)';
        
        if (this.shotgunActive) {
            crosshairColor = '#f6d84e'; // Yellow
            glowColor = 'rgba(246, 216, 78, 0.5)';
            activeGlowColor = 'rgba(246, 216, 78, 0.8)';
        } else if (this.grenadeActive) {
            crosshairColor = '#ff6b35'; // Orange
            glowColor = 'rgba(255, 107, 53, 0.5)';
            activeGlowColor = 'rgba(255, 107, 53, 0.8)';
        } else if (this.machineGunActive) {
            crosshairColor = '#00ff88'; // Bright green
            glowColor = 'rgba(0, 255, 136, 0.5)';
            activeGlowColor = 'rgba(0, 255, 136, 0.8)';
        } else if (this.laserActive) {
            crosshairColor = '#ff0066'; // Hot pink/magenta
            glowColor = 'rgba(255, 0, 102, 0.5)';
            activeGlowColor = 'rgba(255, 0, 102, 0.8)';
        } else if (this.chainLightningActive) {
            crosshairColor = '#00ffff'; // Cyan/electric blue
            glowColor = 'rgba(0, 255, 255, 0.5)';
            activeGlowColor = 'rgba(0, 255, 255, 0.8)';
        } else if (this.shieldActive) {
            crosshairColor = '#4488ff'; // Blue
            glowColor = 'rgba(68, 136, 255, 0.5)';
            activeGlowColor = 'rgba(68, 136, 255, 0.8)';
        } else if (this.timeSlowActive) {
            crosshairColor = '#aa66ff'; // Purple
            glowColor = 'rgba(170, 102, 255, 0.5)';
            activeGlowColor = 'rgba(170, 102, 255, 0.8)';
        }
        
        ctx.save();
        
        // Shotgun hit area indicator
        if (this.shotgunActive) {
            ctx.beginPath();
            ctx.arc(x, y, this.hitRadius, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(246, 216, 78, 0.1)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(246, 216, 78, 0.4)';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        
        // Machine gun rapid fire indicator
        if (this.machineGunActive) {
            // Pulsing circle
            const pulse = Math.sin(Date.now() / 50) * 0.3 + 0.7;
            ctx.beginPath();
            ctx.arc(x, y, 35 * pulse, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(0, 255, 136, ${pulse * 0.5})`;
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        
        // Outer glow
        ctx.beginPath();
        ctx.arc(x, y, size + 5, 0, Math.PI * 2);
        ctx.strokeStyle = isPinching ? activeGlowColor : glowColor;
        ctx.lineWidth = 3;
        ctx.stroke();
        
        // Crosshair lines
        ctx.strokeStyle = isPinching && !this.machineGunActive && !this.grenadeActive && !this.shotgunActive 
            ? '#7c2df0' : crosshairColor;
        ctx.lineWidth = 2;
        
        // Horizontal lines
        ctx.beginPath();
        ctx.moveTo(x - size, y);
        ctx.lineTo(x - size/3, y);
        ctx.moveTo(x + size/3, y);
        ctx.lineTo(x + size, y);
        ctx.stroke();
        
        // Vertical lines
        ctx.beginPath();
        ctx.moveTo(x, y - size);
        ctx.lineTo(x, y - size/3);
        ctx.moveTo(x, y + size/3);
        ctx.lineTo(x, y + size);
        ctx.stroke();
        
        // Center dot
        const dotSize = this.shotgunActive ? 5 : (this.machineGunActive ? 4 : 3);
        ctx.beginPath();
        ctx.arc(x, y, dotSize, 0, Math.PI * 2);
        ctx.fillStyle = crosshairColor;
        ctx.fill();
        
        // Cooldown indicator - Emplifi indigo
        if (!this.canShoot) {
            const cooldownProgress = this.shootCooldown / this.shootCooldownTime;
            ctx.beginPath();
            ctx.arc(x, y, size + 10, -Math.PI/2, -Math.PI/2 + (1 - cooldownProgress) * Math.PI * 2);
            ctx.strokeStyle = 'rgba(102, 102, 255, 0.5)';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        
        ctx.restore();
    }

    /**
     * Draw visual effects
     */
    drawEffects() {
        const ctx = this.ctx;
        
        // Draw shoot effects (muzzle flash)
        for (const effect of this.shootEffects) {
            const progress = effect.progress;
            const alpha = 1 - progress;
            const baseRadius = effect.radius || 30;
            const radius = baseRadius + progress * 20;
            
            ctx.save();
            ctx.globalAlpha = alpha * 0.5;
            ctx.beginPath();
            ctx.arc(effect.x, effect.y, radius, 0, Math.PI * 2);
            // Yellow for shotgun, cyan otherwise
            ctx.fillStyle = effect.radius > 30 ? '#f6d84e' : '#42C9F2';
            ctx.fill();
            ctx.restore();
        }
        
        // Draw hit effects
        for (const effect of this.hitEffects) {
            const progress = effect.progress;
            const alpha = 1 - progress;
            
            ctx.save();
            ctx.globalAlpha = alpha;
            
            // Expanding ring
            ctx.beginPath();
            ctx.arc(effect.x, effect.y, 30 + progress * 50, 0, Math.PI * 2);
            ctx.strokeStyle = effect.color;
            ctx.lineWidth = 3 * (1 - progress);
            ctx.stroke();
            
            ctx.restore();
        }
        
        // Draw power-up effects
        for (const effect of this.powerUpEffects) {
            const progress = effect.progress;
            const alpha = 1 - progress;
            
            ctx.save();
            ctx.globalAlpha = alpha;
            
            // Rising text
            const popupY = effect.y - 60 * progress;
            ctx.font = 'bold 28px Arial';
            ctx.fillStyle = effect.color;
            ctx.textAlign = 'center';
            ctx.fillText(effect.text, effect.x, popupY);
            
            // Expanding ring
            ctx.beginPath();
            ctx.arc(effect.x, effect.y, 40 + progress * 60, 0, Math.PI * 2);
            ctx.strokeStyle = effect.color;
            ctx.lineWidth = 4 * (1 - progress);
            ctx.stroke();
            
            ctx.restore();
        }
        
        // Draw explosion effects (grenade)
        for (const effect of this.explosionEffects) {
            const progress = effect.progress;
            const alpha = 1 - progress;
            const radius = effect.radius;
            
            ctx.save();
            
            // Explosion fill
            ctx.beginPath();
            ctx.arc(effect.x, effect.y, radius * (0.5 + progress * 0.5), 0, Math.PI * 2);
            const gradient = ctx.createRadialGradient(
                effect.x, effect.y, 0,
                effect.x, effect.y, radius
            );
            gradient.addColorStop(0, `rgba(255, 200, 100, ${alpha * 0.8})`);
            gradient.addColorStop(0.3, `rgba(255, 100, 50, ${alpha * 0.6})`);
            gradient.addColorStop(0.6, `rgba(200, 50, 50, ${alpha * 0.4})`);
            gradient.addColorStop(1, `rgba(100, 20, 20, 0)`);
            ctx.fillStyle = gradient;
            ctx.fill();
            
            // Outer ring
            ctx.beginPath();
            ctx.arc(effect.x, effect.y, radius * (1 + progress * 0.3), 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 150, 50, ${alpha})`;
            ctx.lineWidth = 4 * (1 - progress);
            ctx.stroke();
            
            // Inner bright core
            ctx.beginPath();
            ctx.arc(effect.x, effect.y, radius * 0.2 * (1 - progress), 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 200, ${alpha})`;
            ctx.fill();
            
            // Particles
            const numParticles = 12;
            for (let i = 0; i < numParticles; i++) {
                const angle = (i / numParticles) * Math.PI * 2 + progress * 2;
                const particleDistance = radius * (0.5 + progress * 0.8);
                const px = effect.x + Math.cos(angle) * particleDistance;
                const py = effect.y + Math.sin(angle) * particleDistance;
                
                ctx.beginPath();
                ctx.arc(px, py, 5 * (1 - progress), 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 200, 100, ${alpha * 0.8})`;
                ctx.fill();
            }
            
            ctx.restore();
        }
        
        // Draw laser beam
        if (this.laserActive) {
            const x = this.crosshairX;
            const y = this.crosshairY;
            const pulse = Math.sin(Date.now() / 30) * 0.3 + 0.7;
            
            ctx.save();
            ctx.globalAlpha = 0.8;
            
            // Horizontal beam
            const hGradient = ctx.createLinearGradient(0, y - 15, 0, y + 15);
            hGradient.addColorStop(0, 'rgba(255, 0, 102, 0)');
            hGradient.addColorStop(0.5, `rgba(255, 0, 102, ${pulse})`);
            hGradient.addColorStop(1, 'rgba(255, 0, 102, 0)');
            ctx.fillStyle = hGradient;
            ctx.fillRect(0, y - 15, this.canvas.width, 30);
            
            // Vertical beam
            const vGradient = ctx.createLinearGradient(x - 15, 0, x + 15, 0);
            vGradient.addColorStop(0, 'rgba(255, 0, 102, 0)');
            vGradient.addColorStop(0.5, `rgba(255, 0, 102, ${pulse})`);
            vGradient.addColorStop(1, 'rgba(255, 0, 102, 0)');
            ctx.fillStyle = vGradient;
            ctx.fillRect(x - 15, 0, 30, this.canvas.height);
            
            // Center glow
            ctx.beginPath();
            ctx.arc(x, y, 30 * pulse, 0, Math.PI * 2);
            const centerGradient = ctx.createRadialGradient(x, y, 0, x, y, 30);
            centerGradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
            centerGradient.addColorStop(0.5, 'rgba(255, 0, 102, 0.5)');
            centerGradient.addColorStop(1, 'rgba(255, 0, 102, 0)');
            ctx.fillStyle = centerGradient;
            ctx.fill();
            
            ctx.restore();
        }
        
        // Draw chain lightning effects
        for (const effect of this.chainEffects) {
            const progress = effect.progress;
            const alpha = 1 - progress;
            
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = '#00ffff';
            ctx.lineWidth = 3 * (1 - progress * 0.5);
            ctx.shadowColor = '#00ffff';
            ctx.shadowBlur = 10;
            
            // Draw jagged lightning line
            ctx.beginPath();
            ctx.moveTo(effect.x1, effect.y1);
            
            const segments = 5;
            const dx = (effect.x2 - effect.x1) / segments;
            const dy = (effect.y2 - effect.y1) / segments;
            
            for (let i = 1; i < segments; i++) {
                const jitterX = (Math.random() - 0.5) * 30;
                const jitterY = (Math.random() - 0.5) * 30;
                ctx.lineTo(effect.x1 + dx * i + jitterX, effect.y1 + dy * i + jitterY);
            }
            
            ctx.lineTo(effect.x2, effect.y2);
            ctx.stroke();
            
            ctx.restore();
        }
        
        // Draw nuke effect
        if (this.nukeEffect) {
            const progress = this.nukeEffect.progress;
            const alpha = 1 - progress;
            const maxRadius = Math.max(this.canvas.width, this.canvas.height);
            const radius = maxRadius * progress;
            
            ctx.save();
            
            // Flash
            if (progress < 0.2) {
                ctx.fillStyle = `rgba(255, 255, 255, ${(0.2 - progress) * 5})`;
                ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            }
            
            // Expanding shockwave
            ctx.beginPath();
            ctx.arc(this.nukeEffect.x, this.nukeEffect.y, radius, 0, Math.PI * 2);
            const gradient = ctx.createRadialGradient(
                this.nukeEffect.x, this.nukeEffect.y, radius * 0.8,
                this.nukeEffect.x, this.nukeEffect.y, radius
            );
            gradient.addColorStop(0, 'rgba(255, 100, 0, 0)');
            gradient.addColorStop(0.5, `rgba(255, 50, 0, ${alpha * 0.5})`);
            gradient.addColorStop(1, `rgba(255, 0, 0, ${alpha * 0.8})`);
            ctx.fillStyle = gradient;
            ctx.fill();
            
            // Inner fireball
            if (progress < 0.5) {
                const fireRadius = maxRadius * 0.3 * (1 - progress * 2);
                ctx.beginPath();
                ctx.arc(this.nukeEffect.x, this.nukeEffect.y, fireRadius, 0, Math.PI * 2);
                const fireGradient = ctx.createRadialGradient(
                    this.nukeEffect.x, this.nukeEffect.y, 0,
                    this.nukeEffect.x, this.nukeEffect.y, fireRadius
                );
                fireGradient.addColorStop(0, 'rgba(255, 255, 200, 1)');
                fireGradient.addColorStop(0.3, 'rgba(255, 200, 50, 0.8)');
                fireGradient.addColorStop(0.6, 'rgba(255, 100, 0, 0.5)');
                fireGradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
                ctx.fillStyle = fireGradient;
                ctx.fill();
            }
            
            ctx.restore();
        }
        
        // Draw shield indicator around crosshair
        if (this.shieldActive) {
            const x = this.crosshairX;
            const y = this.crosshairY;
            const pulse = Math.sin(Date.now() / 200) * 0.2 + 0.8;
            
            ctx.save();
            ctx.globalAlpha = 0.4 * pulse;
            
            // Shield bubble
            ctx.beginPath();
            ctx.arc(x, y, 50, 0, Math.PI * 2);
            const shieldGradient = ctx.createRadialGradient(x, y, 30, x, y, 50);
            shieldGradient.addColorStop(0, 'rgba(68, 136, 255, 0)');
            shieldGradient.addColorStop(0.7, 'rgba(68, 136, 255, 0.3)');
            shieldGradient.addColorStop(1, 'rgba(68, 136, 255, 0.6)');
            ctx.fillStyle = shieldGradient;
            ctx.fill();
            
            ctx.strokeStyle = `rgba(68, 136, 255, ${pulse})`;
            ctx.lineWidth = 2;
            ctx.stroke();
            
            ctx.restore();
        }
        
        // Draw time slow overlay
        if (this.timeSlowActive) {
            ctx.save();
            ctx.fillStyle = 'rgba(170, 102, 255, 0.05)';
            ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            
            // Vignette effect
            const vignette = ctx.createRadialGradient(
                this.canvas.width / 2, this.canvas.height / 2, 0,
                this.canvas.width / 2, this.canvas.height / 2, Math.max(this.canvas.width, this.canvas.height) / 2
            );
            vignette.addColorStop(0, 'rgba(170, 102, 255, 0)');
            vignette.addColorStop(0.7, 'rgba(170, 102, 255, 0)');
            vignette.addColorStop(1, 'rgba(170, 102, 255, 0.15)');
            ctx.fillStyle = vignette;
            ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            
            ctx.restore();
        }
    }

    /**
     * Get current score
     */
    getScore() {
        return this.score;
    }
}
