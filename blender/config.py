"""
Shared Football Study room geometry, deterministic mesh names, and camera presets.
Coordinates in this file are authored in Three.js Y-up right-handed meters and
converted to Blender Z-up via `three_to_blender` so `blender/` and
`src/lib/study/cameraPresets.ts` stay 1:1 synced.
"""

from typing import Dict, Tuple

Vec3 = Tuple[float, float, float]

# Room interior dimensions (Three.js Y-up meters)
ROOM_WIDTH = 4.10   # X in [-2.05, 2.05]
ROOM_DEPTH = 4.6    # Z in [-2.3, 2.3]
ROOM_HEIGHT = 2.95  # Y in [0.0, 2.95]

# Deterministic Mesh Names (SPEC.md Section 4.3)
MESH_NAMES = {
    "hitboxes": [
        "Hitbox_Workstation",
        "Hitbox_Career",
        "Hitbox_Bookshelf",
        "Hitbox_Jerseys",
    ],
    "screens": [
        "Screen_Left",
        "Screen_Center",
        "Screen_Right",
    ],
    "window": [
        "Window_Stadium_Plate",
        "Window_Glass",
    ],
    "lamp": [
        "Lamp_Hitbox",
        "Lamp_Shade",
        "Lamp_Glow_Pool",
    ],
    "audio": [
        "Audio_Speaker_Hitbox",
        "Audio_Speaker_LED",
        "Audio_Turntable_Platter",
        "Audio_Tonearm_Pivot",
    ],
    "tactical": [
        "Tactical_Board_Surface",
        *[f"Tactical_Puck_{i:02d}" for i in range(1, 12)],
    ],
    "jersey_slots": [f"Jersey_Slot_{i:02d}" for i in range(1, 7)],
    "jersey_frames": [f"Jersey_Frame_{i:02d}" for i in range(1, 7)],
    "jersey_canvases": [f"Jersey_Canvas_{i:02d}" for i in range(1, 7)],
    "books": [f"Book_Item_{i:02d}" for i in range(1, 9)],
}

# Synced 1:1 with src/lib/study/cameraPresets.ts
DESKTOP_OVERVIEW_START = {
    "position": (0.0, 1.34, 0.64),
    "target": (0.0, 1.34, -1.55),
    "fov": 47.6,
}

MOBILE_OVERVIEW_START = {
    "position": (0.0, 1.44, 1.36),
    "target": (0.0, 1.10, -1.55),
    "fov": 64.0,
}

DESKTOP_PRESETS: Dict[str, Dict[str, object]] = {
    "overview": {
        "position": (0.0, 1.32, 0.56),
        "target": (0.0, 1.34, -1.55),
        "fov": 47.6,
    },
    "workstation": {
        "position": (0.22, 1.18, 0.12),
        "target": (0.34, 1.06, -1.52),
        "fov": 40.0,
    },
    "career": {
        "position": (-0.42, 1.18, -0.58),
        "target": (-0.72, 0.94, -1.32),
        "fov": 38.0,
    },
    "bookshelf": {
        "position": (1.28, 1.24, -0.34),
        "target": (1.06, 0.88, -1.28),
        "fov": 40.0,
    },
    "jerseys": {
        "position": (0.48, 1.56, 1.28),
        "target": (0.38, 1.50, -2.23),
        "fov": 50.0,
    },
}

MOBILE_PRESETS: Dict[str, Dict[str, object]] = {
    "overview": {
        "position": (0.0, 1.40, 1.22),
        "target": (0.0, 1.10, -1.55),
        "fov": 64.0,
    },
    "workstation": {
        "position": (0.0, 1.24, 0.72),
        "target": (0.0, 0.74, -1.50),
        "fov": 56.0,
    },
    "career": {
        "position": (-0.62, 1.24, -0.45),
        "target": (-0.92, 0.72, -1.32),
        "fov": 54.0,
    },
    "bookshelf": {
        "position": (0.88, 1.28, -0.32),
        "target": (0.88, 0.68, -1.28),
        "fov": 54.0,
    },
    "jerseys": {
        "position": (0.0, 1.56, 1.55),
        "target": (0.0, 1.04, -2.23),
        "fov": 62.0,
    },
}


def three_to_blender(pos: Vec3) -> Vec3:
    """Convert Three.js (X right, Y up, Z toward viewer) to Blender (X right, Y forward, Z up)."""
    x, y, z = pos
    return (x, -z, y)


def size_three_to_blender(size: Vec3) -> Vec3:
    """Convert box dimensions (sx, sy_height, sz_depth) to Blender (sx, sz, sy)."""
    sx, sy, sz = size
    return (sx, sz, sy)
