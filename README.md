# FridgeFlip — mobile & tablet prototype

A phone- and tablet-friendly web app. It installs to the home screen like a normal app (PWA).

## Run it
```bash
cd fridgeflip-mobile && python3 -m http.server 5174
```
Open http://localhost:5174 on this computer.

**On your phone (same Wi-Fi):** find your Mac's IP in System Settings → Wi-Fi → Details, then open
`http://<that-ip>:5174` on the phone. Use Share → **Add to Home Screen** to install it.

## Screens
1. **Onboarding**: welcome → 3 intro slides (swipe or Next, can skip) → name (optional) → goals (optional) → allergies (required) → diet → kitchen → “You're all set” summary → add ingredients or try a sample fridge
2. **Meals**: best match, "use soon" items, filters (servings, time), match %, hidden-for-safety list
3. **Fridge**: **barcode scanner** (camera or type the number), search with suggestions, quick chips, amounts (or leave blank → flagged), "use soon" tag
4. **List**: only the missing ingredients, tick-off checklist, share, "I cooked it" updates the fridge
5. **Me**: edit profile, **Test mode** (timer, 4 test scenarios from the worksheet, “Start new test” restarts onboarding for the next tester), export recipes for Dify

## Layouts
- **Phone (under 600px):** single column, bottom tab bar, recipe slides up from the bottom
- **Tablet portrait (768px+):** left navigation rail, 2-column meal cards and fridge items, recipe opens as a centred window
- **Tablet landscape (1000px+):** Fridge and List split into side-by-side panels, profile settings in 3 columns

## Barcode scanner
- Tap the barcode button next to the search box (or **Scan groceries** on an empty fridge).
- Uses the phone's back camera: the built-in BarcodeDetector on Android/Chrome, the open-source ZXing library on iPhone/iPad.
- Looks the barcode up in **Open Food Facts** (free, open product database), matches it to a FridgeFlip ingredient and reads the pack size (e.g. 500 g).
- Warns if the product label lists one of your allergens.
- Not found or not sure? You pick the ingredient yourself. You can always type the barcode instead of using the camera.
- The camera needs **https** (works on the Vercel link and on localhost; not over plain http on Wi-Fi).

## Files
- `data.js`: 28 recipes + ingredient/allergen data (edit recipes here)
- `app.js`: matching engine + screens
- `styles.css`: the calm, rounded visual style

Quantities and allergy checks are fixed calculations, not AI guesses. FridgeFlip cannot guarantee allergy safety.
