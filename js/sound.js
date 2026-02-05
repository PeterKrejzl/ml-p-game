/**
 * Sound Manager - Simple sound effects using Web Audio API
 */

class SoundManager {
    constructor() {
        this.audioContext = null;
        this.enabled = true;
        this.volume = 0.3;
        this.bgMusicEnabled = true;
        this.bgMusicGainNode = null;
        this.bgMusicPlaying = false;
        this.bgMusicLoopTimer = null;
        
        // Music style: 'arcade', 'space', 'synthwave'
        this.musicStyle = 'arcade';
        
        // Load saved music style from localStorage
        try {
            const savedStyle = localStorage.getItem('fingerShooterMusicStyle');
            if (savedStyle && ['arcade', 'space', 'synthwave'].includes(savedStyle)) {
                this.musicStyle = savedStyle;
            }
        } catch (e) {}
    }

    /**
     * Initialize the audio context (must be called after user interaction)
     */
    init() {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        // Resume if suspended (browsers require user interaction)
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }

    /**
     * Play fire/laser sound effect
     */
    playFire() {
        if (!this.enabled || !this.audioContext) return;

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // Create oscillator for the main tone
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        // Connect nodes
        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        // Configure oscillator - laser/zap sound
        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(800, now);
        oscillator.frequency.exponentialRampToValueAtTime(200, now + 0.15);

        // Configure gain envelope - quick attack, fast decay
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(this.volume, now + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

        // Start and stop
        oscillator.start(now);
        oscillator.stop(now + 0.15);

        // Add a second oscillator for texture
        const oscillator2 = ctx.createOscillator();
        const gainNode2 = ctx.createGain();

        oscillator2.connect(gainNode2);
        gainNode2.connect(ctx.destination);

        oscillator2.type = 'square';
        oscillator2.frequency.setValueAtTime(600, now);
        oscillator2.frequency.exponentialRampToValueAtTime(100, now + 0.1);

        gainNode2.gain.setValueAtTime(0, now);
        gainNode2.gain.linearRampToValueAtTime(this.volume * 0.3, now + 0.01);
        gainNode2.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

        oscillator2.start(now);
        oscillator2.stop(now + 0.1);
    }

    /**
     * Play hit/explosion sound effect
     */
    playHit() {
        if (!this.enabled || !this.audioContext) return;

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // Create noise for explosion effect
        const bufferSize = ctx.sampleRate * 0.2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);

        // Fill with noise
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
        }

        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        // Filter for more punch
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1000, now);
        filter.frequency.exponentialRampToValueAtTime(200, now + 0.2);

        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(this.volume * 0.5, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.2);

        noise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(ctx.destination);

        noise.start(now);

        // Add a low thump
        const oscillator = ctx.createOscillator();
        const oscGain = ctx.createGain();

        oscillator.connect(oscGain);
        oscGain.connect(ctx.destination);

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(150, now);
        oscillator.frequency.exponentialRampToValueAtTime(50, now + 0.1);

        oscGain.gain.setValueAtTime(this.volume * 0.4, now);
        oscGain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

        oscillator.start(now);
        oscillator.stop(now + 0.1);
    }

    /**
     * Play power-up collection sound
     */
    playPowerUp() {
        if (!this.enabled || !this.audioContext) return;

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // Rising arpeggio effect
        const notes = [400, 500, 600, 800];
        
        notes.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            
            osc.connect(gain);
            gain.connect(ctx.destination);
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + i * 0.05);
            
            gain.gain.setValueAtTime(0, now + i * 0.05);
            gain.gain.linearRampToValueAtTime(this.volume * 0.3, now + i * 0.05 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.05 + 0.15);
            
            osc.start(now + i * 0.05);
            osc.stop(now + i * 0.05 + 0.15);
        });
    }

    /**
     * Toggle sound on/off
     */
    toggle() {
        this.enabled = !this.enabled;
        return this.enabled;
    }

    /**
     * Set volume (0-1)
     */
    setVolume(vol) {
        this.volume = Math.max(0, Math.min(1, vol));
    }

    /**
     * Play 8-bit coin/insert sound (for button presses)
     */
    playCoin() {
        if (!this.enabled || !this.audioContext) return;

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // Quick beep sequence
        const beeps = [
            { freq: 800, time: 0, duration: 0.05 },
            { freq: 1000, time: 0.05, duration: 0.05 }
        ];

        beeps.forEach(beep => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            
            osc.connect(gain);
            gain.connect(ctx.destination);
            
            osc.type = 'square';
            osc.frequency.setValueAtTime(beep.freq, now + beep.time);
            
            gain.gain.setValueAtTime(0, now + beep.time);
            gain.gain.linearRampToValueAtTime(this.volume * 0.4, now + beep.time + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.01, now + beep.time + beep.duration);
            
            osc.start(now + beep.time);
            osc.stop(now + beep.time + beep.duration);
        });
    }

    /**
     * Play 8-bit menu select sound
     */
    playSelect() {
        if (!this.enabled || !this.audioContext) return;

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.type = 'square';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.linearRampToValueAtTime(800, now + 0.1);
        
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(this.volume * 0.3, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        
        osc.start(now);
        osc.stop(now + 0.1);
    }

    /**
     * Play 8-bit start game sound (rising tone)
     */
    playStart() {
        if (!this.enabled || !this.audioContext) return;

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // Rising arpeggio
        const notes = [400, 600, 800, 1000, 1200];
        
        notes.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            
            osc.connect(gain);
            gain.connect(ctx.destination);
            
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, now + i * 0.08);
            
            gain.gain.setValueAtTime(0, now + i * 0.08);
            gain.gain.linearRampToValueAtTime(this.volume * 0.4, now + i * 0.08 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.08 + 0.1);
            
            osc.start(now + i * 0.08);
            osc.stop(now + i * 0.08 + 0.1);
        });
    }

    /**
     * Play 8-bit blip sound (for hover effects)
     */
    playBlip() {
        if (!this.enabled || !this.audioContext) return;

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.type = 'square';
        osc.frequency.setValueAtTime(500, now);
        
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(this.volume * 0.2, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
        
        osc.start(now);
        osc.stop(now + 0.05);
    }

    // ==================== MUSIC STYLES ====================

    /**
     * Set music style and save to localStorage
     */
    setMusicStyle(style) {
        if (['arcade', 'space', 'synthwave'].includes(style)) {
            this.musicStyle = style;
            try {
                localStorage.setItem('fingerShooterMusicStyle', style);
            } catch (e) {}
            
            // Restart music if currently playing
            if (this.bgMusicPlaying) {
                this.stopBgMusic();
                setTimeout(() => this.startBgMusic(), 600);
            }
        }
    }

    /**
     * Start background music
     */
    startBgMusic() {
        if (!this.bgMusicEnabled || !this.audioContext || this.bgMusicPlaying) return;
        
        this.bgMusicPlaying = true;
        const ctx = this.audioContext;
        
        // Create or reset master gain node
        this.bgMusicGainNode = ctx.createGain();
        this.bgMusicGainNode.gain.value = 0;
        this.bgMusicGainNode.connect(ctx.destination);
        
        // Fade in
        const now = ctx.currentTime;
        this.bgMusicGainNode.gain.linearRampToValueAtTime(this.volume * 0.18, now + 0.3);
        
        this._scheduleLoop();
    }

    /**
     * Schedule a music loop based on the current style
     */
    _scheduleLoop() {
        if (!this.bgMusicPlaying || !this.audioContext) return;
        
        const ctx = this.audioContext;
        const now = ctx.currentTime;
        let loopDuration;
        
        switch (this.musicStyle) {
            case 'space':
                loopDuration = this._playSpaceLoop(ctx, now);
                break;
            case 'synthwave':
                loopDuration = this._playSynthwaveLoop(ctx, now);
                break;
            case 'arcade':
            default:
                loopDuration = this._playArcadeLoop(ctx, now);
                break;
        }
        
        // Schedule next loop
        this.bgMusicLoopTimer = setTimeout(() => {
            if (this.bgMusicPlaying) {
                this._scheduleLoop();
            }
        }, loopDuration * 1000);
    }

    /**
     * Helper: create a note oscillator connected to bgMusicGainNode
     */
    _note(ctx, now, freq, time, duration, type, vol) {
        if (freq <= 0) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(this.bgMusicGainNode);
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + time);
        gain.gain.setValueAtTime(0, now + time);
        gain.gain.linearRampToValueAtTime(vol, now + time + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.01, now + time + duration);
        osc.start(now + time);
        osc.stop(now + time + duration + 0.01);
    }

    // ---------- STYLE 1: ARCADE ----------
    _playArcadeLoop(ctx, now) {
        const dur = 4;
        // Upbeat square-wave melody (C major)
        const melody = [
            [523.25, 0, 0.25], [659.25, 0.25, 0.25], [783.99, 0.5, 0.25],
            [659.25, 0.75, 0.25], [523.25, 1.0, 0.25], [440, 1.25, 0.25],
            [493.88, 1.5, 0.25], [523.25, 1.75, 0.5],
            [0, 2.25, 0.25], [587.33, 2.5, 0.25], [659.25, 2.75, 0.25],
            [783.99, 3.0, 0.25], [880, 3.25, 0.5], [783.99, 3.75, 0.25]
        ];
        melody.forEach(([f, t, d]) => this._note(ctx, now, f, t, d, 'square', 0.5));

        // Bouncy bass
        const bass = [
            [130.81, 0, 0.5], [164.81, 0.5, 0.5], [196, 1.0, 0.5],
            [130.81, 1.5, 0.5], [110, 2.0, 0.5], [130.81, 2.5, 0.5],
            [146.83, 3.0, 0.5], [130.81, 3.5, 0.5]
        ];
        bass.forEach(([f, t, d]) => this._note(ctx, now, f, t, d, 'triangle', 0.4));

        return dur;
    }

    // ---------- STYLE 2: SPACE ----------
    _playSpaceLoop(ctx, now) {
        const dur = 6;
        // Slow, ethereal melody (A minor / ambient)
        const melody = [
            [440, 0, 0.8], [523.25, 0.9, 0.8], [392, 1.8, 0.8],
            [349.23, 2.7, 0.8], [392, 3.6, 1.0],
            [330, 4.7, 0.6], [349.23, 5.4, 0.6]
        ];
        melody.forEach(([f, t, d]) => this._note(ctx, now, f, t, d, 'sine', 0.4));

        // Deep pad / drone bass
        const bass = [
            [110, 0, 1.5], [130.81, 1.5, 1.5],
            [87.31, 3.0, 1.5], [110, 4.5, 1.5]
        ];
        bass.forEach(([f, t, d]) => this._note(ctx, now, f, t, d, 'triangle', 0.35));

        // High sparkle arpeggios
        const sparkle = [
            [1318.5, 0.3, 0.15], [1567.98, 1.2, 0.15], [1174.66, 2.1, 0.15],
            [1396.91, 3.3, 0.15], [1567.98, 4.2, 0.15], [1318.5, 5.1, 0.15]
        ];
        sparkle.forEach(([f, t, d]) => this._note(ctx, now, f, t, d, 'sine', 0.15));

        return dur;
    }

    // ---------- STYLE 3: SYNTHWAVE ----------
    _playSynthwaveLoop(ctx, now) {
        const dur = 4;
        // Driving sawtooth melody (D minor)
        const melody = [
            [587.33, 0, 0.2], [698.46, 0.25, 0.2], [880, 0.5, 0.35],
            [783.99, 1.0, 0.2], [698.46, 1.25, 0.2], [587.33, 1.5, 0.35],
            [523.25, 2.0, 0.2], [587.33, 2.25, 0.2], [698.46, 2.5, 0.35],
            [783.99, 3.0, 0.35], [880, 3.5, 0.35]
        ];
        melody.forEach(([f, t, d]) => this._note(ctx, now, f, t, d, 'sawtooth', 0.3));

        // Pulsing bass (8th notes)
        const bassFreqs = [146.83, 146.83, 174.61, 174.61, 130.81, 130.81, 164.81, 164.81];
        bassFreqs.forEach((f, i) => {
            this._note(ctx, now, f, i * 0.5, 0.4, 'square', 0.35);
        });

        // Arpeggio layer
        const arp = [
            [293.66, 0, 0.12], [349.23, 0.12, 0.12], [440, 0.24, 0.12],
            [349.23, 0.36, 0.12],
            [293.66, 1.0, 0.12], [349.23, 1.12, 0.12], [440, 1.24, 0.12],
            [349.23, 1.36, 0.12],
            [261.63, 2.0, 0.12], [329.63, 2.12, 0.12], [392, 2.24, 0.12],
            [329.63, 2.36, 0.12],
            [293.66, 3.0, 0.12], [349.23, 3.12, 0.12], [440, 3.24, 0.12],
            [523.25, 3.36, 0.12]
        ];
        arp.forEach(([f, t, d]) => this._note(ctx, now, f, t, d, 'square', 0.18));

        return dur;
    }

    /**
     * Stop background music
     */
    stopBgMusic() {
        this.bgMusicPlaying = false;
        
        // Clear scheduled loop
        if (this.bgMusicLoopTimer) {
            clearTimeout(this.bgMusicLoopTimer);
            this.bgMusicLoopTimer = null;
        }
        
        // Fade out gain node
        if (this.bgMusicGainNode && this.audioContext) {
            const now = this.audioContext.currentTime;
            this.bgMusicGainNode.gain.linearRampToValueAtTime(0, now + 0.5);
        }
    }

    /**
     * Toggle background music
     */
    toggleBgMusic() {
        this.bgMusicEnabled = !this.bgMusicEnabled;
        if (!this.bgMusicEnabled) {
            this.stopBgMusic();
        } else if (this.audioContext) {
            this.startBgMusic();
        }
        return this.bgMusicEnabled;
    }
}

// Global sound manager instance
const soundManager = new SoundManager();
