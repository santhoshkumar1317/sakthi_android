import os
from PIL import Image, ImageDraw

# Configuration
SOURCE_ICON = r"c:\Aaa\work\Data_Emperor\sakthi\src\assets\Sakthi Icon.png"
RES_DIR = r"c:\Aaa\work\Data_Emperor\sakthi\android\app\src\main\res"

# (size, folder_name)
LEGACY_ICONS = [
    (36, "mipmap-ldpi"),
    (48, "mipmap-mdpi"),
    (72, "mipmap-hdpi"),
    (96, "mipmap-xhdpi"),
    (144, "mipmap-xxhdpi"),
    (192, "mipmap-xxxhdpi"),
]

IOS_RES_DIR = r"c:\Aaa\work\Data_Emperor\sakthi\ios\sakthi\Images.xcassets\AppIcon.appiconset"

# (size, folder_name)
ADAPTIVE_FOREGROUND = [
    (81, "mipmap-ldpi"),
    (108, "mipmap-mdpi"),
    (162, "mipmap-hdpi"),
    (216, "mipmap-xhdpi"),
    (324, "mipmap-xxhdpi"),
    (432, "mipmap-xxxhdpi"),
]

# (size, filename)
IOS_ICONS = [
    (40, "icon-20@2x.png"),
    (60, "icon-20@3x.png"),
    (58, "icon-29@2x.png"),
    (87, "icon-29@3x.png"),
    (80, "icon-40@2x.png"),
    (120, "icon-40@3x.png"),
    (120, "icon-60@2x.png"),
    (180, "icon-60@3x.png"),
    (1024, "icon-1024.png"),
]

def resize_and_save(source_path, target_path, size, scale_factor=1.0):
    with Image.open(source_path) as img:
        if img.mode != 'RGBA':
            img = img.convert('RGBA')
        effective_size = int(size * scale_factor)
        w, h = img.size
        aspect = w / h
        if aspect == 1:
            resized_w, resized_h = effective_size, effective_size
        elif w > h:
            resized_w = effective_size
            resized_h = int(effective_size / aspect)
        else:
            resized_h = effective_size
            resized_w = int(effective_size * aspect)

        resized = img.resize((resized_w, resized_h), Image.Resampling.LANCZOS)
        new_img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        new_img.paste(resized, ((size - resized_w) // 2, (size - resized_h) // 2))
        new_img.save(target_path)
        print(f"Saved: {target_path} ({size}x{size}, scale={scale_factor})")


def make_round_icon(source_path, target_path, size, scale_factor=0.85):
    """Creates a circular (round) icon."""
    with Image.open(source_path) as img:
        if img.mode != 'RGBA':
            img = img.convert('RGBA')
        effective_size = int(size * scale_factor)
        w, h = img.size
        aspect = w / h
        if aspect == 1:
            resized_w, resized_h = effective_size, effective_size
        elif w > h:
            resized_w = effective_size
            resized_h = int(effective_size / aspect)
        else:
            resized_h = effective_size
            resized_w = int(effective_size * aspect)

        resized = img.resize((resized_w, resized_h), Image.Resampling.LANCZOS)

        # Canvas with transparent background
        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        canvas.paste(resized, ((size - resized_w) // 2, (size - resized_h) // 2))

        # Circular mask
        mask = Image.new("L", (size, size), 0)
        draw = ImageDraw.Draw(mask)
        draw.ellipse((0, 0, size - 1, size - 1), fill=255)
        canvas.putalpha(mask)

        canvas.save(target_path)
        print(f"Saved (round): {target_path} ({size}x{size})")


def main():
    if not os.path.exists(SOURCE_ICON):
        print(f"Error: Source icon not found at {SOURCE_ICON}")
        return

    print("Processing Legacy Icons (ic_launcher)...")
    for size, folder in LEGACY_ICONS:
        target_dir = os.path.join(RES_DIR, folder)
        os.makedirs(target_dir, exist_ok=True)
        resize_and_save(SOURCE_ICON, os.path.join(target_dir, "ic_launcher.png"), size, scale_factor=0.85)

    print("\nProcessing Round Icons (ic_launcher_round)...")
    for size, folder in LEGACY_ICONS:
        target_dir = os.path.join(RES_DIR, folder)
        os.makedirs(target_dir, exist_ok=True)
        make_round_icon(SOURCE_ICON, os.path.join(target_dir, "ic_launcher_round.png"), size, scale_factor=0.85)

    print("\nProcessing Adaptive Foreground Icons (ic_launcher_foreground)...")
    for size, folder in ADAPTIVE_FOREGROUND:
        target_dir = os.path.join(RES_DIR, folder)
        os.makedirs(target_dir, exist_ok=True)
        resize_and_save(SOURCE_ICON, os.path.join(target_dir, "ic_launcher_foreground.png"), size, scale_factor=0.65)

    print("\nProcessing iOS Icons...")
    for size, filename in IOS_ICONS:
        target_path = os.path.join(IOS_RES_DIR, filename)
        resize_and_save(SOURCE_ICON, target_path, size, scale_factor=1.0) # iOS icons usually fill the space

    print("\nDone! All icons generated from Sakthi Icon.png")


if __name__ == "__main__":
    main()

