# Art Direction — Character & Visual Design

## 0. Current direction (2026-12-27, takes precedence)

The detailed half-body style described below looked frightening in the app and was replaced at the user's request with a **coarse chibi sprite**. Where this section conflicts with sections 1–4, follow this section.

- 20×31 native pixels: a compact, upright silhouette (the first 28×33 version looked too wide), with the head taking up more than half of the height
- Flat colors and stepped edges; no dithering, gradients, or individual hair strands
- Tall two-pixel-wide eyes in three color steps; no nose, and no mouth in the neutral expression
- Keep the character's identity: long dark hair with blue highlights, blue-green eyes, charcoal coat, burgundy scarf
- The images the user supplied are style references only. Do not copy that character (pale hair in side tails, red eyes, black-and-gold outfit) and do not ship the images
- A male protagonist uses the same coat, scarf and eyes with short hair and trousers; expressions are shared
- Enlarge by whole multiples only; the background sun uses the same dot size

## 1. Overall direction (original brief)

The desired look is **detailed illustrative pixel art**, not basic 8-bit sprites and not smooth anime vector art.

The main reference is `../assets/character-reference/01-pixel-art-style-primary.webp`.

This image defines the desired pixel density, visible pixel clusters, facial detail, hair rendering, and controlled shading. Do not copy its beach setting or exact character design.

Supporting references:

- `../assets/character-reference/02-character-pixel-art-support.webp` — dark, oversized clothing and compact pixel-art character presentation.
- `../assets/character-reference/03-outfit-full-body-reference.webp` — full-body silhouette, dark outerwear, red checked scarf, casual styling.
- `../assets/character-reference/04-outfit-portrait-reference.webp` — dark hair, muted palette, facial mood, scarf and coat details.

The images are reference material only. Do not place them in the public application bundle or treat them as final production assets unless the user confirms usage rights.

## 2. Original guide character

The app has one optional guide character who accompanies the user while planning the holiday. The character should support the user's autonomy rather than tell the user what the “correct” choice is.

### Desired traits

- Young adult woman, approximately in her 20s (visual impression only)
- Long dark brown to near-black hair
- Cool blue highlights in the hair
- Turquoise or blue-gray eyes
- Calm, slightly languid expression with a gentle warmth
- Relaxed, understated fashion
- Charcoal / dark gray clothing
- Muted burgundy checked scarf as a possible winter accent
- Natural, approachable, stylish appearance

### Outfit proposal

Use the references as broad inspiration and design an original outfit suitable for the New Year winter season:

- Oversized charcoal coat or dark gray outerwear
- Muted burgundy checked scarf
- Dark skirt or relaxed dark trousers
- Black boots
- Optional simple shoulder bag

Do not force every accessory into the final design. Keep the silhouette readable at small sizes.

### Personality and role

- Calm, independent, and friendly
- Values rest and personal time
- Positive about paying to save time when it makes sense
- Does not pressure the user to complete every task
- Respects the user's choices

Possible short lines:

- Landing: `今年の正月、どう過ごす？`
- Planner: `これ、誰かにお願いしてもいいんじゃない？`
- Result: `いい時間の使い方ができたね。`

Keep dialogue brief. Do not create a long tutorial.

## 3. Pixel-art rendering requirements

- Visible pixel clusters and clear pixel edges
- Detailed hair strands and hair highlights expressed as pixel clusters
- Carefully rendered face and eyes
- Limited, coherent palette with distinct shadow areas
- Clear silhouette at mobile sizes
- No strong blur, painterly smudge, or smooth vector outlines
- Avoid simplistic 8-bit character sprites
- Avoid converting the style into smooth high-resolution anime painting

For production assets, keep the original pixel artwork at a suitable native resolution. When scaling, use nearest-neighbor / pixelated rendering only when appropriate; avoid fractional enlargement that makes the pixels uneven. Test at actual mobile display size.

## 4. Required MVP character assets

Use placeholders until original assets are ready. Keep the asset interface replaceable.

Priority:

1. Landing hero character image (half-body or full-body)
2. Small face/avatar image for planner and result screens
3. Neutral expression
4. Thinking expression
5. Gentle smile
6. Surprised expression

MVP does not require full character animation. A simple blink or subtle entrance animation is optional and should respect reduced-motion settings.

## 5. UI art direction

The overall UI should combine:

- Japanese New Year / sugoroku motifs
- Modern casual-game layout
- Bold typography and large date numerals
- Card-based task presentation
- Bright, warm surfaces that contrast with the dark-haired character
- Short copy and generous spacing

Suggested palette:

| Token | Hex | Use |
|---|---|---|
| Ink | `#262833` | Main text / dark surface |
| Ivory | `#F6F0E8` | Main background |
| Wine | `#9C3544` | Main accent / CTA |
| Blue Gray | `#B9C8D5` | Secondary accent |
| Gold | `#C9A66B` | New Year highlight |

Use the red/gold New Year palette as accents, not as a heavy full-screen decoration. Keep text contrast high.

## 6. Landing screen hierarchy

1. Character artwork and strong visual identity
2. Headline: `その5日間、何に使う？`
3. Date: `12.30 — 01.03`
4. Supporting line: `全部やらなくていい。時間はお金で買える。`
5. Single prominent CTA: `正月休みをシミュレーション`
6. Small reassurance: `登録不要・すぐに結果がわかる`

Do not put feature grids, paragraphs, account links, or detailed explanations above the primary CTA.

## 7. Responsive behavior

- Mobile is the primary design target.
- Keep the character visible without covering primary controls.
- Use a shorter crop or avatar at narrow widths.
- At desktop widths, use the extra space for a larger hero character and clearer five-day board; do not simply stretch a mobile layout.
- Keep the five-day schedule readable without horizontal scrolling where practical.
