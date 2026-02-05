/**
 * Hand Tracker - MediaPipe integration for finger tracking and gesture detection
 * Supports 1 or 2 hands for single/multiplayer modes
 */

class HandTracker {
    constructor() {
        this.hands = null;
        this.camera = null;
        this.isReady = false;
        this.onReady = null;
        this.onResults = null;
        this.maxHands = 1;
        
        // Pinch detection settings
        this.pinchThreshold = 0.06;
        this.pinchReleaseThreshold = 0.08;
        
        // Smoothing
        this.smoothingFactor = 0.3;
        
        // Per-hand state array (supports up to 2 hands)
        this.handStates = [
            this._createHandState(),
            this._createHandState()
        ];
        
        // Legacy single-hand compat
        this.handDetected = false;
    }

    /**
     * Create a default hand state object
     */
    _createHandState() {
        return {
            fingerPosition: { x: 0.5, y: 0.5 },
            lastFingerPosition: { x: 0.5, y: 0.5 },
            isPinching: false,
            wasPinching: false,
            pinchTriggered: false,
            handDetected: false
        };
    }

    /**
     * Initialize MediaPipe Hands
     * @param {HTMLVideoElement} videoElement
     * @param {number} maxHands - 1 for single player, 2 for multiplayer
     */
    async initialize(videoElement, maxHands = 1) {
        this.videoElement = videoElement;
        this.maxHands = maxHands;
        
        // Create MediaPipe Hands instance
        this.hands = new Hands({
            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`;
            }
        });

        // Configure hand tracking
        this.hands.setOptions({
            maxNumHands: this.maxHands,
            modelComplexity: 1,
            minDetectionConfidence: 0.7,
            minTrackingConfidence: 0.5
        });

        // Set up results callback
        this.hands.onResults((results) => this.processResults(results));

        // Initialize camera
        this.camera = new Camera(videoElement, {
            onFrame: async () => {
                await this.hands.send({ image: videoElement });
            },
            width: 640,
            height: 480
        });

        // Start camera
        await this.camera.start();
        
        this.isReady = true;
        if (this.onReady) {
            this.onReady();
        }
    }

    /**
     * Reconfigure for a different number of hands (without re-initializing camera)
     */
    async setMaxHands(maxHands) {
        this.maxHands = maxHands;
        if (this.hands) {
            this.hands.setOptions({
                maxNumHands: this.maxHands,
                modelComplexity: 1,
                minDetectionConfidence: 0.7,
                minTrackingConfidence: 0.5
            });
        }
        // Reset hand states
        this.handStates = [this._createHandState(), this._createHandState()];
    }

    /**
     * Process hand tracking results from MediaPipe
     */
    processResults(results) {
        // Store raw results for camera preview
        this.lastResults = results;
        
        const detectedHands = results.multiHandLandmarks || [];
        const numHands = detectedHands.length;
        
        if (numHands === 0) {
            // No hands detected
            for (let i = 0; i < 2; i++) {
                this.handStates[i].handDetected = false;
                this.handStates[i].isPinching = false;
                this.handStates[i].pinchTriggered = false;
            }
            this.handDetected = false;
        } else {
            // Build array of hand data with raw X for sorting
            const handData = [];
            for (let i = 0; i < numHands; i++) {
                const landmarks = detectedHands[i];
                const indexTip = landmarks[8];
                const thumbTip = landmarks[4];
                
                handData.push({
                    landmarks,
                    indexTip,
                    thumbTip,
                    rawX: indexTip.x  // Raw (unmirrored) X for sorting
                });
            }
            
            // Sort by raw X position: lowest rawX = leftmost in camera = rightmost on screen (mirrored)
            // After mirroring: leftmost on screen has highest rawX, rightmost has lowest rawX
            // We want P1 = left on screen = highest rawX, P2 = right on screen = lowest rawX
            if (numHands >= 2) {
                handData.sort((a, b) => b.rawX - a.rawX); // Descending: P1 (left on screen) first
            }
            
            // Process each detected hand
            for (let i = 0; i < Math.min(numHands, 2); i++) {
                const hd = handData[i];
                const state = this.handStates[i];
                
                // Calculate mirrored position
                const rawX = 1 - hd.indexTip.x;
                const rawY = hd.indexTip.y;
                
                // Apply smoothing
                state.fingerPosition.x = Utils.lerp(
                    state.lastFingerPosition.x,
                    rawX,
                    this.smoothingFactor
                );
                state.fingerPosition.y = Utils.lerp(
                    state.lastFingerPosition.y,
                    rawY,
                    this.smoothingFactor
                );
                
                state.lastFingerPosition.x = state.fingerPosition.x;
                state.lastFingerPosition.y = state.fingerPosition.y;
                
                // Detect pinch gesture
                const pinchDistance = Utils.distance(
                    hd.thumbTip.x, hd.thumbTip.y,
                    hd.indexTip.x, hd.indexTip.y
                );
                
                state.wasPinching = state.isPinching;
                
                if (state.isPinching) {
                    state.isPinching = pinchDistance < this.pinchReleaseThreshold;
                } else {
                    state.isPinching = pinchDistance < this.pinchThreshold;
                }
                
                state.pinchTriggered = state.isPinching && !state.wasPinching;
                state.handDetected = true;
            }
            
            // Mark undetected hands
            for (let i = numHands; i < 2; i++) {
                this.handStates[i].handDetected = false;
                this.handStates[i].isPinching = false;
                this.handStates[i].pinchTriggered = false;
            }
            
            // Legacy compat
            this.handDetected = this.handStates[0].handDetected;
        }
        
        // Legacy single-hand state (maps to player 0)
        this.fingerPosition = this.handStates[0].fingerPosition;
        this.isPinching = this.handStates[0].isPinching;
        this.pinchTriggered = this.handStates[0].pinchTriggered;
        
        // Call external results handler
        if (this.onResults) {
            this.onResults({
                fingerPosition: this.handStates[0].fingerPosition,
                isPinching: this.handStates[0].isPinching,
                pinchTriggered: this.handStates[0].pinchTriggered,
                handDetected: this.handStates[0].handDetected,
                handStates: this.handStates,
                rawResults: results
            });
        }
    }

    // ==================== PER-PLAYER API ====================

    /**
     * Get number of currently detected hands
     */
    getHandCount() {
        let count = 0;
        for (let i = 0; i < 2; i++) {
            if (this.handStates[i].handDetected) count++;
        }
        return count;
    }

    /**
     * Get finger position for a specific player (0 or 1)
     */
    getPlayerPosition(playerIndex) {
        return { ...this.handStates[playerIndex].fingerPosition };
    }

    /**
     * Get finger position in canvas coordinates for a specific player
     */
    getPlayerPositionCanvas(playerIndex, canvasWidth, canvasHeight) {
        const pos = this.handStates[playerIndex].fingerPosition;
        return {
            x: pos.x * canvasWidth,
            y: pos.y * canvasHeight
        };
    }

    /**
     * Check if a specific player's pinch was just triggered
     */
    didPlayerPinch(playerIndex) {
        return this.handStates[playerIndex].pinchTriggered;
    }

    /**
     * Check if a specific player is currently pinching
     */
    isPlayerPinching(playerIndex) {
        return this.handStates[playerIndex].isPinching;
    }

    /**
     * Check if a specific player's hand is detected
     */
    isPlayerHandDetected(playerIndex) {
        return this.handStates[playerIndex].handDetected;
    }

    // ==================== LEGACY SINGLE-HAND API ====================

    getFingerPosition() {
        return { ...this.handStates[0].fingerPosition };
    }

    getFingerPositionCanvas(canvasWidth, canvasHeight) {
        return this.getPlayerPositionCanvas(0, canvasWidth, canvasHeight);
    }

    didPinch() {
        return this.handStates[0].pinchTriggered;
    }

    isPinchingNow() {
        return this.handStates[0].isPinching;
    }

    isHandDetected() {
        return this.handStates[0].handDetected;
    }

    // ==================== DRAWING ====================

    /**
     * Draw hand landmarks on a canvas (for preview)
     */
    drawHandPreview(canvas) {
        const ctx = canvas.getContext('2d');
        const results = this.lastResults;
        
        if (!results || !this.videoElement) return;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw video frame (mirrored)
        ctx.save();
        ctx.scale(-1, 1);
        ctx.drawImage(this.videoElement, -canvas.width, 0, canvas.width, canvas.height);
        ctx.restore();
        
        // Draw hand landmarks
        if (results.multiHandLandmarks) {
            const playerColors = ['#00ffff', '#ff00ff']; // P1 cyan, P2 magenta
            
            // Sort hands same way as processResults for consistent coloring
            const handData = results.multiHandLandmarks.map(lm => ({
                landmarks: lm,
                rawX: lm[8].x
            }));
            if (handData.length >= 2) {
                handData.sort((a, b) => b.rawX - a.rawX);
            }
            
            handData.forEach((hd, idx) => {
                const color = playerColors[idx] || '#00ff00';
                
                drawConnectors(ctx, hd.landmarks, HAND_CONNECTIONS, {
                    color: color,
                    lineWidth: 2
                });
                
                drawLandmarks(ctx, hd.landmarks, {
                    color: '#ffffff',
                    lineWidth: 1,
                    radius: 2
                });
                
                // Highlight index finger tip
                const indexTip = hd.landmarks[8];
                ctx.beginPath();
                ctx.arc(
                    (1 - indexTip.x) * canvas.width,
                    indexTip.y * canvas.height,
                    8, 0, Math.PI * 2
                );
                ctx.fillStyle = this.handStates[idx]?.isPinching ? '#FF0000' : color;
                ctx.fill();
            });
        }
    }

    /**
     * Stop hand tracking
     */
    stop() {
        if (this.camera) {
            this.camera.stop();
        }
    }
}
