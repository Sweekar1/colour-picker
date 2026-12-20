# Color Picker

A clean, minimal browser-based color picker that uses your device camera.

## Features

- Live camera feed
- **Draggable crosshair** place it exactly on the object you want to sample
- Samples color from the selected area
- Beautiful organic color-spread animation when a color is picked
- Displays the HEX code with one-click copy
- Automatic text contrast (black/white) based on the picked color
- Pure HTML, CSS & JavaScript no frameworks or external libraries

## How to use

1. Open `index.html` in a modern browser (Chrome, Brave, Edge, or Firefox recommended)
2. Allow camera access when prompted
3. Drag the white circle onto the object you want to sample (or click anywhere on the camera feed)
4. Click **Pick Color**
5. The page will fill with the selected color and show the HEX code
6. Click **Copy Hex** to copy it to your clipboard

## Notes

- Works best on desktop
- Requires HTTPS or `localhost` for camera access (GitHub Pages works fine)
- Camera permission is required

## Files

- `index.html` >>> main structure
- `style.css` >>> styles and animations
- `script.js` >>> camera, color sampling, and interactions
