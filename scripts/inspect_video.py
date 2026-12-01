import cv2
import numpy as np
import os

VIDEO_PATH = "public/character.mp4.mp4"
if not os.path.exists(VIDEO_PATH):
    VIDEO_PATH = "public/character.mp4"

cap = cv2.VideoCapture(VIDEO_PATH)
if not cap.isOpened():
    raise RuntimeError(f"Cannot open {VIDEO_PATH}")

frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
fps = cap.get(cv2.CAP_PROP_FPS)
width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
duration = frame_count / fps if fps > 0 else 0

print(f"Video: {VIDEO_PATH}")
print(f"Frames: {frame_count}, FPS: {fps:.3f}, Size: {width}x{height}, Duration: {duration:.3f}s")

frames = []
while True:
    ret, frame = cap.read()
    if not ret:
        break
    frames.append(frame)
cap.release()

actual_count = len(frames)
print(f"Actual decoded frames: {actual_count}")

# Sample background color from top-left, top-right, bottom-left, bottom-right corners
corners = []
for f in [frames[0], frames[actual_count // 2], frames[-1]]:
    h, w, _ = f.shape
    patches = [
        f[5:25, 5:25],
        f[5:25, w-25:w-5],
        f[h-25:h-5, 5:25],
        f[h-25:h-5, w-25:w-5],
    ]
    for p in patches:
        corners.append(np.median(p.reshape(-1, 3), axis=0))

bg_bgr = np.median(np.array(corners), axis=0).astype(int)
bg_rgb = (int(bg_bgr[2]), int(bg_bgr[1]), int(bg_bgr[0]))
bg_hex = f"#{bg_rgb[0]:02x}{bg_rgb[1]:02x}{bg_rgb[2]:02x}"
print(f"Detected background RGB: {bg_rgb}, Hex: {bg_hex}")

# Compute frame-to-frame L1 diff to see motion/pauses
diffs = []
for i in range(1, actual_count):
    d = np.mean(np.abs(frames[i].astype(np.float32) - frames[i-1].astype(np.float32)))
    diffs.append((i, d))

# Print every 5th frame diff or local minima
print("Frame-to-frame mean abs diff (sampled every 4 frames):")
for i in range(0, len(diffs), 4):
    idx, d = diffs[i]
    print(f"  frame {idx:3d}: diff={d:.3f}")

# Create a contact sheet of ~every 4th frame (or all frames if <= 200)
# Let's make a grid of thumbnails with frame numbers drawn on them
out_dir = r"C:\Users\salar\.gemini\antigravity\brain\78dc9f12-9de1-48f1-ba5c-3eebfd44e162\scratch"
os.makedirs(out_dir, exist_ok=True)

step = max(1, actual_count // 48)
selected = list(range(0, actual_count, step))
if (actual_count - 1) not in selected:
    selected.append(actual_count - 1)

cols = 8
rows = (len(selected) + cols - 1) // cols
tw, th = 160, int(160 * height / width)
sheet = np.zeros((rows * th, cols * tw, 3), dtype=np.uint8)

for k, idx in enumerate(selected):
    r, c = divmod(k, cols)
    thumb = cv2.resize(frames[idx], (tw, th))
    cv2.putText(thumb, f"F{idx}", (6, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)
    sheet[r*th:(r+1)*th, c*tw:(c+1)*tw] = thumb

sheet_path = os.path.join(out_dir, "contact_sheet.png")
cv2.imwrite(sheet_path, sheet)
print(f"Saved contact sheet ({len(selected)} frames, step={step}) to {sheet_path}")
