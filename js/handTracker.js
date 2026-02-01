/**
 * Hand Tracker - MediaPipe integration for finger tracking and gesture detection
 */

class HandTracker {
    constructor() {
        this.hands = null;
        this.camera = null;
        this.isReady = false;
        this.onReady = null;
        this.onResults = null;
        
        // Hand tracking state
        this.fingerPosition = { x: 0, y: 0 };
        this.isPinching = false;
        this.wasPinching = false;
        this.pinchTriggered = false;
        this.handDetected = false;
        
        // Pinch detection settings
        this.pinchThreshold = 0.06; // Distance threshold for pinch detection
        this.pinchReleaseThreshold = 0.08; // Hysteresis for release
        
        // Smoothing
        this.smoothingFactor = 0.3;
        this.lastFingerPosition = { x: 0, y: 0 };
    }

    /**
     * Check if getUserMedia is available
     */
    static isGetUserMediaAvailable() {
        return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    }

    /**
     * Initialize MediaPipe Hands
     */
    async initialize(videoElement) {
        // #region agent log
        fetch('http://127.0.0.1:7245/ingest/3346a79b-3fc6-4c83-87b7-4667662e2177',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'handTracker.js:35',message:'initialize entry',data:{hasVideoElement:!!videoElement,protocol:window.location.protocol,isSecureContext:window.isSecureContext,hasGetUserMedia:HandTracker.isGetUserMediaAvailable()},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
        // #endregion
        
        // Check if getUserMedia is available before initializing Camera
        if (!HandTracker.isGetUserMediaAvailable()) {
            // #region agent log
            fetch('http://127.0.0.1:7245/ingest/3346a79b-3fc6-4c83-87b7-4667662e2177',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'handTracker.js:40',message:'getUserMedia not available, skipping Camera',data:{protocol:window.location.protocol,isSecureContext:window.isSecureContext},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
            // #endregion
            // getUserMedia not available (likely HTTP instead of HTTPS)
            // Skip camera initialization - game will use mouse/keyboard controls
            this.camera = null;
            this.isReady = false;
            throw new Error('getUserMedia not available. Camera access requires HTTPS or localhost. Game will use mouse/keyboard controls instead.');
        }
        
        this.videoElement = videoElement;
        
        // Create MediaPipe Hands instance
        this.hands = new Hands({
            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`;
            }
        });

        // Configure hand tracking
        this.hands.setOptions({
            maxNumHands: 1,
            modelComplexity: 1,
            minDetectionConfidence: 0.7,
            minTrackingConfidence: 0.5
        });

        // Set up results callback
        this.hands.onResults((results) => this.processResults(results));

        // #region agent log
        fetch('http://127.0.0.1:7245/ingest/3346a79b-3fc6-4c83-87b7-4667662e2177',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'handTracker.js:65',message:'before Camera instantiation',data:{hasMediaDevices:!!navigator.mediaDevices,getUserMediaExists:!!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
        // #endregion
        // Initialize camera
        try {
            // #region agent log
            fetch('http://127.0.0.1:7245/ingest/3346a79b-3fc6-4c83-87b7-4667662e2177',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'handTracker.js:68',message:'Camera new attempt',data:{},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
            // #endregion
            this.camera = new Camera(videoElement, {
                onFrame: async () => {
                    await this.hands.send({ image: videoElement });
                },
                width: 640,
                height: 480
            });
            // #region agent log
            fetch('http://127.0.0.1:7245/ingest/3346a79b-3fc6-4c83-87b7-4667662e2177',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'handTracker.js:76',message:'Camera instantiated successfully',data:{hasCamera:!!this.camera},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
            // #endregion
        } catch (error) {
            // #region agent log
            fetch('http://127.0.0.1:7245/ingest/3346a79b-3fc6-4c83-87b7-4667662e2177',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'handTracker.js:79',message:'Camera instantiation error',data:{errorMessage:error.message,errorName:error.name,errorStack:error.stack},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
            // #endregion
            throw error;
        }

        // #region agent log
        fetch('http://127.0.0.1:7245/ingest/3346a79b-3fc6-4c83-87b7-4667662e2177',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'handTracker.js:84',message:'before camera.start()',data:{},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
        // #endregion
        // Start camera
        try {
            await this.camera.start();
            // #region agent log
            fetch('http://127.0.0.1:7245/ingest/3346a79b-3fc6-4c83-87b7-4667662e2177',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'handTracker.js:88',message:'camera.start() succeeded',data:{},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
            // #endregion
        } catch (error) {
            // #region agent log
            fetch('http://127.0.0.1:7245/ingest/3346a79b-3fc6-4c83-87b7-4667662e2177',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'handTracker.js:91',message:'camera.start() error',data:{errorMessage:error.message,errorName:error.name,errorStack:error.stack},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
            // #endregion
            throw error;
        }
        
        this.isReady = true;
        if (this.onReady) {
            this.onReady();
        }
        // #region agent log
        fetch('http://127.0.0.1:7245/ingest/3346a79b-3fc6-4c83-87b7-4667662e2177',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'handTracker.js:99',message:'initialize complete',data:{isReady:this.isReady},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
        // #endregion
    }

    /**
     * Process hand tracking results from MediaPipe
     */
    processResults(results) {
        // Store raw results for camera preview
        this.lastResults = results;
        
        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const landmarks = results.multiHandLandmarks[0];
            
            // Get index finger tip (landmark 8)
            const indexTip = landmarks[8];
            
            // Get thumb tip (landmark 4)
            const thumbTip = landmarks[4];
            
            // Calculate raw position (mirrored for natural feel)
            const rawX = 1 - indexTip.x;
            const rawY = indexTip.y;
            
            // Apply smoothing
            this.fingerPosition.x = Utils.lerp(
                this.lastFingerPosition.x,
                rawX,
                this.smoothingFactor
            );
            this.fingerPosition.y = Utils.lerp(
                this.lastFingerPosition.y,
                rawY,
                this.smoothingFactor
            );
            
            // Store for next frame
            this.lastFingerPosition.x = this.fingerPosition.x;
            this.lastFingerPosition.y = this.fingerPosition.y;
            
            // Detect pinch gesture
            const pinchDistance = Utils.distance(
                thumbTip.x, thumbTip.y,
                indexTip.x, indexTip.y
            );
            
            // Use hysteresis to prevent flickering
            this.wasPinching = this.isPinching;
            
            if (this.isPinching) {
                // Currently pinching - need larger distance to release
                this.isPinching = pinchDistance < this.pinchReleaseThreshold;
            } else {
                // Not pinching - need smaller distance to trigger
                this.isPinching = pinchDistance < this.pinchThreshold;
            }
            
            // Detect pinch trigger (transition from not pinching to pinching)
            this.pinchTriggered = this.isPinching && !this.wasPinching;
            
            this.handDetected = true;
        } else {
            this.handDetected = false;
            this.isPinching = false;
            this.pinchTriggered = false;
        }
        
        // Call external results handler
        if (this.onResults) {
            this.onResults({
                fingerPosition: this.fingerPosition,
                isPinching: this.isPinching,
                pinchTriggered: this.pinchTriggered,
                handDetected: this.handDetected,
                rawResults: results
            });
        }
    }

    /**
     * Get current finger position in normalized coordinates (0-1)
     */
    getFingerPosition() {
        return { ...this.fingerPosition };
    }

    /**
     * Get finger position in canvas coordinates
     */
    getFingerPositionCanvas(canvasWidth, canvasHeight) {
        return {
            x: this.fingerPosition.x * canvasWidth,
            y: this.fingerPosition.y * canvasHeight
        };
    }

    /**
     * Check if pinch gesture was just triggered
     */
    didPinch() {
        return this.pinchTriggered;
    }

    /**
     * Check if currently pinching
     */
    isPinchingNow() {
        return this.isPinching;
    }

    /**
     * Check if hand is detected
     */
    isHandDetected() {
        return this.handDetected;
    }

    /**
     * Draw hand landmarks on a canvas (for preview)
     */
    drawHandPreview(canvas) {
        const ctx = canvas.getContext('2d');
        const results = this.lastResults;
        
        if (!results || !this.videoElement) return;
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw video frame (mirrored)
        ctx.save();
        ctx.scale(-1, 1);
        ctx.drawImage(this.videoElement, -canvas.width, 0, canvas.width, canvas.height);
        ctx.restore();
        
        // Draw hand landmarks
        if (results.multiHandLandmarks) {
            for (const landmarks of results.multiHandLandmarks) {
                // Draw connections
                drawConnectors(ctx, landmarks, HAND_CONNECTIONS, {
                    color: '#00FF00',
                    lineWidth: 2
                });
                
                // Draw landmarks
                drawLandmarks(ctx, landmarks, {
                    color: '#FF0000',
                    lineWidth: 1,
                    radius: 3
                });
                
                // Highlight index finger tip
                const indexTip = landmarks[8];
                ctx.beginPath();
                ctx.arc(
                    (1 - indexTip.x) * canvas.width,
                    indexTip.y * canvas.height,
                    8,
                    0,
                    Math.PI * 2
                );
                ctx.fillStyle = this.isPinching ? '#FF0000' : '#00FFFF';
                ctx.fill();
            }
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
