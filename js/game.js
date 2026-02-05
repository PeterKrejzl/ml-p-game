/**
 * Game - Main game loop and state management
 * Supports 1 or 2 players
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
        
        // Player config (set before start)
        this.playerCount = 1;
        this.playerColors = [
            { color: '#00ffff', glow: 'rgba(0,255,255,0.3)', activeGlow: 'rgba(0,255,255,0.7)' },
            { color: '#ff00ff', glow: 'rgba(255,0,255,0.3)', activeGlow: 'rgba(255,0,255,0.7)' }
        ];
        this.playerNames = ['Player 1', 'Player 2'];
        this.players = [];
        
        // Shared game state
        this.maxAmmo = this.config.game.initialAmmo || 50;
        this.crosshairSmoothing = this.config.movement.crosshairSmoothing || 0.3;
        this.shootCooldownTime = this.config.game.shootCooldownMs || 300;
        this.comboTimeout = this.config.game.comboTimeoutMs || 2000;
        this.ammoPowerUpValue = this.config.powerups?.ammo?.value || 5;
        this.baseHitRadius = 15;
        
        // Targets (shared)
        this.targets = [];
        this.spawnTimer = 0;
        this.spawnInterval = this.config.spawning.initialIntervalMs || 1500;
        this.minSpawnInterval = this.config.spawning.minIntervalMs || 500;
        this.difficultyTimer = 0;
        
        // Shared power-up config
        const shotgunConfig = this.config.powerups?.shotgun || {};
        this.shotgunDuration = shotgunConfig.durationMs || 20000;
        this.shotgunHitRadius = shotgunConfig.hitRadius || 50;
        const grenadeConfig = this.config.powerups?.grenade || {};
        this.grenadeDuration = grenadeConfig.durationMs || 15000;
        this.grenadeFireInterval = grenadeConfig.fireIntervalMs || 1000;
        this.grenadeExplosionRadius = grenadeConfig.explosionRadius || 100;
        const machinegunConfig = this.config.powerups?.machinegun || {};
        this.machineGunDuration = machinegunConfig.durationMs || 15000;
        this.machineGunFireInterval = machinegunConfig.fireIntervalMs || 100;
        const laserConfig = this.config.powerups?.laser || {};
        this.laserDuration = laserConfig.durationMs || 10000;
        const chainConfig = this.config.powerups?.chain || {};
        this.chainLightningDuration = chainConfig.durationMs || 10000;
        this.chainLightningRadius = chainConfig.chainRadius || 150;
        this.chainLightningMaxChains = chainConfig.maxChains || 3;
        const shieldConfig = this.config.powerups?.shield || {};
        this.shieldDuration = shieldConfig.durationMs || 15000;
        const timeSlowConfig = this.config.powerups?.timeslow || {};
        this.timeSlowDuration = timeSlowConfig.durationMs || 10000;
        this.timeSlowFactor = timeSlowConfig.slowFactor || 0.5;
        
        // Shared timed power-ups (time slow affects all)
        this.timeSlowActive = false;
        this.timeSlowTimer = 0;
        
        // Visual effects (shared)
        this.hitEffects = [];
        this.shootEffects = [];
        this.powerUpEffects = [];
        this.explosionEffects = [];
        this.chainEffects = [];
        this.nukeEffect = null;
        
        // Hand tracker reference
        this.handTracker = null;
        
        // Timing
        this.lastTime = 0;
        this.deltaTime = 0;
        
        // UI elements
        this.powerUpIndicator = document.getElementById('powerup-indicator');
        
        // Game over callback: (totalScore, players) => {}
        this.onGameOver = null;
    }

    /**
     * Create a player state object
     */
    _createPlayer(index) {
        return {
            index: index,
            name: this.playerNames[index] || `Player ${index + 1}`,
            color: this.playerColors[index].color,
            glowColor: this.playerColors[index].glow,
            activeGlowColor: this.playerColors[index].activeGlow,
            crosshairX: this.canvas.width / (this.playerCount + 1) * (index + 1),
            crosshairY: this.canvas.height / 2,
            crosshairTargetX: this.canvas.width / (this.playerCount + 1) * (index + 1),
            crosshairTargetY: this.canvas.height / 2,
            score: 0,
            ammo: this.maxAmmo,
            combo: 1,
            comboTimer: 0,
            canShoot: true,
            shootCooldown: 0,
            hitRadius: this.baseHitRadius,
            alive: true, // Still has ammo
            // Per-player power-ups
            shotgunActive: false, shotgunTimer: 0,
            grenadeActive: false, grenadeTimer: 0, grenadeFireTimer: 0,
            machineGunActive: false, machineGunTimer: 0, machineGunFireTimer: 0,
            laserActive: false, laserTimer: 0, laserDamageTimer: 0,
            chainLightningActive: false, chainLightningTimer: 0,
            shieldActive: false, shieldTimer: 0
        };
    }

    // ==================== CONFIG ====================

    loadConfig() {
        const defaultConfig = {
            game: { initialAmmo: 50, shootCooldownMs: 300, comboTimeoutMs: 2000, maxCombo: 10 },
            spawning: { initialIntervalMs: 1500, minIntervalMs: 500 },
            movement: { crosshairSmoothing: 0.3 },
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
                this.config = this.deepMerge(defaultConfig, JSON.parse(saved));
            } else {
                this.config = defaultConfig;
            }
        } catch (e) {
            this.config = defaultConfig;
        }
    }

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

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    setHandTracker(tracker) {
        this.handTracker = tracker;
    }

    /**
     * Configure multiplayer settings before calling start()
     */
    setMultiplayer(playerCount, names) {
        this.playerCount = playerCount;
        if (names) {
            this.playerNames = names;
        }
    }

    // ==================== GAME LIFECYCLE ====================

    start() {
        this.isRunning = true;
        
        // Create players
        this.players = [];
        for (let i = 0; i < this.playerCount; i++) {
            this.players.push(this._createPlayer(i));
        }
        
        // Reset shared state
        this.targets = [];
        this.hitEffects = [];
        this.shootEffects = [];
        this.powerUpEffects = [];
        this.explosionEffects = [];
        this.chainEffects = [];
        this.nukeEffect = null;
        this.timeSlowActive = false;
        this.timeSlowTimer = 0;
        this.spawnTimer = 0;
        this.spawnInterval = this.config.spawning.initialIntervalMs || 1500;
        this.difficultyTimer = 0;
        this.lastTime = performance.now();
        
        this.hidePowerUpIndicator();
        this.updateUI();
        this.gameLoop();
    }

    stop() {
        this.isRunning = false;
    }

    togglePause() {
        this.isPaused = !this.isPaused;
        if (!this.isPaused) {
            this.lastTime = performance.now();
            this.gameLoop();
        }
    }

    // ==================== GAME LOOP ====================

    gameLoop() {
        if (!this.isRunning || this.isPaused) return;
        
        const currentTime = performance.now();
        this.deltaTime = Math.min((currentTime - this.lastTime) / 1000, 0.1);
        this.lastTime = currentTime;
        
        this.update();
        this.render();
        
        requestAnimationFrame(() => this.gameLoop());
    }

    update() {
        // Update each player's crosshair from hand tracker
        for (let i = 0; i < this.players.length; i++) {
            const p = this.players[i];
            if (this.handTracker && this.handTracker.isPlayerHandDetected(i)) {
                const pos = this.handTracker.getPlayerPositionCanvas(i, this.canvas.width, this.canvas.height);
                p.crosshairTargetX = pos.x;
                p.crosshairTargetY = pos.y;
            }
            p.crosshairX = Utils.lerp(p.crosshairX, p.crosshairTargetX, this.crosshairSmoothing);
            p.crosshairY = Utils.lerp(p.crosshairY, p.crosshairTargetY, this.crosshairSmoothing);
        }
        
        // Update per-player power-ups and shooting
        for (let i = 0; i < this.players.length; i++) {
            this.updatePlayerPowerUps(i);
            this.updatePlayerShooting(i);
            this.updatePlayerCombo(i);
        }
        
        // Shared updates
        this.updateTimeSlow();
        this.updateSpawning();
        this.updateTargets();
        this.updateEffects();
        
        // Draw hand preview
        if (this.handTracker && this.previewCanvas) {
            this.handTracker.drawHandPreview(this.previewCanvas);
        }
    }

    // ==================== PER-PLAYER SHOOTING ====================

    updatePlayerShooting(playerIdx) {
        const p = this.players[playerIdx];
        if (!p.alive) return;
        
        // Update cooldown
        if (p.shootCooldown > 0) {
            p.shootCooldown -= this.deltaTime * 1000;
            p.canShoot = p.shootCooldown <= 0;
        }
        
        // Check for pinch gesture
        if (this.handTracker && this.handTracker.didPlayerPinch(playerIdx) && p.canShoot) {
            this.shootForPlayer(playerIdx);
        }
    }

    shootForPlayer(playerIdx) {
        const p = this.players[playerIdx];
        if (p.ammo <= 0) return;
        
        p.canShoot = false;
        p.shootCooldown = this.shootCooldownTime;
        
        soundManager.playFire();
        
        this.shootEffects.push({
            x: p.crosshairX, y: p.crosshairY,
            progress: 0, radius: p.hitRadius, color: p.color
        });
        
        let hitSomething = false;
        let firstHitTarget = null;
        
        for (let i = this.targets.length - 1; i >= 0; i--) {
            const target = this.targets[i];
            
            if (target.checkHit(p.crosshairX, p.crosshairY, p.hitRadius)) {
                hitSomething = true;
                
                if (target.isPowerUp) {
                    this.applyPowerUp(target, playerIdx);
                    target.hit();
                } else {
                    const points = target.hit() * p.combo;
                    p.score += points;
                    
                    this.hitEffects.push({
                        x: target.x, y: target.y,
                        color: target.color, points: points, progress: 0
                    });
                    
                    if (!firstHitTarget) firstHitTarget = target;
                }
                
                soundManager.playHit();
                p.comboTimer = this.comboTimeout;
                
                if (!p.shotgunActive) break;
            }
        }
        
        // Chain lightning
        if (p.chainLightningActive && firstHitTarget) {
            this.triggerChainLightning(firstHitTarget, playerIdx);
        }
        
        // Use ammo (shield prevents ammo loss on miss)
        if (hitSomething || !p.shieldActive) {
            p.ammo--;
        }
        
        if (hitSomething) {
            p.combo = Math.min(p.combo + 1, 10);
        } else {
            p.combo = 1;
        }
        
        this.updateUI();
        
        // Check if player is out of ammo
        if (p.ammo <= 0) {
            p.alive = false;
            this.checkGameOver();
        }
    }

    checkGameOver() {
        const allDead = this.players.every(p => !p.alive);
        if (allDead) {
            this.isRunning = false;
            const totalScore = this.players.reduce((sum, p) => sum + p.score, 0);
            if (this.onGameOver) {
                this.onGameOver(totalScore, this.players);
            }
        }
    }

    // ==================== POWER-UPS ====================

    applyPowerUp(target, playerIdx) {
        const p = this.players[playerIdx];
        const powerUpType = target.powerUpType;
        
        soundManager.playPowerUp();
        
        this.powerUpEffects.push({
            x: target.x, y: target.y,
            color: target.color, text: target.powerUpConfig.description, progress: 0
        });
        
        switch (powerUpType) {
            case 'ammo':
                p.ammo += this.ammoPowerUpValue;
                if (!p.alive) { p.alive = true; } // Revive if got ammo
                break;
            case 'shotgun':
                p.shotgunActive = true;
                p.shotgunTimer = this.shotgunDuration;
                p.hitRadius = this.shotgunHitRadius;
                this.showPowerUpIndicator('SHOTGUN', this.shotgunDuration / 1000);
                break;
            case 'grenade':
                p.grenadeActive = true;
                p.grenadeTimer = this.grenadeDuration;
                p.grenadeFireTimer = 0;
                this.showPowerUpIndicator('GRENADE', this.grenadeDuration / 1000);
                break;
            case 'machinegun':
                p.machineGunActive = true;
                p.machineGunTimer = this.machineGunDuration;
                p.machineGunFireTimer = 0;
                this.showPowerUpIndicator('MACHINE GUN', this.machineGunDuration / 1000);
                break;
            case 'laser':
                p.laserActive = true;
                p.laserTimer = this.laserDuration;
                p.laserDamageTimer = 0;
                this.showPowerUpIndicator('LASER', this.laserDuration / 1000);
                break;
            case 'chain':
                p.chainLightningActive = true;
                p.chainLightningTimer = this.chainLightningDuration;
                this.showPowerUpIndicator('CHAIN', this.chainLightningDuration / 1000);
                break;
            case 'nuke':
                this.activateNuke(playerIdx);
                break;
            case 'shield':
                p.shieldActive = true;
                p.shieldTimer = this.shieldDuration;
                this.showPowerUpIndicator('SHIELD', this.shieldDuration / 1000);
                break;
            case 'timeslow':
                this.timeSlowActive = true;
                this.timeSlowTimer = this.timeSlowDuration;
                this.showPowerUpIndicator('SLOW-MO', this.timeSlowDuration / 1000);
                break;
        }
    }

    updatePlayerPowerUps(playerIdx) {
        const p = this.players[playerIdx];
        if (!p.alive) return;
        const dt = this.deltaTime * 1000;
        
        // Shotgun
        if (p.shotgunActive) {
            p.shotgunTimer -= dt;
            if (p.shotgunTimer <= 0) {
                p.shotgunActive = false;
                p.hitRadius = this.baseHitRadius;
                this.hidePowerUpIndicator();
            }
        }
        
        // Grenade
        if (p.grenadeActive) {
            p.grenadeTimer -= dt;
            p.grenadeFireTimer -= dt;
            if (p.grenadeFireTimer <= 0) {
                this.fireGrenade(playerIdx);
                p.grenadeFireTimer = this.grenadeFireInterval;
            }
            if (p.grenadeTimer <= 0) {
                p.grenadeActive = false;
                this.hidePowerUpIndicator();
            }
        }
        
        // Machine gun
        if (p.machineGunActive) {
            p.machineGunTimer -= dt;
            p.machineGunFireTimer -= dt;
            if (p.machineGunFireTimer <= 0) {
                this.fireMachineGun(playerIdx);
                p.machineGunFireTimer = this.machineGunFireInterval;
            }
            if (p.machineGunTimer <= 0) {
                p.machineGunActive = false;
                this.hidePowerUpIndicator();
            }
        }
        
        // Laser
        if (p.laserActive) {
            p.laserTimer -= dt;
            p.laserDamageTimer -= dt;
            if (p.laserDamageTimer <= 0) {
                this.fireLaser(playerIdx);
                p.laserDamageTimer = 100;
            }
            if (p.laserTimer <= 0) {
                p.laserActive = false;
                this.hidePowerUpIndicator();
            }
        }
        
        // Chain lightning
        if (p.chainLightningActive) {
            p.chainLightningTimer -= dt;
            if (p.chainLightningTimer <= 0) {
                p.chainLightningActive = false;
                this.hidePowerUpIndicator();
            }
        }
        
        // Shield
        if (p.shieldActive) {
            p.shieldTimer -= dt;
            if (p.shieldTimer <= 0) {
                p.shieldActive = false;
                this.hidePowerUpIndicator();
            }
        }
    }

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
        // Update chain effects
        for (let i = this.chainEffects.length - 1; i >= 0; i--) {
            this.chainEffects[i].progress += this.deltaTime * 4;
            if (this.chainEffects[i].progress >= 1) this.chainEffects.splice(i, 1);
        }
    }

    getTimeScale() {
        return this.timeSlowActive ? this.timeSlowFactor : 1.0;
    }

    fireGrenade(playerIdx) {
        const p = this.players[playerIdx];
        const margin = 100;
        const x = Utils.random(margin, this.canvas.width - margin);
        const y = Utils.random(margin, this.canvas.height - margin);
        
        soundManager.playHit();
        this.explosionEffects.push({ x, y, radius: this.grenadeExplosionRadius, progress: 0 });
        
        for (let i = this.targets.length - 1; i >= 0; i--) {
            const target = this.targets[i];
            if (target.isAlive && target.checkHit(x, y, this.grenadeExplosionRadius)) {
                if (!target.isPowerUp) {
                    const points = target.hit() * p.combo;
                    p.score += points;
                    this.hitEffects.push({ x: target.x, y: target.y, color: target.color, points, progress: 0 });
                } else {
                    target.hit();
                }
            }
        }
        this.updateUI();
    }

    fireMachineGun(playerIdx) {
        const p = this.players[playerIdx];
        soundManager.playFire();
        this.shootEffects.push({ x: p.crosshairX, y: p.crosshairY, progress: 0, radius: 20, color: p.color });
        
        for (let i = this.targets.length - 1; i >= 0; i--) {
            const target = this.targets[i];
            if (target.checkHit(p.crosshairX, p.crosshairY, p.hitRadius)) {
                if (target.isPowerUp) {
                    this.applyPowerUp(target, playerIdx);
                    target.hit();
                } else {
                    const points = target.hit() * p.combo;
                    p.score += points;
                    soundManager.playHit();
                    this.hitEffects.push({ x: target.x, y: target.y, color: target.color, points, progress: 0 });
                }
                p.combo = Math.min(p.combo + 1, 10);
                break;
            }
        }
        this.updateUI();
    }

    fireLaser(playerIdx) {
        const p = this.players[playerIdx];
        const x = p.crosshairX;
        const y = p.crosshairY;
        
        for (let i = this.targets.length - 1; i >= 0; i--) {
            const target = this.targets[i];
            const hitH = Math.abs(target.y - y) < target.radius + 10;
            const hitV = Math.abs(target.x - x) < target.radius + 10;
            if (target.isAlive && (hitH || hitV)) {
                if (target.isPowerUp) {
                    this.applyPowerUp(target, playerIdx);
                    target.hit();
                } else {
                    const points = target.hit() * p.combo;
                    p.score += points;
                    this.hitEffects.push({ x: target.x, y: target.y, color: '#ff0066', points, progress: 0 });
                    soundManager.playHit();
                }
                p.combo = Math.min(p.combo + 1, 10);
            }
        }
        this.updateUI();
    }

    triggerChainLightning(sourceTarget, playerIdx) {
        const p = this.players[playerIdx];
        const chained = [sourceTarget];
        let current = sourceTarget;
        
        for (let chain = 0; chain < this.chainLightningMaxChains; chain++) {
            let nearest = null;
            let nearestDist = this.chainLightningRadius;
            
            for (const target of this.targets) {
                if (!target.isAlive || chained.includes(target) || target.isPowerUp) continue;
                const dist = Utils.distance(current.x, current.y, target.x, target.y);
                if (dist < nearestDist) {
                    nearestDist = dist;
                    nearest = target;
                }
            }
            
            if (nearest) {
                this.chainEffects.push({ x1: current.x, y1: current.y, x2: nearest.x, y2: nearest.y, progress: 0 });
                const points = nearest.hit() * p.combo;
                p.score += points;
                this.hitEffects.push({ x: nearest.x, y: nearest.y, color: '#00ffff', points, progress: 0 });
                soundManager.playHit();
                chained.push(nearest);
                current = nearest;
                p.combo = Math.min(p.combo + 1, 10);
            } else break;
        }
        this.updateUI();
    }

    activateNuke(playerIdx) {
        const p = this.players[playerIdx];
        this.nukeEffect = { progress: 0, x: this.canvas.width / 2, y: this.canvas.height / 2 };
        soundManager.playHit();
        
        let totalPoints = 0;
        for (const target of this.targets) {
            if (target.isAlive && !target.isPowerUp) {
                const points = target.hit() * p.combo;
                totalPoints += points;
                p.combo = Math.min(p.combo + 1, 10);
            }
        }
        p.score += totalPoints;
        
        if (totalPoints > 0) {
            this.powerUpEffects.push({
                x: this.canvas.width / 2, y: this.canvas.height / 2,
                color: '#ff0000', text: `NUKE! +${totalPoints}`, progress: 0
            });
        }
        this.updateUI();
    }

    showPowerUpIndicator(name, seconds) {
        if (this.powerUpIndicator) {
            this.powerUpIndicator.textContent = `${name}: ${seconds}s`;
            this.powerUpIndicator.classList.remove('hidden');
        }
    }

    hidePowerUpIndicator() {
        if (this.powerUpIndicator) {
            this.powerUpIndicator.classList.add('hidden');
        }
    }

    updatePlayerCombo(playerIdx) {
        const p = this.players[playerIdx];
        if (p.combo > 1) {
            p.comboTimer -= this.deltaTime * 1000;
            if (p.comboTimer <= 0) {
                p.combo = 1;
                this.updateUI();
            }
        }
    }

    // ==================== SPAWNING & TARGETS ====================

    updateSpawning() {
        this.spawnTimer += this.deltaTime * 1000;
        this.difficultyTimer += this.deltaTime * 1000;
        
        if (this.difficultyTimer > 10000) {
            this.spawnInterval = Math.max(this.minSpawnInterval, this.spawnInterval - 100);
            this.difficultyTimer = 0;
        }
        
        if (this.spawnTimer >= this.spawnInterval) {
            this.targets.push(new Target(this.canvas.width, this.canvas.height));
            this.spawnTimer = 0;
        }
    }

    updateTargets() {
        const timeScale = this.getTimeScale();
        for (let i = this.targets.length - 1; i >= 0; i--) {
            this.targets[i].update(this.deltaTime * timeScale);
            if (this.targets[i].isOutOfBounds() || this.targets[i].isHitAnimationComplete()) {
                this.targets.splice(i, 1);
            }
        }
    }

    updateEffects() {
        const remove = (arr, speed) => {
            for (let i = arr.length - 1; i >= 0; i--) {
                arr[i].progress += this.deltaTime * speed;
                if (arr[i].progress >= 1) arr.splice(i, 1);
            }
        };
        remove(this.hitEffects, 3);
        remove(this.shootEffects, 5);
        remove(this.powerUpEffects, 2);
        remove(this.explosionEffects, 2);
        
        if (this.nukeEffect) {
            this.nukeEffect.progress += this.deltaTime * 1.5;
            if (this.nukeEffect.progress >= 1) this.nukeEffect = null;
        }
    }

    // ==================== UI ====================

    updateUI() {
        if (this.playerCount === 1) {
            const p = this.players[0];
            const scoreEl = document.getElementById('score');
            const ammoEl = document.getElementById('ammo');
            if (scoreEl) scoreEl.textContent = p ? p.score : 0;
            if (ammoEl) {
                ammoEl.textContent = p ? p.ammo : 0;
                if (p && p.ammo <= 10) {
                    ammoEl.style.color = '#7c2df0';
                } else {
                    ammoEl.style.color = '#42C9F2';
                }
            }
        } else {
            for (let i = 0; i < this.players.length; i++) {
                const p = this.players[i];
                const scoreEl = document.getElementById(`p${i + 1}-score`);
                const ammoEl = document.getElementById(`p${i + 1}-ammo`);
                const nameEl = document.getElementById(`p${i + 1}-stat-name`);
                if (scoreEl) scoreEl.textContent = p.score;
                if (ammoEl) ammoEl.textContent = p.alive ? `[${p.ammo}]` : '[OUT]';
                if (nameEl) nameEl.textContent = p.name;
            }
        }
    }

    // ==================== RENDERING ====================

    render() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.drawBackground();
        
        for (const target of this.targets) {
            target.draw(ctx);
        }
        
        this.drawEffects();
        
        // Draw crosshairs for all players
        for (let i = 0; i < this.players.length; i++) {
            this.drawPlayerCrosshair(i);
        }
    }

    drawBackground() {
        // Handled by backgroundManager.js
    }

    drawPlayerCrosshair(playerIdx) {
        const p = this.players[playerIdx];
        const ctx = this.ctx;
        const x = p.crosshairX;
        const y = p.crosshairY;
        const baseSize = 25;
        const size = p.shotgunActive ? 45 : baseSize;
        const isPinching = this.handTracker && this.handTracker.isPlayerPinching(playerIdx);
        
        // Determine color (power-up overrides player color)
        let crosshairColor = p.color;
        let glowColor = p.glowColor;
        let activeGlowColor = p.activeGlowColor;
        
        if (p.shotgunActive) {
            crosshairColor = '#f6d84e';
            glowColor = 'rgba(246, 216, 78, 0.5)';
            activeGlowColor = 'rgba(246, 216, 78, 0.8)';
        } else if (p.grenadeActive) {
            crosshairColor = '#ff6b35';
        } else if (p.machineGunActive) {
            crosshairColor = '#00ff88';
        } else if (p.laserActive) {
            crosshairColor = '#ff0066';
        } else if (p.chainLightningActive) {
            crosshairColor = '#00ffff';
        } else if (p.shieldActive) {
            crosshairColor = '#4488ff';
        }
        
        ctx.save();
        
        // Dim crosshair if player is out of ammo
        if (!p.alive) {
            ctx.globalAlpha = 0.25;
        }
        
        // Shotgun hit area
        if (p.shotgunActive) {
            ctx.beginPath();
            ctx.arc(x, y, p.hitRadius, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(246, 216, 78, 0.1)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(246, 216, 78, 0.4)';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        
        // Machine gun pulsing circle
        if (p.machineGunActive) {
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
        ctx.strokeStyle = crosshairColor;
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.moveTo(x - size, y);
        ctx.lineTo(x - size / 3, y);
        ctx.moveTo(x + size / 3, y);
        ctx.lineTo(x + size, y);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(x, y - size);
        ctx.lineTo(x, y - size / 3);
        ctx.moveTo(x, y + size / 3);
        ctx.lineTo(x, y + size);
        ctx.stroke();
        
        // Center dot
        const dotSize = p.shotgunActive ? 5 : (p.machineGunActive ? 4 : 3);
        ctx.beginPath();
        ctx.arc(x, y, dotSize, 0, Math.PI * 2);
        ctx.fillStyle = crosshairColor;
        ctx.fill();
        
        // Cooldown ring
        if (!p.canShoot) {
            const progress = p.shootCooldown / this.shootCooldownTime;
            ctx.beginPath();
            ctx.arc(x, y, size + 10, -Math.PI / 2, -Math.PI / 2 + (1 - progress) * Math.PI * 2);
            ctx.strokeStyle = 'rgba(102, 102, 255, 0.5)';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        
        // Player name label below crosshair
        ctx.font = '10px "Press Start 2P", monospace';
        ctx.fillStyle = p.color;
        ctx.textAlign = 'center';
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 5;
        ctx.fillText(p.name, x, y + size + 25);
        ctx.shadowBlur = 0;
        
        ctx.restore();
        
        // Shield bubble (drawn outside the alpha context)
        if (p.shieldActive && p.alive) {
            const pulse = Math.sin(Date.now() / 200) * 0.2 + 0.8;
            ctx.save();
            ctx.globalAlpha = 0.4 * pulse;
            ctx.beginPath();
            ctx.arc(x, y, 50, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(68, 136, 255, ${pulse})`;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
        }
    }

    drawEffects() {
        const ctx = this.ctx;
        
        // Shoot effects
        for (const e of this.shootEffects) {
            const alpha = 1 - e.progress;
            const r = (e.radius || 30) + e.progress * 20;
            ctx.save();
            ctx.globalAlpha = alpha * 0.5;
            ctx.beginPath();
            ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
            ctx.fillStyle = e.color || '#42C9F2';
            ctx.fill();
            ctx.restore();
        }
        
        // Hit effects
        for (const e of this.hitEffects) {
            ctx.save();
            ctx.globalAlpha = 1 - e.progress;
            ctx.beginPath();
            ctx.arc(e.x, e.y, 30 + e.progress * 50, 0, Math.PI * 2);
            ctx.strokeStyle = e.color;
            ctx.lineWidth = 3 * (1 - e.progress);
            ctx.stroke();
            ctx.restore();
        }
        
        // Power-up text effects
        for (const e of this.powerUpEffects) {
            const alpha = 1 - e.progress;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.font = 'bold 28px Arial';
            ctx.fillStyle = e.color;
            ctx.textAlign = 'center';
            ctx.fillText(e.text, e.x, e.y - 60 * e.progress);
            ctx.beginPath();
            ctx.arc(e.x, e.y, 40 + e.progress * 60, 0, Math.PI * 2);
            ctx.strokeStyle = e.color;
            ctx.lineWidth = 4 * (1 - e.progress);
            ctx.stroke();
            ctx.restore();
        }
        
        // Explosion effects (grenade)
        for (const e of this.explosionEffects) {
            const alpha = 1 - e.progress;
            ctx.save();
            ctx.beginPath();
            ctx.arc(e.x, e.y, e.radius * (0.5 + e.progress * 0.5), 0, Math.PI * 2);
            const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.radius);
            g.addColorStop(0, `rgba(255,200,100,${alpha * 0.8})`);
            g.addColorStop(0.3, `rgba(255,100,50,${alpha * 0.6})`);
            g.addColorStop(0.6, `rgba(200,50,50,${alpha * 0.4})`);
            g.addColorStop(1, 'rgba(100,20,20,0)');
            ctx.fillStyle = g;
            ctx.fill();
            ctx.beginPath();
            ctx.arc(e.x, e.y, e.radius * (1 + e.progress * 0.3), 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255,150,50,${alpha})`;
            ctx.lineWidth = 4 * (1 - e.progress);
            ctx.stroke();
            ctx.restore();
        }
        
        // Laser beams (per-player)
        for (const p of this.players) {
            if (p.laserActive && p.alive) {
                const x = p.crosshairX, y = p.crosshairY;
                const pulse = Math.sin(Date.now() / 30) * 0.3 + 0.7;
                ctx.save();
                ctx.globalAlpha = 0.8;
                const hG = ctx.createLinearGradient(0, y - 15, 0, y + 15);
                hG.addColorStop(0, 'rgba(255,0,102,0)');
                hG.addColorStop(0.5, `rgba(255,0,102,${pulse})`);
                hG.addColorStop(1, 'rgba(255,0,102,0)');
                ctx.fillStyle = hG;
                ctx.fillRect(0, y - 15, this.canvas.width, 30);
                const vG = ctx.createLinearGradient(x - 15, 0, x + 15, 0);
                vG.addColorStop(0, 'rgba(255,0,102,0)');
                vG.addColorStop(0.5, `rgba(255,0,102,${pulse})`);
                vG.addColorStop(1, 'rgba(255,0,102,0)');
                ctx.fillStyle = vG;
                ctx.fillRect(x - 15, 0, 30, this.canvas.height);
                ctx.restore();
            }
        }
        
        // Chain lightning
        for (const e of this.chainEffects) {
            const alpha = 1 - e.progress;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = '#00ffff';
            ctx.lineWidth = 3 * (1 - e.progress * 0.5);
            ctx.shadowColor = '#00ffff';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.moveTo(e.x1, e.y1);
            const segs = 5;
            const dx = (e.x2 - e.x1) / segs, dy = (e.y2 - e.y1) / segs;
            for (let i = 1; i < segs; i++) {
                ctx.lineTo(e.x1 + dx * i + (Math.random() - 0.5) * 30, e.y1 + dy * i + (Math.random() - 0.5) * 30);
            }
            ctx.lineTo(e.x2, e.y2);
            ctx.stroke();
            ctx.restore();
        }
        
        // Nuke
        if (this.nukeEffect) {
            const prog = this.nukeEffect.progress;
            const alpha = 1 - prog;
            const maxR = Math.max(this.canvas.width, this.canvas.height);
            ctx.save();
            if (prog < 0.2) {
                ctx.fillStyle = `rgba(255,255,255,${(0.2 - prog) * 5})`;
                ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            }
            ctx.beginPath();
            ctx.arc(this.nukeEffect.x, this.nukeEffect.y, maxR * prog, 0, Math.PI * 2);
            const g = ctx.createRadialGradient(this.nukeEffect.x, this.nukeEffect.y, maxR * prog * 0.8, this.nukeEffect.x, this.nukeEffect.y, maxR * prog);
            g.addColorStop(0, 'rgba(255,100,0,0)');
            g.addColorStop(0.5, `rgba(255,50,0,${alpha * 0.5})`);
            g.addColorStop(1, `rgba(255,0,0,${alpha * 0.8})`);
            ctx.fillStyle = g;
            ctx.fill();
            ctx.restore();
        }
        
        // Time slow overlay
        if (this.timeSlowActive) {
            ctx.save();
            ctx.fillStyle = 'rgba(170,102,255,0.05)';
            ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            ctx.restore();
        }
    }

    // ==================== LEGACY COMPAT ====================

    // For mouse testing in single player
    get crosshairTargetX() { return this.players[0]?.crosshairTargetX || 0; }
    set crosshairTargetX(v) { if (this.players[0]) this.players[0].crosshairTargetX = v; }
    get crosshairTargetY() { return this.players[0]?.crosshairTargetY || 0; }
    set crosshairTargetY(v) { if (this.players[0]) this.players[0].crosshairTargetY = v; }
    get canShoot() { return this.players[0]?.canShoot || false; }
    get score() { return this.players.reduce((s, p) => s + p.score, 0); }

    shoot() {
        if (this.players.length > 0) this.shootForPlayer(0);
    }

    getScore() {
        return this.players.reduce((s, p) => s + p.score, 0);
    }
}
