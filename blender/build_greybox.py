"""
Phase 1 Greybox Football Study builder & poster renderer.
Run headlessly:
    blender --background --python blender/build_greybox.py

Produces:
    - public/scene/study-desktop.glb
    - public/scene/study-mobile.glb
    - public/scene/poster-desktop.png (converted to .webp by sharp)
    - public/scene/poster-mobile.png  (converted to .webp by sharp)
"""

import math
import os
import sys
import bpy
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BLENDER_DIR = os.path.dirname(os.path.abspath(__file__))
if BLENDER_DIR not in sys.path:
    sys.path.insert(0, BLENDER_DIR)

import config  # noqa: E402

OUT_DIR = os.path.join(REPO_ROOT, "public", "scene")
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(
    name,
    color,
    roughness=0.65,
    metallic=0.0,
    emission=None,
    emission_strength=0.0,
    alpha=1.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        if hasattr(mat, "blend_method"):
            mat.blend_method = "BLEND"
    return mat


def add_box(name, pos_three, size_three, mat, rot_z_deg=0.0, parent=None, hide_render=False):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=config.three_to_blender(pos_three))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = config.size_three_to_blender(size_three)
    if rot_z_deg != 0.0:
        obj.rotation_euler = (0.0, 0.0, math.radians(rot_z_deg))
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if mat is not None:
        obj.data.materials.append(mat)
    if parent is not None:
        obj.parent = parent
    if hide_render:
        obj.hide_render = True
    return obj


def add_cylinder(name, pos_three, radius, height, mat, vertices=24, parent=None):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices,
        radius=radius,
        depth=height,
        location=config.three_to_blender(pos_three),
    )
    obj = bpy.context.active_object
    obj.name = name
    if mat is not None:
        obj.data.materials.append(mat)
    if parent is not None:
        obj.parent = parent
    return obj


def add_plane(name, pos_three, width, height, normal_axis, mat, yaw_deg=0.0, parent=None):
    """
    Create a plane facing `normal_axis` in Three.js coordinates:
    '+Z' (facing viewer), '+X' (facing right), '-X' (facing left), '+Y' (facing up).
    """
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=config.three_to_blender(pos_three))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (width, height, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    # Default plane normal is Blender +Z (Three.js +Y)
    if normal_axis == "+Z":
        # Facing Three.js +Z = Blender -Y
        obj.rotation_euler = (math.radians(90.0), 0.0, math.radians(yaw_deg))
    elif normal_axis == "+X":
        # Facing Three.js +X = Blender +X
        obj.rotation_euler = (math.radians(90.0), 0.0, math.radians(90.0 + yaw_deg))
    elif normal_axis == "-X":
        # Facing Three.js -X = Blender -X
        obj.rotation_euler = (math.radians(90.0), 0.0, math.radians(-90.0 + yaw_deg))
    elif normal_axis == "+Y":
        obj.rotation_euler = (0.0, 0.0, math.radians(yaw_deg))

    if mat is not None:
        obj.data.materials.append(mat)
    if parent is not None:
        obj.parent = parent
    return obj


def build_materials():
    return {
        "oak_dark": make_material("Mat_Oak_Dark", (0.11, 0.075, 0.05), roughness=0.58),
        "oak_panel": make_material("Mat_Oak_Panel", (0.145, 0.095, 0.062), roughness=0.52),
        "oak_desk": make_material("Mat_Oak_Desk", (0.17, 0.11, 0.068), roughness=0.42),
        "floor_wood": make_material("Mat_Floor_Wood", (0.09, 0.062, 0.042), roughness=0.48),
        "plaster_dark": make_material("Mat_Plaster_Dark", (0.085, 0.078, 0.072), roughness=0.82),
        "ceiling": make_material("Mat_Ceiling", (0.065, 0.06, 0.056), roughness=0.88),
        "rug": make_material("Mat_Rug", (0.16, 0.11, 0.09), roughness=0.92),
        "metal_dark": make_material("Mat_Metal_Dark", (0.08, 0.08, 0.085), roughness=0.35, metallic=0.75),
        "brass": make_material("Mat_Brass", (0.68, 0.52, 0.24), roughness=0.28, metallic=0.85),
        "leather": make_material("Mat_Leather", (0.12, 0.07, 0.048), roughness=0.45),
        "lamp_emerald": make_material(
            "Mat_Lamp_Emerald",
            (0.08, 0.34, 0.20),
            roughness=0.22,
            emission=(0.14, 0.55, 0.32),
            emission_strength=1.4,
        ),
        "lamp_glow": make_material(
            "Mat_Lamp_Glow",
            (0.95, 0.72, 0.36),
            roughness=0.9,
            emission=(1.0, 0.72, 0.32),
            emission_strength=0.65,
            alpha=0.28,
        ),
        "screen_left": make_material(
            "Mat_Screen_Left",
            (0.04, 0.08, 0.11),
            roughness=0.18,
            emission=(0.14, 0.38, 0.45),
            emission_strength=1.0,
        ),
        "screen_center": make_material(
            "Mat_Screen_Center",
            (0.06, 0.06, 0.07),
            roughness=0.18,
            emission=(0.35, 0.25, 0.18),
            emission_strength=0.95,
        ),
        "screen_right": make_material(
            "Mat_Screen_Right",
            (0.04, 0.11, 0.08),
            roughness=0.18,
            emission=(0.12, 0.46, 0.26),
            emission_strength=1.0,
        ),
        "stadium_plate": make_material(
            "Mat_Stadium_Plate",
            (0.03, 0.06, 0.12),
            roughness=0.4,
            emission=(0.16, 0.28, 0.44),
            emission_strength=1.15,
        ),
        "stadium_pitch": make_material(
            "Mat_Stadium_Pitch",
            (0.05, 0.24, 0.12),
            roughness=0.5,
            emission=(0.14, 0.48, 0.22),
            emission_strength=1.25,
        ),
        "floodlight": make_material(
            "Mat_Floodlight",
            (0.92, 0.95, 1.0),
            roughness=0.1,
            emission=(0.95, 0.97, 1.0),
            emission_strength=6.0,
        ),
        "glass": make_material("Mat_Window_Glass", (0.7, 0.8, 0.9), roughness=0.08, alpha=0.12),
        "audio_led": make_material(
            "Mat_Audio_LED",
            (0.85, 0.45, 0.25),
            roughness=0.2,
            emission=(0.95, 0.52, 0.28),
            emission_strength=2.2,
        ),
        "board_bg": make_material("Mat_Board_BG", (0.14, 0.13, 0.12), roughness=0.75),
        "board_card": make_material("Mat_Board_Card", (0.78, 0.74, 0.67), roughness=0.65),
        "hitbox": make_material("Mat_Hitbox", (1.0, 0.5, 0.2), roughness=0.5, alpha=0.0),
        "jersey_chelsea": make_material("Mat_Jersey_Chelsea", (0.04, 0.22, 0.58), roughness=0.55),
        "jersey_japan": make_material("Mat_Jersey_Japan", (0.86, 0.87, 0.90), roughness=0.55),
        "jersey_hk": make_material("Mat_Jersey_HK", (0.68, 0.08, 0.14), roughness=0.55),
        "jersey_sturm": make_material("Mat_Jersey_Sturm", (0.16, 0.16, 0.17), roughness=0.55),
        "jersey_empty": make_material("Mat_Jersey_Empty", (0.18, 0.16, 0.14), roughness=0.65),
    }


def build_room_shell(mats):
    w, d, h = config.ROOM_WIDTH, config.ROOM_DEPTH, config.ROOM_HEIGHT
    # Floor & Rug
    add_box("Room_Floor", (0.0, -0.05, 0.0), (w + 0.2, 0.1, d + 0.2), mats["floor_wood"])
    add_box("Study_Rug", (0.0, 0.008, -0.45), (3.2, 0.016, 2.5), mats["rug"])
    # Ceiling
    add_box("Room_Ceiling", (0.0, h + 0.05, 0.0), (w + 0.2, 0.1, d + 0.2), mats["ceiling"])

    # Left & Right & Front walls
    add_box("Wall_Left", (-w / 2 - 0.05, h / 2, 0.0), (0.1, h, d + 0.2), mats["plaster_dark"])
    add_box("Wall_Right", (w / 2 + 0.05, h / 2, 0.0), (0.1, h, d + 0.2), mats["plaster_dark"])
    add_box("Wall_Front", (0.0, h / 2, d / 2 + 0.05), (w + 0.2, h, 0.1), mats["plaster_dark"])

    # Wainscoting (dark oak lower wall paneling on left/right)
    add_box("Wainscot_Left", (-w / 2 + 0.02, 0.55, 0.0), (0.04, 1.1, d), mats["oak_panel"])
    add_box("Wainscot_Right", (w / 2 - 0.02, 0.55, 0.0), (0.04, 1.1, d), mats["oak_panel"])

    # Back wall with panoramic window opening: X in [-1.25, 1.25], Y in [0.85, 2.55]
    z_back = -d / 2
    add_box("Wall_Back_Left", (-1.975, h / 2, z_back - 0.05), (1.45, h, 0.1), mats["oak_panel"])
    add_box("Wall_Back_Right", (1.975, h / 2, z_back - 0.05), (1.45, h, 0.1), mats["oak_panel"])
    add_box("Wall_Back_Bottom", (0.0, 0.425, z_back - 0.05), (2.5, 0.85, 0.1), mats["oak_panel"])
    add_box("Wall_Back_Top", (0.0, 2.75, z_back - 0.05), (2.5, 0.40, 0.1), mats["oak_panel"])

    # Window frame & mullions
    add_box("Window_Sill", (0.0, 0.85, z_back + 0.04), (2.62, 0.06, 0.18), mats["oak_dark"])
    add_box("Window_Header", (0.0, 2.55, z_back + 0.02), (2.62, 0.06, 0.12), mats["oak_dark"])
    for mx in (-1.25, -0.42, 0.42, 1.25):
        add_box(f"Window_Mullion_{mx:.2f}", (mx, 1.70, z_back + 0.01), (0.05, 1.70, 0.08), mats["oak_dark"])

    # Window_Glass & Window_Stadium_Plate (deterministic names)
    add_plane("Window_Glass", (0.0, 1.70, z_back - 0.02), 2.50, 1.70, "+Z", mats["glass"])
    add_plane("Window_Stadium_Plate", (0.0, 1.70, z_back - 0.55), 3.40, 2.20, "+Z", mats["stadium_plate"])

    # Simple greybox stadium silhouette behind window (pitch glow + 2 floodlight banks)
    add_box("Stadium_Pitch_Glow", (0.0, 1.12, z_back - 0.50), (2.40, 0.24, 0.04), mats["stadium_pitch"])
    add_box("Stadium_Stand_Left", (-0.95, 1.48, z_back - 0.48), (0.85, 0.45, 0.05), mats["metal_dark"])
    add_box("Stadium_Stand_Right", (0.95, 1.48, z_back - 0.48), (0.85, 0.45, 0.05), mats["metal_dark"])
    add_box("Stadium_Floodlight_L", (-0.82, 2.18, z_back - 0.46), (0.36, 0.10, 0.04), mats["floodlight"])
    add_box("Stadium_Floodlight_R", (0.82, 2.18, z_back - 0.46), (0.36, 0.10, 0.04), mats["floodlight"])


def build_workstation(mats):
    desk_z = -1.45
    desk_y = 0.76

    # Desk tabletop + pedestals
    add_box("Desk_Top", (0.0, desk_y, desk_z), (2.30, 0.055, 0.86), mats["oak_desk"])
    add_box("Desk_Pedestal_L", (-0.92, desk_y / 2 - 0.02, desk_z), (0.40, desk_y - 0.04, 0.74), mats["oak_dark"])
    add_box("Desk_Pedestal_R", (0.92, desk_y / 2 - 0.02, desk_z), (0.40, desk_y - 0.04, 0.74), mats["oak_dark"])
    add_box("Desk_Mat", (0.0, desk_y + 0.031, desk_z + 0.16), (0.88, 0.006, 0.36), mats["leather"])
    add_box("Desk_Keyboard", (0.0, desk_y + 0.044, desk_z + 0.16), (0.36, 0.018, 0.13), mats["metal_dark"])
    add_box("Desk_Mouse", (0.26, desk_y + 0.042, desk_z + 0.18), (0.065, 0.024, 0.11), mats["metal_dark"])

    # Executive study chair silhouette
    chair_x, chair_z = 0.16, -0.78
    add_box("Chair_Seat", (chair_x, 0.47, chair_z), (0.52, 0.08, 0.50), mats["leather"], rot_z_deg=-14)
    add_box("Chair_Back", (chair_x + 0.05, 0.82, chair_z + 0.22), (0.50, 0.66, 0.08), mats["leather"], rot_z_deg=-14)
    add_cylinder("Chair_Post", (chair_x, 0.25, chair_z), 0.035, 0.42, mats["metal_dark"])
    add_cylinder("Chair_Base", (chair_x, 0.05, chair_z), 0.30, 0.06, mats["metal_dark"])

    # Triple Monitors (Screen_Left, Screen_Center, Screen_Right)
    mon_y = desk_y + 0.35
    monitors = [
        ("Screen_Left", (-0.56, mon_y, desk_z - 0.13), 0.48, 0.29, 18.0, mats["screen_left"]),
        ("Screen_Center", (0.0, mon_y + 0.02, desk_z - 0.22), 0.58, 0.34, 0.0, mats["screen_center"]),
        ("Screen_Right", (0.56, mon_y, desk_z - 0.13), 0.48, 0.29, -18.0, mats["screen_right"]),
    ]
    for screen_name, pos, w, h, yaw, screen_mat in monitors:
        # Bezel behind screen
        bezel_name = screen_name.replace("Screen_", "Monitor_Bezel_")
        add_box(bezel_name, pos, (w + 0.035, h + 0.035, 0.03), mats["metal_dark"], rot_z_deg=yaw)
        # Stand
        stand_name = screen_name.replace("Screen_", "Monitor_Stand_")
        add_box(stand_name, (pos[0], desk_y + 0.16, pos[2] - 0.02), (0.05, 0.30, 0.04), mats["metal_dark"], rot_z_deg=yaw)
        # Front emissive screen plane slightly proud of bezel
        rad = math.radians(yaw)
        off_x = math.sin(rad) * 0.018
        off_z = math.cos(rad) * 0.018
        add_plane(
            screen_name,
            (pos[0] + off_x, pos[1], pos[2] + off_z),
            w,
            h,
            "+Z",
            screen_mat,
            yaw_deg=yaw,
        )

    # Green Banker's Lamp (Lamp_Hitbox, Lamp_Shade, Lamp_Glow_Pool)
    lx, lz = -0.94, desk_z - 0.04
    add_cylinder("Lamp_Base", (lx, desk_y + 0.04, lz), 0.08, 0.03, mats["brass"])
    add_cylinder("Lamp_Stem", (lx, desk_y + 0.20, lz), 0.014, 0.30, mats["brass"])
    add_box("Lamp_Shade", (lx, desk_y + 0.35, lz + 0.02), (0.24, 0.09, 0.13), mats["lamp_emerald"], rot_z_deg=14)
    add_plane("Lamp_Glow_Pool", (lx + 0.04, desk_y + 0.031, lz + 0.08), 0.56, 0.48, "+Y", mats["lamp_glow"])
    add_box("Lamp_Hitbox", (lx, desk_y + 0.22, lz), (0.30, 0.42, 0.26), mats["hitbox"], hide_render=True)

    # Vintage Desk Speaker / Turntable (Audio_Speaker_Hitbox, Audio_Speaker_LED, Audio_Turntable_Platter)
    ax, az = 0.94, desk_z + 0.02
    add_box("Audio_Turntable_Body", (ax, desk_y + 0.075, az), (0.34, 0.09, 0.28), mats["oak_dark"], rot_z_deg=-10)
    add_cylinder("Audio_Turntable_Platter", (ax - 0.02, desk_y + 0.13, az), 0.11, 0.018, mats["metal_dark"])
    add_box("Audio_Speaker_LED", (ax + 0.11, desk_y + 0.08, az + 0.145), (0.024, 0.014, 0.014), mats["audio_led"], rot_z_deg=-10)
    add_box("Audio_Speaker_Hitbox", (ax, desk_y + 0.12, az), (0.40, 0.24, 0.34), mats["hitbox"], hide_render=True)

    # Workstation Zone Hitbox
    add_box("Hitbox_Workstation", (0.0, 1.04, desk_z), (2.36, 1.12, 0.96), mats["hitbox"], hide_render=True)


def build_career_board(mats):
    cx, cy, cz = -1.98, 1.62, -2.23
    # Outer dark-oak frame + cork/linen backing
    add_box("Career_Board_Frame", (cx, cy, cz), (0.96, 1.18, 0.05), mats["oak_dark"])
    add_box("Career_Board_Backing", (cx, cy, cz + 0.024), (0.86, 1.08, 0.02), mats["board_bg"])
    # Pinned credential cards
    cards = [
        (cx - 0.19, cy + 0.28, 0.34, 0.24),
        (cx + 0.19, cy + 0.25, 0.34, 0.28),
        (cx - 0.16, cy - 0.06, 0.38, 0.26),
        (cx + 0.20, cy - 0.14, 0.32, 0.24),
        (cx - 0.02, cy - 0.38, 0.62, 0.16),
    ]
    for idx, (px, py, pw, ph) in enumerate(cards, start=1):
        add_box(f"Career_Card_{idx:02d}", (px, py, cz + 0.038), (pw, ph, 0.01), mats["board_card"])

    add_box("Hitbox_Career", (cx, cy, cz + 0.08), (1.08, 1.28, 0.22), mats["hitbox"], hide_render=True)


def build_bookshelf(mats):
    bx, bz = 2.48, -0.85
    shelf_w = 1.56  # along Z
    shelf_h = 2.34
    shelf_d = 0.38  # along X

    # Outer frame & back panel
    add_box("Bookshelf_Back", (bx + shelf_d / 2 - 0.02, shelf_h / 2, bz), (0.04, shelf_h, shelf_w), mats["oak_dark"])
    add_box("Bookshelf_Side_N", (bx, shelf_h / 2, bz - shelf_w / 2), (shelf_d, shelf_h, 0.05), mats["oak_dark"])
    add_box("Bookshelf_Side_S", (bx, shelf_h / 2, bz + shelf_w / 2), (shelf_d, shelf_h, 0.05), mats["oak_dark"])

    shelf_ys = [0.12, 0.56, 1.00, 1.44, 1.88, 2.32]
    for idx, sy in enumerate(shelf_ys):
        add_box(f"Bookshelf_Plank_{idx:02d}", (bx, sy, bz), (shelf_d, 0.04, shelf_w), mats["oak_panel"])

    # 8 Clickable Featured Books (Book_Item_01..08) on eye-level shelves (y=1.00 and y=1.44)
    book_colors = [
        (0.62, 0.18, 0.14),
        (0.16, 0.32, 0.48),
        (0.76, 0.54, 0.22),
        (0.14, 0.42, 0.28),
        (0.55, 0.24, 0.18),
        (0.22, 0.24, 0.34),
        (0.68, 0.44, 0.24),
        (0.32, 0.28, 0.24),
    ]
    for i in range(8):
        shelf_base = 1.46 if i < 4 else 1.02
        col = i % 4
        z_pos = bz - 0.48 + col * 0.32
        b_h = 0.28 + (i % 3) * 0.02
        b_mat = make_material(f"Mat_Book_{i + 1:02d}", book_colors[i], roughness=0.5)
        add_box(
            f"Book_Item_{i + 1:02d}",
            (bx - 0.04, shelf_base + b_h / 2, z_pos),
            (0.22, b_h, 0.065),
            b_mat,
        )

    # Decorative filler book clusters on upper/lower shelves
    filler_mat = make_material("Mat_Book_Filler", (0.24, 0.20, 0.17), roughness=0.72)
    for shelf_base in (0.14, 0.58, 1.90):
        for k in range(5):
            z_pos = bz - 0.58 + k * 0.28
            add_box(
                f"Book_Filler_{int(shelf_base * 100)}_{k}",
                (bx - 0.04, shelf_base + 0.14, z_pos),
                (0.20, 0.26, 0.18),
                filler_mat,
            )

    add_box("Hitbox_Bookshelf", (bx - 0.04, 1.24, bz), (0.52, 2.38, 1.66), mats["hitbox"], hide_render=True)


def build_jersey_wall(mats):
    jx = -2.63
    # 6 expandable slots: 01..04 form a balanced 2x2 gallery; 05..06 extend right column
    slot_coords = [
        (-0.98, 1.92),  # 01 Chelsea FC
        (-0.24, 1.92),  # 02 Japan
        (-0.98, 1.18),  # 03 Hong Kong
        (-0.24, 1.18),  # 04 SK Sturm Graz
        (0.50, 1.92),   # 05 Expandable slot
        (0.50, 1.18),   # 06 Expandable slot
    ]
    canvas_mats = [
        mats["jersey_chelsea"],
        mats["jersey_japan"],
        mats["jersey_hk"],
        mats["jersey_sturm"],
        mats["jersey_empty"],
        mats["jersey_empty"],
    ]

    for idx, (sz, sy) in enumerate(slot_coords, start=1):
        slot_empty = bpy.data.objects.new(f"Jersey_Slot_{idx:02d}", None)
        bpy.context.collection.objects.link(slot_empty)
        slot_empty.location = config.three_to_blender((jx, sy, sz))

        # Shadow-box frame
        frame = add_box(
            f"Jersey_Frame_{idx:02d}",
            (jx, sy, sz),
            (0.055, 0.64, 0.52),
            mats["oak_dark"],
        )
        frame.parent = slot_empty
        frame.matrix_parent_inverse = slot_empty.matrix_world.inverted()

        # Runtime-swappable kit canvas plane facing +X
        canvas = add_plane(
            f"Jersey_Canvas_{idx:02d}",
            (jx + 0.032, sy, sz),
            0.44,
            0.55,
            "+X",
            canvas_mats[idx - 1],
        )
        canvas.parent = slot_empty
        canvas.matrix_parent_inverse = slot_empty.matrix_world.inverted()

    add_box("Hitbox_Jerseys", (jx + 0.08, 1.55, -0.60), (0.28, 1.56, 1.65), mats["hitbox"], hide_render=True)


def build_lighting():
    # World night ambience
    world = bpy.data.worlds.new("Study_World")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.015, 0.018, 0.028, 1.0)
    bg.inputs["Strength"].default_value = 0.35

    def add_light(name, light_type, pos_three, energy, color, size=0.6):
        ldata = bpy.data.lights.new(name=name, type=light_type)
        ldata.energy = energy
        ldata.color = color
        if light_type == "AREA":
            ldata.size = size
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        bpy.context.collection.objects.link(lobj)
        lobj.location = config.three_to_blender(pos_three)
        return lobj

    # Warm banker's lamp pool
    add_light("Light_BankersLamp", "POINT", (-0.90, 1.06, -1.42), 55.0, (1.0, 0.72, 0.36))
    # Overhead warm study key
    key = add_light("Light_Overhead_Warm", "AREA", (0.0, 2.75, -0.40), 110.0, (1.0, 0.80, 0.58), size=1.8)
    key.rotation_euler = (0.0, 0.0, 0.0)
    # Cool stadium floodlight spill through window
    win = add_light("Light_Stadium_Spill", "AREA", (0.0, 1.85, -2.18), 65.0, (0.62, 0.78, 1.0), size=2.1)
    win.rotation_euler = (math.radians(90.0), 0.0, 0.0)
    # Soft accent fills for jersey wall & bookshelf
    add_light("Light_Jersey_Accent", "POINT", (-1.80, 2.35, -0.60), 42.0, (1.0, 0.84, 0.65))
    add_light("Light_Bookshelf_Accent", "POINT", (1.65, 2.35, -0.85), 42.0, (1.0, 0.82, 0.62))


def configure_camera(name, preset):
    cam_data = bpy.data.cameras.new(name=name)
    cam_data.sensor_fit = "VERTICAL"
    cam_data.angle = math.radians(preset["fov"])
    cam_data.clip_start = 0.05
    cam_data.clip_end = 50.0
    cam_obj = bpy.data.objects.new(name, cam_data)
    bpy.context.collection.objects.link(cam_obj)

    pos = Vector(config.three_to_blender(preset["position"]))
    target = Vector(config.three_to_blender(preset["target"]))
    cam_obj.location = pos
    direction = target - pos
    rot_quat = direction.to_track_quat("-Z", "Y")
    cam_obj.rotation_euler = rot_quat.to_euler()
    return cam_obj


def render_poster(cam_obj, width, height, out_png):
    scene = bpy.context.scene
    scene.camera = cam_obj
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = out_png
    scene.view_settings.view_transform = "AgX" if "AgX" in [
        item.identifier for item in scene.view_settings.bl_rna.properties["view_transform"].enum_items
    ] else "Filmic"
    bpy.ops.render.render(write_still=True)


def export_glb(out_path):
    # Hide cameras & lights from GLB or keep lights out so Three.js controls greybox lights cleanly
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_lights=False,
        export_cameras=False,
        export_materials="EXPORT",
    )


def main():
    clear_scene()
    mats = build_materials()
    build_room_shell(mats)
    build_workstation(mats)
    build_career_board(mats)
    build_bookshelf(mats)
    build_jersey_wall(mats)
    build_lighting()

    # Export greybox GLBs (desktop + mobile share greybox geometry in Phase 1)
    desktop_glb = os.path.join(OUT_DIR, "study-desktop.glb")
    mobile_glb = os.path.join(OUT_DIR, "study-mobile.glb")
    export_glb(desktop_glb)
    export_glb(mobile_glb)

    # Render exact camera-matched overview start posters
    cam_desktop = configure_camera("Cam_Desktop_Start", config.DESKTOP_OVERVIEW_START)
    render_poster(cam_desktop, 1440, 900, os.path.join(OUT_DIR, "poster-desktop.png"))

    cam_mobile = configure_camera("Cam_Mobile_Start", config.MOBILE_OVERVIEW_START)
    render_poster(cam_mobile, 780, 1688, os.path.join(OUT_DIR, "poster-mobile.png"))

    print("Greybox build complete:", OUT_DIR)


if __name__ == "__main__":
    main()
