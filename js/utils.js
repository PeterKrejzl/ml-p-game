/**
 * Utility functions for the Finger Shooter game
 */

const Utils = {
    /**
     * Calculate distance between two points
     */
    distance(x1, y1, x2, y2) {
        return Math.hypot(x2 - x1, y2 - y1);
    },

    /**
     * Get random number between min and max
     */
    random(min, max) {
        return Math.random() * (max - min) + min;
    },

    /**
     * Get random integer between min and max (inclusive)
     */
    randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    },

    /**
     * Clamp value between min and max
     */
    clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    },

    /**
     * Linear interpolation
     */
    lerp(start, end, t) {
        return start + (end - start) * t;
    },

    /**
     * Check if two circles collide
     */
    circleCollision(x1, y1, r1, x2, y2, r2) {
        return this.distance(x1, y1, x2, y2) < r1 + r2;
    },

    /**
     * Get random color from Emplifi brand palette
     */
    randomColor() {
        const colors = ['#42C9F2', '#6666FF', '#7c2df0', '#00a19a', '#0c4bff', '#000066'];
        return colors[this.randomInt(0, colors.length - 1)];
    },

    /**
     * Convert normalized coordinates (0-1) to canvas coordinates
     */
    normalizedToCanvas(normalizedX, normalizedY, canvasWidth, canvasHeight) {
        return {
            x: normalizedX * canvasWidth,
            y: normalizedY * canvasHeight
        };
    },

    /**
     * Mirror X coordinate (for natural hand tracking feel)
     */
    mirrorX(x, width) {
        return width - x;
    },

    /**
     * Ease out cubic function for smooth animations
     */
    easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    },

    /**
     * Ease in out quad function
     */
    easeInOutQuad(t) {
        return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }
};
