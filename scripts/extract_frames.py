import cv2
import numpy as np
import os
import json

VIDEO_PATH = "public/character.mp4.mp4"
if not os.path.exists(VIDEO_PATH):
    VIDEO_PATH = "public/character.mp4"

OUT_DIR = "public/frames"
os.makedirs(OUT_DIR, exist_ok=True)

cap = cv2.VideoCapture(VIDEO_PATH)
if not cap.isOpened():
    raise RuntimeError(f"Cannot open {VIDEO_PATH}")

frames = []
while True:
    ret, frame = cap.read()
    if not ret:
        break
    frames.append(frame)
cap.release()

total = len(frames)
h, w, _ = frames[0].shape
print(f"Loaded {total} frames ({w}x{h}) from {VIDEO_PATH}")

# Sample exact edge/corner background color from center frame (F92) and first frame (F0)
edge_samples = []
for f in [frames[0], frames[92]]:
    edge_samples.append(f[0:10, 0:10].reshape(-1, 3))
    edge_samples.append(f[0:10, w - 10 : w].reshape(-1, 3))
    edge_samples.append(f[h - 10 : h, 0:10].reshape(-1, 3))
    edge_samples.append(f[h - 10 : h, w - 30 : w - 20].reshape(-1, 3))

all_edge = np.vstack(edge_samples)
bg_bgr = np.median(all_edge, axis=0).astype(int)
bg_rgb = (int(bg_bgr[2]), int(bg_bgr[1]), int(bg_bgr[0]))
bg_hex = f"#{bg_rgb[0]:02x}{bg_rgb[1]:02x}{bg_rgb[2]:02x}"
print(f"Exact edge background RGB: {bg_rgb}, Hex: {bg_hex}")


def angle_to_frame_and_flip(deg: float) -> tuple[int, bool]:
    deg = deg % 360.0
    if 90.0 <= deg <= 270.0:
        pts = [(90.0, 44), (135.0, 40), (180.0, 33), (225.0, 25), (270.0, 17)]
        flip = False
    else:
        shifted = deg if deg >= 270.0 else deg + 360.0
        pts = [(270.0, 17), (315.0, 25), (360.0, 33), (405.0, 40), (450.0, 44)]
        flip = 270.0 < shifted < 450.0
        deg = shifted

    for i in range(len(pts) - 1):
        a0, f0 = pts[i]
        a1, f1 = pts[i + 1]
        if a0 <= deg <= a1:
            t = (deg - a0) / (a1 - a0)
            return int(round(f0 + t * (f1 - f0))), flip
    return 33, flip


def blacken_hair(bgr: np.ndarray) -> np.ndarray:
    """Darken grey/silver hair highlights to natural black while preserving skin, eyes, and background."""
    img = bgr.astype(np.float32)
    B, G, R = img[:, :, 0], img[:, :, 1], img[:, :, 2]
    mx = np.maximum(np.maximum(R, G), B)
    mn = np.minimum(np.minimum(R, G), B)
    chroma = mx - mn

    skin = ((R > G) & (G > B) & ((R - B) > 20) & (mx > 85)).astype(np.float32)
    skin_density = cv2.GaussianBlur(skin, (41, 41), 12)
    red_bg = (((R - G) > 25) & ((R - B) > 25)).astype(np.float32)

    img_h, img_w = bgr.shape[:2]
    Y, X = np.ogrid[:img_h, :img_w]
    roi_y = np.clip((520 - Y) / 60.0, 0.0, 1.0) * np.clip((Y - 40) / 30.0, 0.0, 1.0)
    roi_x = np.clip((X - 640) / 40.0, 0.0, 1.0) * np.clip((1280 - X) / 40.0, 0.0, 1.0)
    roi = (roi_y * roi_x).astype(np.float32)

    hair_cand = (
        (chroma < 34) & (red_bg < 0.5) & (skin < 0.5) & (skin_density < 0.28)
    ).astype(np.float32)
    mask = cv2.GaussianBlur(hair_cand * roi, (7, 7), 1.8)

    target_v = np.where(mx > 32, 18.0 + (mx - 32.0) * 0.14, mx * 0.72)
    scale = np.clip(target_v / np.maximum(mx, 1.0), 0.12, 1.0)
    dark_bgr = img * scale[:, :, None]

    out = img * (1.0 - mask[:, :, None]) + dark_bgr * mask[:, :, None]
    return np.clip(out, 0, 255).astype(np.uint8)


NUM_FRAMES = 64
webp_params = [cv2.IMWRITE_WEBP_QUALITY, 92]

for i in range(NUM_FRAMES):
    deg = (i / NUM_FRAMES) * 360.0
    src_idx, flip = angle_to_frame_and_flip(deg)
    img = cv2.flip(frames[src_idx], 1) if flip else frames[src_idx]
    img = blacken_hair(img)
    out_path = os.path.join(OUT_DIR, f"frame_{i:02d}.webp")
    cv2.imwrite(out_path, img, webp_params)

center_src = 92
center_path = os.path.join(OUT_DIR, "center.webp")
cv2.imwrite(center_path, blacken_hair(frames[center_src]), webp_params)

meta = {
    "video": VIDEO_PATH,
    "width": w,
    "height": h,
    "total_frames": total,
    "background_hex": bg_hex,
    "background_rgb": list(bg_rgb),
    "center_source_frame": center_src,
    "compass_anchors": {
        "UP": "F17",
        "UP-LEFT": "F25",
        "LEFT": "F33",
        "DOWN-LEFT": "F40",
        "DOWN": "F44",
        "DOWN-RIGHT": "F40 (mirrored)",
        "RIGHT": "F33 (mirrored)",
        "UP-RIGHT": "F25 (mirrored)",
        "CENTER": f"F{center_src}",
    },
    "frames_count": NUM_FRAMES,
}
with open(os.path.join(OUT_DIR, "metadata.json"), "w") as f:
    json.dump(meta, f, indent=2)

print(f"Re-extracted {NUM_FRAMES} WebP frames + center.webp into {OUT_DIR}/")
