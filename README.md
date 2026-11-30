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
3. **Fridge**: **photo scanner** (AI finds ingredients in a photo) and barcode scanner, search with suggestions, quick chips, amounts (or leave blank → flagged), "use soon" tag
4. **List**: only the missing ingredients, tick-off checklist, share, "I cooked it" updates the fridge
5. **Me**: edit profile, **Test mode** (timer, 4 test scenarios from the worksheet, “Start new test” restarts onboarding for the next tester), export recipes for Dify

## Layouts
- **Phone (under 600px):** single column, bottom tab bar, recipe slides up from the bottom
- **Tablet portrait (768px+):** left navigation rail, 2-column meal cards and fridge items, recipe opens as a centred window
- **Tablet landscape (1000px+):** Fridge and List split into side-by-side panels, profile settings in 3 columns

## Scanner (photo + barcode)
Tap the camera button next to the search box (or **Scan groceries** on an empty fridge).

**📷 Photo (main mode)**
1. Snap your fridge, counter, shopping bag or a receipt, or upload a photo.
2. Claude (Anthropic's AI, model `claude-opus-5-5`) lists every food item it sees, matched to FridgeFlip ingredients, with amounts when it can count them or read the pack.
3. You review the list: untick what you don't want, fix names/amounts, then **Add N items to fridge**. Items you're allergic to are flagged; low-confidence guesses start unticked.

**▦ Barcode**
Reads a product barcode, looks it up in **Open Food Facts** (free product database), reads the pack size and warns about listed allergens. You can also type the number.

The live camera needs **https** (works on the Vercel link and on localhost).

### Turning on photo scanning (one-time setup)
The AI runs in a small server function (`api/scan.js`) so the API key is never sent to phones.
1. Get an API key at https://console.anthropic.com → **API Keys**.
2. Vercel → project **fridgeflip** → **Settings → Environment Variables** → add `ANTHROPIC_API_KEY` (Production) with your key.
3. Redeploy (push any commit, or **Deployments → ⋯ → Redeploy**).

Until then, the Photo tab shows "Photo scanning isn't switched on yet" and everything else keeps working.

**Cost:** roughly 1–2 US cents per photo. Set a monthly spend limit in the Anthropic Console (**Settings → Limits**). The endpoint only accepts requests from the app's own pages, but the site is public, so keep the limit on.

## Files
- `data.js`: 28 recipes + ingredient/allergen data (edit recipes here)
- `app.js`: matching engine + screens + scanner
- `api/scan.js`: server function that asks Claude what's in a photo (needs `ANTHROPIC_API_KEY`)
- `styles.css`: the calm, rounded visual style

Quantities and allergy checks are fixed calculations, not AI guesses. FridgeFlip cannot guarantee allergy safety.
