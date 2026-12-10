# Logo Setup Instructions

## Current Logo
The colorful "MR. Littles PLAY SCHOOL" logo is available.

## Steps to Create Transparent PNG:

### Option 1: Using Online Tool (Easiest)
1. Go to https://www.remove.bg or https://pixlr.com/remove-background/
2. Upload the logo image
3. Remove background automatically
4. Download as PNG
5. Save to: `/Users/francisxavier/Desktop/PROJECT/MR LITTLE/mr-littles/public/assets/logo.png`

### Option 2: Using Photoshop/GIMP
1. Open logo in Photoshop or GIMP
2. Use Magic Wand or Select by Color tool
3. Select white background
4. Delete background layer
5. Export as PNG with transparency
6. Save to: `/Users/francisxavier/Desktop/PROJECT/MR LITTLE/mr-littles/public/assets/logo.png`

### Option 3: Using ImageMagick (Command Line)
```bash
# Install ImageMagick if not installed
brew install imagemagick

# Remove white background
convert logo.jpg -fuzz 10% -transparent white logo.png

# Move to assets
mv logo.png "/Users/francisxavier/Desktop/PROJECT/MR LITTLE/mr-littles/public/assets/logo.png"
```

## File Location
Once created, place the transparent PNG at:
```
/mr-littles/public/assets/logo.png
```

## Usage in App
The logo is already referenced in:
- Admission page: `/assets/logo.png`
- Other pages: Will be updated after logo is placed

## Recommended Specs
- Format: PNG with transparency
- Size: 500x500px or larger (will auto-scale)
- Background: Transparent
- Quality: High resolution for print receipts
