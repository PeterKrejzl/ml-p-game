# Finger Shooter Game

A browser-based shooting game that uses your webcam to track your finger for aiming. Point with your index finger to aim at targets, and pinch (bring thumb and index finger together) to shoot!

## Features

- **Hand Tracking**: Uses MediaPipe Hands for real-time finger tracking
- **Gesture Control**: Pinch gesture to shoot targets
- **Multiple Target Types**: 
  - Green (Easy): Large, slow, 10 points
  - Yellow (Medium): Medium size, medium speed, 25 points
  - Red (Hard): Small, fast, 50 points
  - Blue (Bonus): Tiny, very fast, 100 points
- **Combo System**: Hit consecutive targets to multiply your score (up to 10x)
- **Progressive Difficulty**: Targets spawn faster as time goes on

## How to Play

1. Open the game in a modern web browser (Chrome, Firefox, Edge)
2. Allow camera access when prompted
3. Click "Start Game"
4. Point your index finger at the screen to aim (crosshair follows your finger)
5. Pinch your thumb and index finger together to shoot
6. Hit targets to score points
7. Press `P` to pause, `Escape` to end game

## Running the Game

### Option 1: Local Server (Recommended)

Due to browser security restrictions, the game needs to be served over HTTP. You can use any local server:

**Using Python:**
```bash
# Python 3
python -m http.server 8000

# Then open http://localhost:8000 in your browser
```

**Using Node.js:**
```bash
# Install serve globally
npm install -g serve

# Run server
serve .

# Then open http://localhost:3000 in your browser
```

**Using VS Code:**
- Install the "Live Server" extension
- Right-click on `index.html` and select "Open with Live Server"

### Option 2: Testing Without Camera

If you don't have camera access or want to test the game mechanics:
- Move your mouse to aim
- Click to shoot
- Press `Space` to shoot

## Controls

| Action | Hand Gesture | Keyboard/Mouse |
|--------|--------------|----------------|
| Aim | Point index finger | Move mouse |
| Shoot | Pinch (thumb + index) | Click or Space |
| Pause | - | P |
| End Game | - | Escape |

## Technical Details

- **MediaPipe Hands**: Real-time hand landmark detection
- **HTML5 Canvas**: Game rendering at 60 FPS
- **Vanilla JavaScript**: No frameworks required

## Browser Support

- Chrome 79+
- Firefox 72+
- Edge 79+
- Safari 14.1+

**Note**: Requires a device with a webcam for full functionality.

## Tips for Best Performance

1. Ensure good lighting on your hand
2. Keep your hand within camera view
3. Make clear, deliberate pinch gestures
4. Position yourself so your hand is clearly visible against the background
