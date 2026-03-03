import os
from PIL import Image

# Configuration
SOURCE_ICON = r"c:\Aaa\work\Data_Emperor\sakthi\src\assets\Sakthi Logo.png"
RES_DIR = r"c:\Aaa\work\Data_Emperor\sakthi\android\app\src\main\res"

# (size, folder_name)
LEGACY_ICONS = [
    (48, "mipmap-mdpi"),
    (72, "mipmap-hdpi"),
    (96, "mipmap-xhdpi"),
    (144, "mipmap-xxhdpi"),
    (192, "mipmap-xxxhdpi"),
]

# (size, folder_name)
ADAPTIVE_FOREGROUND = [
    (108, "mipmap-mdpi"),
    (162, "mipmap-hdpi"),
    (216, "mipmap-xhdpi"),
    (324, "mipmap-xxhdpi"),
    (432, "mipmap-xxxhdpi"),
]

def resize_and_save(source_path, target_path, size, scale_factor=1.0):
    with Image.open(source_path) as img:
        # Scale the size based on scale_factor to fit in safe zone
        effective_size = int(size * scale_factor)
        
        # Calculate aspect ratio
        w, h = img.size
        aspect = w / h
        
        if aspect == 1:
             resized_w, resized_h = effective_size, effective_size
        else:
            if w > h:
                resized_w = effective_size
                resized_h = int(effective_size / aspect)
            else:
                resized_h = effective_size
                resized_w = int(effective_size * aspect)
            
        resized = img.resize((resized_w, resized_h), Image.Resampling.LANCZOS)
        
        # Create full size canvas and center the resized image
        new_img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        new_img.paste(resized, ((size - resized_w) // 2, (size - resized_h) // 2))
            
        new_img.save(target_path)
        print(f"Saved: {target_path} ({size}x{size}, scale={scale_factor})")

def main():
    if not os.path.exists(SOURCE_ICON):
        print(f"Error: Source icon not found at {SOURCE_ICON}")
        return

    # Process Legacy Icons - Using 0.8 scale for slight padding
    print("Processing Legacy Icons...")
    for size, folder in LEGACY_ICONS:
        target_dir = os.path.join(RES_DIR, folder)
        if not os.path.exists(target_dir):
            os.makedirs(target_dir)
        target_path = os.path.join(target_dir, "ic_launcher.png")
        resize_and_save(SOURCE_ICON, target_path, size, scale_factor=0.85)

    # Process Adaptive Foreground Icons - Using 0.65 scale to fit in 72/108 safe zone
    print("\nProcessing Adaptive Foreground Icons...")
    for size, folder in ADAPTIVE_FOREGROUND:
        target_dir = os.path.join(RES_DIR, folder)
        if not os.path.exists(target_dir):
            os.makedirs(target_dir)
        target_path = os.path.join(target_dir, "ic_launcher_foreground.png")
        resize_and_save(SOURCE_ICON, target_path, size, scale_factor=0.65)

if __name__ == "__main__":
    main()
