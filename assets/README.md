# Finger Shooter Game - Design Assets

This folder contains all graphical configurations and assets for the Finger Shooter game.

## Folder Structure

```
assets/
├── config/                 # JSON configuration files
│   ├── colors.json         # Brand colors and UI color scheme
│   ├── targets.json        # Target types, colors, sizes, speeds
│   ├── powerups.json       # Power-up definitions and effects
│   ├── crosshair.json      # Crosshair appearance and states
│   ├── effects.json        # Visual effects (muzzle flash, hit effects)
│   ├── game.json           # Game mechanics (ammo, spawning, etc.)
│   ├── sounds.json         # Sound effect parameters
│   ├── ui.json             # UI screens, overlays, leaderboard
│   └── handtracking.json   # Hand tracking and gesture settings
├── emplifi-logo.svg        # Emplifi logo (white version)
└── README.md               # This file
```

## Configuration Files

### colors.json
All color definitions used throughout the game:
- Brand colors (Emplifi palette)
- UI element colors
- Background gradients

### targets.json
Target circle configurations:
- **easy** (cyan): Large, slow, 10 points
- **medium** (indigo): Medium, 25 points
- **hard** (violet): Small, fast, 50 points
- **bonus** (teal): Tiny, very fast, 100 points
- **powerup** (yellow): Grants power-ups

### powerups.json
Power-up definitions:
- **ammo**: +5 bullets
- **shotgun**: Larger hit area for 20 seconds

### crosshair.json
Crosshair appearance:
- Default state (cyan)
- Shooting state (violet)
- Shotgun mode (yellow, larger)

### effects.json
Visual effects:
- Muzzle flash on shoot
- Hit ring animation
- Power-up collection effect

### ui.json
UI element styling:
- Start screen
- Game over screen
- Score/ammo displays
- Leaderboard
- Camera preview

## How to Customize

1. Edit the JSON files to change colors, sizes, speeds, etc.
2. The game currently reads these values from JavaScript code
3. To apply changes, update the corresponding JS files:
   - `js/target.js` - Target configurations
   - `js/game.js` - Game mechanics, crosshair, effects
   - `js/handTracker.js` - Hand tracking settings
   - `js/sound.js` - Sound parameters
   - `css/style.css` - UI styling

## Color Palette (Emplifi Brand)

| Name | Hex | Usage |
|------|-----|-------|
| Cyan | #42C9F2 | Primary, easy targets, score |
| Indigo | #6666FF | Medium targets, secondary |
| Violet | #7c2df0 | Hard targets, shooting state |
| Teal | #00a19a | Bonus targets, buttons |
| Yellow | #f6d84e | Power-ups, shotgun mode |
| Dark | #111114 | Backgrounds |

## Assets to Add

Consider adding these assets for a polished look:
- [ ] Custom target sprites/images
- [ ] Crosshair sprite
- [ ] Power-up icons (SVG or PNG)
- [ ] Background texture/pattern
- [ ] Hit effect sprites
- [ ] Sound effect audio files (optional, currently synthesized)
- [ ] Custom fonts
