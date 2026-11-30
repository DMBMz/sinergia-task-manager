import os
from PIL import Image, ImageDraw
import numpy as np
from collections import deque

source_path = r'C:\Users\ursob\.gemini\antigravity\brain\c3e9924f-03ed-4a51-b67e-a090775d816e\.user_uploaded\media_1796017271482_f3e32c82.jpg'
project_root = r'c:\Users\ursob\OneDrive\Desktop\sinergia\sinergia-task-manager'

img = Image.open(source_path).convert('RGBA')
arr = np.array(img)
h, w, _ = arr.shape

# BFS flood-fill from corners to make background transparent
visited = np.zeros((h, w), dtype=bool)
queue = deque([(0, 0), (0, w-1), (h-1, 0), (h-1, w-1)])
bg_ref = arr[0, 0, :3].astype(int)

for y, x in queue:
    visited[y, x] = True

while queue:
    y, x = queue.popleft()
    arr[y, x, 3] = 0 # Transparent
    for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        ny, nx = y + dy, x + dx
        if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx]:
            pix = arr[ny, nx, :3].astype(int)
            if np.max(np.abs(pix - bg_ref)) < 28:
                visited[ny, nx] = True
                queue.append((ny, nx))

# Smooth alpha edge
res_img = Image.fromarray(arr)
bbox = res_img.getbbox()
cropped = res_img.crop(bbox)

# Create 512x512 master logo
master_size = 512
master_logo = Image.new('RGBA', (master_size, master_size), (0, 0, 0, 0))

# Resize cropped to fit in master_size with small padding (490x490)
target_dim = 490
ratio = min(target_dim / cropped.size[0], target_dim / cropped.size[1])
new_w = int(cropped.size[0] * ratio)
new_h = int(cropped.size[1] * ratio)
resized_cropped = cropped.resize((new_w, new_h), Image.Resampling.LANCZOS)

offset_x = (master_size - new_w) // 2
offset_y = (master_size - new_h) // 2
master_logo.paste(resized_cropped, (offset_x, offset_y), resized_cropped)

# Save master logos
dest_dirs = [
    os.path.join(project_root, 'docs'),
    os.path.join(project_root, 'mobile'),
    os.path.join(project_root, 'mobile', 'www')
]
for d in dest_dirs:
    os.makedirs(d, exist_ok=True)
    master_logo.save(os.path.join(d, 'logo.png'), 'PNG')
    print(f'Saved logo.png to {d}')

# Generate Round Icon (512x512)
round_icon = Image.new('RGBA', (master_size, master_size), (0, 0, 0, 0))
mask_circle = Image.new('L', (master_size, master_size), 0)
draw_mask = ImageDraw.Draw(mask_circle)
draw_mask.ellipse((6, 6, master_size - 6, master_size - 6), fill=255)

# For round icon, resize squircle so it fills circle nicely
round_target_dim = 512
resized_round = cropped.resize((round_target_dim, round_target_dim), Image.Resampling.LANCZOS)
round_icon.paste(resized_round, (0, 0), resized_round)
# Apply circular mask
round_final = Image.new('RGBA', (master_size, master_size), (0, 0, 0, 0))
round_final.paste(round_icon, (0, 0), mask_circle)

# Generate Adaptive Foreground (108x108 safe zone is 72x72, which is ~66% of canvas)
# In 512x512 foreground, icon should be around 340x340
fg_dim = 340
fg_resized = cropped.resize((fg_dim, fg_dim), Image.Resampling.LANCZOS)
fg_icon = Image.new('RGBA', (master_size, master_size), (0, 0, 0, 0))
fg_offset = (master_size - fg_dim) // 2
fg_icon.paste(fg_resized, (fg_offset, fg_offset), fg_resized)

# Mipmap configurations: (name, launcher_size, fg_size)
mipmaps = [
    ('mipmap-mdpi', 48, 108),
    ('mipmap-hdpi', 72, 162),
    ('mipmap-xhdpi', 96, 216),
    ('mipmap-xxhdpi', 144, 324),
    ('mipmap-xxxhdpi', 192, 432)
]

res_root = os.path.join(project_root, 'mobile', 'android', 'app', 'src', 'main', 'res')
backup_res_root = os.path.join(project_root, 'mobile', 'res_icons')

for target_res in [res_root, backup_res_root]:
    for folder, l_size, fg_size in mipmaps:
        out_dir = os.path.join(target_res, folder)
        os.makedirs(out_dir, exist_ok=True)
        
        # ic_launcher.png (squircle)
        l_img = master_logo.resize((l_size, l_size), Image.Resampling.LANCZOS)
        l_img.save(os.path.join(out_dir, 'ic_launcher.png'), 'PNG')
        
        # ic_launcher_round.png (circle)
        r_img = round_final.resize((l_size, l_size), Image.Resampling.LANCZOS)
        r_img.save(os.path.join(out_dir, 'ic_launcher_round.png'), 'PNG')
        
        # ic_launcher_foreground.png (adaptive foreground)
        fg_out = fg_icon.resize((fg_size, fg_size), Image.Resampling.LANCZOS)
        fg_out.save(os.path.join(out_dir, 'ic_launcher_foreground.png'), 'PNG')
        
        print(f'Saved mipmap icons for {folder} ({l_size}x{l_size}, fg: {fg_size}x{fg_size}) in {target_res}')

print('All icons generated successfully!')
