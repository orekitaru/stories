# Soldier's Return — Asset Drop-In Guide

Drop your generated videos or images (from Higgsfield, Midjourney, Runway, etc.) into this `assets/` folder, then reference them in `assets/manifest.json`.

## Recommended Specs
- **Aspect ratio:** `16:9` (1920×1080 or 1280×720)
- **Videos:** `.mp4` (H.264, muted, 4–8s seamless loop, ideally under 6 MB each)
- **Images:** `.webp` or `.jpg` (high-res, dark/quiet composition so the serif text stays legible)
- **Visual Consistency:** Monochrome charcoal/ink-wash or grainy 35mm desaturated film, with dark negative space and at most one subtle dull-crimson accent.

## Example `manifest.json`
```json
{
  "scenes": {
    "1": { "src": "assets/scene-01-station.mp4", "type": "video" },
    "2": { "src": "assets/scene-02-taxi.mp4", "type": "video" },
    "3": { "src": "assets/scene-03-hq.webp", "type": "image" },
    "4": { "src": "assets/scene-04-chess.webp", "type": "image" },
    "5": { "src": "assets/scene-05-cafe.webp", "type": "image" },
    "6": { "src": "assets/scene-06-house.mp4", "type": "video" },
    "7": { "src": "assets/scene-07-forest.mp4", "type": "video" }
  }
}
```
Leave any scene as `null` to keep the built-in atmospheric ink backdrop.
