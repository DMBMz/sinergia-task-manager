import os
from PIL import Image, ImageDraw

src = r'C:\Users\ursob\.gemini\antigravity\brain\c3e9924f-03ed-4a51-b67e-a090775d816e\.user_uploaded\media_1796017435883_787c0b29.png'
orig = Image.open(src).convert('RGBA')

# 1. Clean crop to bounding box
bbox = orig.getbbox()
cropped = orig.crop(bbox)
cw, ch = cropped.size

# Square master canvas
dim = max(cw, ch)
master = Image.new('RGBA', (dim, dim), (0, 0, 0, 0))
master.paste(cropped, ((dim - cw) // 2, (dim - ch) // 2))

# 2. Save Web & App logos
for p in ['docs/logo.png', 'mobile/www/logo.png', 'mobile/logo.png']:
    os.makedirs(os.path.dirname(p), exist_ok=True)
    master.resize((512, 512), Image.Resampling.LANCZOS).save(p)
    print(f"Saved {p}")

for p in ['docs/favicon.png', 'mobile/www/favicon.png']:
    os.makedirs(os.path.dirname(p), exist_ok=True)
    master.resize((192, 192), Image.Resampling.LANCZOS).save(p)
    print(f"Saved {p}")

# 3. Android Mipmaps
densities = {
    'mipmap-mdpi': (48, 108),
    'mipmap-hdpi': (72, 162),
    'mipmap-xhdpi': (96, 216),
    'mipmap-xxhdpi': (144, 324),
    'mipmap-xxxhdpi': (192, 432)
}

base_dirs = [
    r'mobile\res_icons',
    r'mobile\android\app\src\main\res'
]

for bdir in base_dirs:
    for density, (legacy_sz, fg_sz) in densities.items():
        folder = os.path.join(bdir, density)
        os.makedirs(folder, exist_ok=True)

        # A) ic_launcher.png (legacy square/squircle)
        # Sized to ~94% of legacy canvas to avoid edge cutting
        ic_legacy = Image.new('RGBA', (legacy_sz, legacy_sz), (0, 0, 0, 0))
        scaled_sz = int(legacy_sz * 0.94)
        scaled_master = master.resize((scaled_sz, scaled_sz), Image.Resampling.LANCZOS)
        offset_leg = (legacy_sz - scaled_sz) // 2
        ic_legacy.paste(scaled_master, (offset_leg, offset_leg), scaled_master)
        ic_legacy.save(os.path.join(folder, 'ic_launcher.png'))

        # B) ic_launcher_round.png (circular mask for round launchers)
        ic_round = Image.new('RGBA', (legacy_sz, legacy_sz), (0, 0, 0, 0))
        # Create circle mask
        mask = Image.new('L', (legacy_sz, legacy_sz), 0)
        draw = ImageDraw.Draw(mask)
        draw.ellipse((1, 1, legacy_sz - 2, legacy_sz - 2), fill=255)
        # Resize squircle to slightly fill the circle
        scaled_round = master.resize((legacy_sz, legacy_sz), Image.Resampling.LANCZOS)
        ic_round.paste(scaled_round, (0, 0), mask)
        ic_round.save(os.path.join(folder, 'ic_launcher_round.png'))

        # C) ic_launcher_foreground.png (Adaptive Icon Foreground)
        # Safe zone for adaptive icons is center 68-72%
        fg = Image.new('RGBA', (fg_sz, fg_sz), (0, 0, 0, 0))
        safe_sz = int(fg_sz * 0.70)
        scaled_fg = master.resize((safe_sz, safe_sz), Image.Resampling.LANCZOS)
        fg_offset = (fg_sz - safe_sz) // 2
        fg.paste(scaled_fg, (fg_offset, fg_offset), scaled_fg)
        fg.save(os.path.join(folder, 'ic_launcher_foreground.png'))

print("All branding and Android icon mipmaps created successfully!")
