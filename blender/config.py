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

# Deterministic Mesh Names (SPEC-V2-INTERACTION.md Section 6.2)
MESH_NAMES = {
    "hitboxes": [
        "Hitbox_About_MacBook",
        "Hitbox_Projects_Desk",
        "Hitbox_Skills_Clipboard",
        "Hitbox_Books_Stack",
        "Hitbox_Collections_LeftWall",
        "Hitbox_Collections_Tickets",
        "Hitbox_Collections_BestXI",
    ],
    "screens": [
        "Screen_MacBook",
        "Screen_Ultrawide",
        "Screen_Vertical",
    ],
    "programmes": [
        "Programme_Rack",
        *[f"Programme_Item_{i:02d}" for i in range(1, 7)],
    ],
    "skills": [
        "SquadSheet_Paper",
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
        "Audio_Radio_Hitbox",
        "Audio_Radio_Dial",
        "Audio_Radio_Needle",
        "Audio_Radio_Knob",
    ],
    "jersey_slots": [f"Jersey_Slot_{i:02d}" for i in range(1, 9)],
    "jersey_frames": [f"Jersey_Frame_{i:02d}" for i in range(1, 9)],
    "jersey_canvases": [f"Jersey_Canvas_{i:02d}" for i in range(1, 9)],
    "scarves": [f"Scarf_Slot_{i:02d}" for i in range(1, 5)],
    "tickets": [
        "Pinboard_Frame",
        *[f"Ticket_Stub_{i:02d}" for i in range(1, 7)],
    ],
    "bestxi": [
        "BestXI_Board_Frame",
        "BestXI_Pitch_Canvas",
        *[f"BestXI_Magnet_{i:02d}" for i in range(1, 12)],
    ],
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
    "about": {
        "position": (-0.30, 1.07, -0.84),
        "target": (-0.52, 0.90, -1.45),
        "fov": 32.0,
    },
    "projects": {
        "position": (0.12, 1.10, -0.32),
        "target": (0.14, 1.00, -1.62),
        "fov": 38.0,
    },
    "skills": {
        "position": (-0.74, 1.30, -0.86),
        "target": (-0.92, 0.80, -1.22),
        "fov": 34.0,
    },
    "books": {
        "position": (1.14, 1.24, -0.44),
        "target": (0.90, 0.88, -1.32),
        "fov": 38.0,
    },
    "collections-jerseys": {
        "position": (0.72, 1.58, 1.18),
        "target": (-1.05, 1.54, -1.15),
        "fov": 56.0,
    },
    "collections-tickets": {
        "position": (0.48, 1.56, -1.18),
        "target": (2.00, 1.56, -1.18),
        "fov": 40.0,
    },
    "collections-bestxi": {
        "position": (0.48, 1.56, 0.08),
        "target": (2.00, 1.56, 0.08),
        "fov": 40.0,
    },
}

MOBILE_PRESETS: Dict[str, Dict[str, object]] = {
    "overview": {
        "position": (0.0, 1.40, 1.22),
        "target": (0.0, 1.10, -1.55),
        "fov": 64.0,
    },
    "about": {
        "position": (-0.26, 1.09, -0.68),
        "target": (-0.52, 0.82, -1.45),
        "fov": 46.0,
    },
    "projects": {
        "position": (0.14, 1.22, 0.54),
        "target": (0.14, 0.80, -1.62),
        "fov": 56.0,
    },
    "skills": {
        "position": (-0.70, 1.36, -0.74),
        "target": (-0.92, 0.70, -1.22),
        "fov": 48.0,
    },
    "books": {
        "position": (0.88, 1.28, -0.32),
        "target": (0.88, 0.68, -1.28),
        "fov": 54.0,
    },
    "collections-jerseys": {
        "position": (0.72, 1.56, 1.10),
        "target": (-1.20, 1.35, -1.15),
        "fov": 66.0,
    },
    "collections-tickets": {
        "position": (-0.15, 1.56, -1.18),
        "target": (2.00, 1.30, -1.18),
        "fov": 62.0,
    },
    "collections-bestxi": {
        "position": (-0.15, 1.56, 0.08),
        "target": (2.00, 1.30, 0.08),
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
