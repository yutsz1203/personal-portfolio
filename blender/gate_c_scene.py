"""
Gate C (Jersey Wall, Kit Art & Bookshelf Composition) Renderer.

Builds on the APPROVED Gate A (Var 1 Classic Symmetry, no chair, jerseys flanking
front window, career board on left wall) + APPROVED Gate B (Kai Tak Stadium night
vista with crisp 啟德, high-craft PBR wood/floor/rug, sculpted banker's lamp &
walnut turntable, CC0 props, high-tech monitors).

Binds:
  - High-res framed kit textures (`blender/assets/jerseys/*.png`) to Jersey_Canvas_01..04
  - All 8 real featured book covers (`blender/assets/book_covers/book_item_01..08.png`)
    to Book_Item_01..08 on the right-wall Bookshelf!

Renders 4 genuinely distinct variations (each capturing a Jersey Wall overview AND
a dedicated Bookshelf close-up).

Run headlessly:
    blender --background --python blender/gate_c_scene.py -- --samples 24
"""

import argparse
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
from render_variations import (  # noqa: E402
    add_box,
    add_cylinder,
    add_plane,
    aim_object_at,
    clear_scene,
    configure_camera,
    configure_cycles,
    make_simple_material,
)
from gate_b_v2_polish import (  # noqa: E402
    build_materials,
    build_polished_workstation,
    build_var1_pbr_shell,
    import_cc0_model,
    load_image_cached,
)

JERSEYS_DIR = os.path.join(BLENDER_DIR, "assets", "jerseys")
BOOKS_DIR = os.path.join(BLENDER_DIR, "assets", "book_covers")
STADIUM_IMG = os.path.join(BLENDER_DIR, "assets", "stadium-poster.png")


GATE_C_VARIATIONS = [
    {
        "id": "var-1",
        "title": "Var 1: Heirloom Oak Frames · Classic Leaning Gallery Shelf",
        "frame_style": "oak_heirloom",
        "shelf_leds": False,
        "shelf_density": "classic",
        "jersey_spot_energy": 44.0,
    },
    {
        "id": "var-2",
        "title": "Var 2: Matte Black + Brass Fillet · Warm LED-Lit Shelf",
        "frame_style": "black_brass_fillet",
        "shelf_leds": True,
        "shelf_density": "curated_props",
        "jersey_spot_energy": 52.0,
    },
    {
        "id": "var-3",
        "title": "Var 3: Brass-Lipped Walnut Frames · Dense Scholar's Library",
        "frame_style": "walnut_brass_lip",
        "shelf_leds": False,
        "shelf_density": "dense_library",
        "jersey_spot_energy": 56.0,
    },
    {
        "id": "var-4",
        "title": "Var 4: Deep Shadow-Box Backlit · Airy Museum LED Shelf",
        "frame_style": "deep_backlit",
        "shelf_leds": True,
        "shelf_density": "airy_museum",
        "jersey_spot_energy": 48.0,
    },
]


def make_image_surface_material(name, filepath, roughness=0.46, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    if emission_strength > 0.0:
        bsdf.inputs["Emission Strength"].default_value = emission_strength

    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = load_image_cached(filepath, "sRGB")
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if emission_strength > 0.0:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_gate_c_jerseys_and_career(mats, var_spec):
    jz = -2.23
    fstyle = var_spec["frame_style"]
    frame_mat = (
        mats["matte_black"]
        if fstyle == "black_brass_fillet"
        else mats["oak_dark"]
        if fstyle == "deep_backlit"
        else mats["oak_trim"]
    )
    frame_depth = 0.072 if fstyle == "deep_backlit" else 0.056

    jersey_files = [
        "chelsea-home.png",
        "japan-away.png",
        "hong-kong-home.png",
        "sturm-graz-home.png",
    ]
    slot_coords = [
        (-1.64, 1.98, jz),  # 01 Chelsea FC
        (1.64, 1.98, jz),   # 02 Japan
        (-1.64, 1.24, jz),  # 03 Hong Kong
        (1.64, 1.24, jz),   # 04 SK Sturm Graz
        (-1.64, 0.56, jz),  # 05 Expandable
        (1.64, 0.56, jz),   # 06 Expandable
    ]

    for idx, (sx, sy, sz) in enumerate(slot_coords, start=1):
        slot_empty = bpy.data.objects.new(f"Jersey_Slot_{idx:02d}", None)
        bpy.context.collection.objects.link(slot_empty)
        slot_empty.location = config.three_to_blender((sx, sy, sz))

        frame = add_box(
            f"Jersey_Frame_{idx:02d}",
            (sx, sy, sz),
            (0.54, 0.66, frame_depth),
            frame_mat,
            bevel=0.005,
        )
        frame.parent = slot_empty
        frame.matrix_parent_inverse = slot_empty.matrix_world.inverted()

        if idx <= 4:
            jmat = make_image_surface_material(
                f"Mat_Jersey_Art_{idx:02d}",
                os.path.join(JERSEYS_DIR, jersey_files[idx - 1]),
                roughness=0.38,
                emission_strength=0.08,
            )
        else:
            jmat = mats["jersey_empty"]

        canvas = add_plane(
            f"Jersey_Canvas_{idx:02d}",
            (sx, sy, sz + frame_depth / 2 + 0.003),
            0.45,
            0.57,
            "+Z",
            jmat,
        )
        canvas.parent = slot_empty
        canvas.matrix_parent_inverse = slot_empty.matrix_world.inverted()

        # Frame-style accents
        if idx <= 4 and fstyle == "black_brass_fillet":
            for bx, by, bw, bh in (
                (sx, sy + 0.292, 0.47, 0.010),
                (sx, sy - 0.292, 0.47, 0.010),
                (sx - 0.230, sy, 0.010, 0.594),
                (sx + 0.230, sy, 0.010, 0.594),
            ):
                fil = add_box(f"Jersey_Fillet_{idx}_{bx:.2f}_{by:.2f}", (bx, by, sz + frame_depth / 2 + 0.004), (bw, bh, 0.008), mats["brass"])
                fil.parent = slot_empty
                fil.matrix_parent_inverse = slot_empty.matrix_world.inverted()
        elif idx <= 4 and fstyle == "walnut_brass_lip":
            lip = add_box(f"Jersey_BrassLip_{idx:02d}", (sx, sy, sz - 0.006), (0.56, 0.68, 0.016), mats["brass"], bevel=0.002)
            lip.parent = slot_empty
            lip.matrix_parent_inverse = slot_empty.matrix_world.inverted()
        elif idx <= 4 and fstyle == "deep_backlit":
            halo = add_box(f"Jersey_BackGlow_{idx:02d}", (sx, sy, sz - 0.028), (0.57, 0.69, 0.008), mats["shelf_led"])
            halo.parent = slot_empty
            halo.matrix_parent_inverse = slot_empty.matrix_world.inverted()

        if idx > 4:
            frame.hide_render = True
            canvas.hide_render = True

    # Symmetrical Brass Picture Lights over Left & Right Columns
    for lx in (-1.64, 1.64):
        add_box(f"Jersey_PictureLight_{lx:.2f}", (lx, 2.40, jz + 0.11), (0.38, 0.026, 0.040), mats["brass"], bevel=0.003)

    # Joined single Hitbox_Jerseys
    hb_l = add_box("Hitbox_Jerseys", (-1.64, 1.60, jz + 0.08), (0.68, 1.52, 0.24), mats["hitbox"], hide_render=True)
    hb_r = add_box("Hitbox_Jerseys_R", (1.64, 1.60, jz + 0.08), (0.68, 1.52, 0.24), mats["hitbox"], hide_render=True)
    bpy.ops.object.select_all(action="DESELECT")
    hb_l.select_set(True)
    hb_r.select_set(True)
    bpy.context.view_layer.objects.active = hb_l
    bpy.ops.object.join()

    # Tabletop Magnetic Tactical Board on Left-Front of Desk (replaces left-wall Career Board)
    desk_y = 0.76
    desk_z = -1.45
    tx, ty, tz = -0.92, desk_y + 0.172, desk_z + 0.14

    board_root = bpy.data.objects.new("Tactical_Board_Root", None)
    bpy.context.collection.objects.link(board_root)

    # Build parts in local coordinates centered at (0,0,0), parent to root, then transform root
    board_parts = [
        add_box("Tactical_Board_Frame", (0.0, 0.0, 0.0), (0.38, 0.27, 0.018), mats["walnut"], bevel=0.004),
        add_box("Tactical_Board_Ledge", (0.0, -0.128, 0.018), (0.38, 0.016, 0.028), mats["oak_trim"], bevel=0.002),
        add_plane("Tactical_Board_Surface", (0.0, 0.0, 0.011), 0.34, 0.23, "+Z", mats["tactical_board"]),
    ]
    for sx in (-0.11, 0.11):
        strut = add_box(f"Tactical_Easel_Strut_{sx:+.2f}", (sx, -0.055, -0.055), (0.016, 0.20, 0.014), mats["oak_dark"], bevel=0.002)
        strut.rotation_euler = (math.radians(32.0), 0.0, 0.0)
        board_parts.append(strut)

    # 11 magnetic pucks in default 4-3-3 formation (local X in [-0.14, +0.14], Y in [-0.09, +0.09])
    default_433 = [
        (-0.135, 0.000),   # 01 GK
        (-0.075, -0.068),  # 02 LB
        (-0.082, -0.024),  # 03 LCB
        (-0.082, 0.024),   # 04 RCB
        (-0.075, 0.068),   # 05 RB
        (-0.015, 0.000),   # 06 DM
        (0.018, -0.048),   # 07 LCM
        (0.018, 0.048),    # 08 RCM
        (0.088, -0.066),   # 09 LW
        (0.105, 0.000),    # 10 ST
        (0.088, 0.066),    # 11 RW
    ]
    for p_idx, (px, py) in enumerate(default_433, start=1):
        pmat = (
            mats["puck_gold"]
            if p_idx == 1
            else mats["puck_parchment"]
            if p_idx <= 5
            else mats["puck_clay"]
        )
        puck = add_cylinder(
            f"Tactical_Puck_{p_idx:02d}",
            (px, py, 0.015),
            0.009,
            0.006,
            pmat,
            vertices=20,
            rot_euler=(math.radians(90.0), 0.0, 0.0),
        )
        board_parts.append(puck)

    for part in board_parts:
        part.parent = board_root

    board_root.location = config.three_to_blender((tx, ty, tz))
    board_root.rotation_mode = "XYZ"
    board_root.rotation_euler = (math.radians(-18.0), 0.0, math.radians(26.0))

    add_box("Hitbox_Career", (tx, desk_y + 0.18, tz), (0.44, 0.36, 0.30), mats["hitbox"], hide_render=True)


def build_desk_book_stacks(mats):
    """Build 2 horizontal hardcover stacks of 4 books each on the right-front of the desk."""
    desk_y = 0.76
    desk_z = -1.45
    desk_surface_y = desk_y + 0.055 / 2.0  # 0.7875

    spine_colors = [
        (0.32, 0.10, 0.09),  # Crimson cloth
        (0.09, 0.18, 0.28),  # Navy linen
        (0.14, 0.24, 0.17),  # Forest green
        (0.38, 0.25, 0.13),  # Saddle tan
        (0.17, 0.15, 0.14),  # Charcoal buckram
        (0.48, 0.35, 0.19),  # Ochre cloth
        (0.24, 0.13, 0.17),  # Burgundy
        (0.12, 0.20, 0.22),  # Slate teal
    ]
    spine_mats = [make_simple_material(f"Mat_DeskSpine_{idx}", c, roughness=0.60) for idx, c in enumerate(spine_colors)]

    b_w = 0.165
    b_h = 0.030
    b_d = 0.225

    stacks = [
        {"cx": 0.74, "cz": desk_z + 0.20, "base_yaw": -10.0, "yaws": [2.5, -3.0, 1.5, -2.0]},
        {"cx": 1.01, "cz": desk_z + 0.16, "base_yaw": -18.0, "yaws": [-2.0, 3.5, -1.5, 2.0]},
    ]

    for i in range(8):
        stack_idx = i // 4
        # i % 4 == 0 is the TOP book of its stack (index 01 and 05 are top books)
        pos_in_stack = 3 - (i % 4)
        st = stacks[stack_idx]
        yaw = st["base_yaw"] + st["yaws"][i % 4]
        bx = st["cx"] + (0.004 if (i % 2 == 0) else -0.004)
        bz = st["cz"] + (0.005 if (i % 3 == 0) else -0.003)
        by = desk_surface_y + pos_in_stack * b_h + b_h / 2.0

        book_body = add_box(
            f"Book_Item_{i + 1:02d}",
            (bx, by, bz),
            (b_w, b_h, b_d),
            spine_mats[i],
            rot_z_deg=yaw,
            bevel=0.002,
        )
        bpy.context.view_layer.update()

        rad = math.radians(yaw)
        pages = add_box(
            f"Book_Pages_{i + 1:02d}",
            (bx + math.cos(rad) * 0.005, by - 0.003, bz - math.sin(rad) * 0.005),
            (b_w - 0.008, b_h - 0.007, b_d - 0.008),
            mats["paper_cream"],
            rot_z_deg=yaw,
        )
        pages.parent = book_body
        pages.matrix_parent_inverse = book_body.matrix_world.inverted()

        cover_path = os.path.join(BOOKS_DIR, f"book_item_{i + 1:02d}.png")
        cmat = make_image_surface_material(f"Mat_Book_Cover_{i + 1:02d}", cover_path, roughness=0.38, emission_strength=0.04)
        cover_plane = add_plane(
            f"Book_Cover_{i + 1:02d}",
            (bx, by + b_h / 2.0 + 0.0012, bz),
            b_w - 0.006,
            b_d - 0.006,
            "+Y",
            cmat,
            yaw_deg=yaw,
        )
        cover_plane.parent = book_body
        cover_plane.matrix_parent_inverse = book_body.matrix_world.inverted()

    add_box("Hitbox_Bookshelf", (0.88, desk_surface_y + 0.09, desk_z + 0.18), (0.58, 0.24, 0.38), mats["hitbox"], hide_render=True)


def build_gate_c_lighting(var_spec):
    world = bpy.data.worlds.new("Study_World")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.008, 0.012, 0.022, 1.0)
    bg.inputs["Strength"].default_value = 0.14

    def add_light(name, light_type, pos_three, energy, color, size=0.6, spot_deg=60.0, spot_blend=0.5, target_three=None):
        ldata = bpy.data.lights.new(name=name, type=light_type)
        ldata.energy = energy
        ldata.color = color
        if light_type == "AREA":
            ldata.size = size
        elif light_type == "SPOT":
            ldata.spot_size = math.radians(spot_deg)
            ldata.spot_blend = spot_blend
            ldata.shadow_soft_size = 0.08
        elif light_type == "POINT":
            ldata.shadow_soft_size = 0.05
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        bpy.context.collection.objects.link(lobj)
        lobj.location = config.three_to_blender(pos_three)
        if target_three is not None:
            aim_object_at(lobj, target_three)
        return lobj

    add_light("Light_BankersLamp_Spot", "SPOT", (-1.02, 1.09, -1.64), 110.0, (1.0, 0.70, 0.30), spot_deg=92.0, spot_blend=0.55, target_three=(-0.86, 0.76, -1.42))
    add_light("Light_BankersLamp_Fill", "POINT", (-1.00, 1.02, -1.62), 26.0, (1.0, 0.70, 0.30))
    add_light("Light_Overhead_Warm", "AREA", (0.0, 2.80, -0.35), 88.0, (1.0, 0.78, 0.50), size=1.8, target_three=(0.0, 0.5, -0.9))
    add_light("Light_Stadium_Spill", "AREA", (0.0, 1.82, -2.14), 78.0, (0.58, 0.78, 1.0), size=2.2, target_three=(0.0, 0.82, -0.25))

    je = var_spec["jersey_spot_energy"]
    add_light("Light_Jerseys_L", "SPOT", (-1.64, 2.36, -1.78), je, (1.0, 0.84, 0.60), spot_deg=64.0, spot_blend=0.55, target_three=(-1.64, 1.58, -2.23))
    add_light("Light_Jerseys_R", "SPOT", (1.64, 2.36, -1.78), je, (1.0, 0.84, 0.60), spot_deg=64.0, spot_blend=0.55, target_three=(1.64, 1.58, -2.23))
    add_light("Light_Tactical_Board", "SPOT", (-0.62, 1.65, -0.95), 32.0, (1.0, 0.84, 0.60), spot_deg=54.0, spot_blend=0.55, target_three=(-0.92, 0.92, -1.31))
    add_light("Light_Book_Stacks", "SPOT", (0.92, 1.68, -0.95), 34.0, (1.0, 0.82, 0.58), spot_deg=56.0, spot_blend=0.55, target_three=(0.88, 0.86, -1.27))


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--samples", type=int, default=24)
    args = parser.parse_args(argv)

    out_dir = os.path.join(REPO_ROOT, "docs", "previews", "gate-c-jerseys-books")
    os.makedirs(out_dir, exist_ok=True)

    cam_overview = {"position": (0.0, 1.56, 2.08), "target": (0.0, 1.24, -1.40), "fov": 46.0}
    cam_shelf = {"position": (0.72, 1.34, -0.85), "target": (2.46, 1.28, -0.85), "fov": 48.0}

    for var_spec in GATE_C_VARIATIONS:
        clear_scene()
        mats = build_materials(STADIUM_IMG)
        mats["matte_black"] = make_simple_material("Mat_Matte_Black", (0.018, 0.018, 0.020), roughness=0.45, metallic=0.15)
        mats["paper_cream"] = make_simple_material("Mat_Paper_Cream", (0.76, 0.72, 0.64), roughness=0.78)
        mats["shelf_led"] = make_simple_material("Mat_Shelf_LED", (1.0, 0.82, 0.52), roughness=0.2, emission=(1.0, 0.78, 0.44), emission_strength=5.5)
        mats["tactical_board"] = make_simple_material("Mat_Tactical_Board", (0.04, 0.09, 0.065), roughness=0.68)
        mats["puck_gold"] = make_simple_material("Mat_Puck_Gold", (0.85, 0.64, 0.24), roughness=0.28, metallic=0.55)
        mats["puck_parchment"] = make_simple_material("Mat_Puck_Parchment", (0.82, 0.79, 0.72), roughness=0.36)
        mats["puck_clay"] = make_simple_material("Mat_Puck_Clay", (0.78, 0.34, 0.20), roughness=0.36)

        build_var1_pbr_shell(mats)
        build_polished_workstation(mats)
        build_gate_c_jerseys_and_career(mats, var_spec)
        build_desk_book_stacks(mats)
        build_gate_c_lighting(var_spec)

        # 1. Overview showing all 4 framed jerseys flanking Kai Tak window
        configure_cycles(samples=args.samples, width=880, height=550)
        bpy.context.scene.camera = configure_camera("Cam_Overview", cam_overview)
        out_j = os.path.join(out_dir, f"{var_spec['id']}-jerseys.png")
        bpy.context.scene.render.filepath = out_j
        print(f"[Gate C] Rendering {var_spec['id']} jerseys overview -> {out_j}")
        bpy.ops.render.render(write_still=True)

        # 2. Dedicated Bookshelf Close-Up showing real covers & shelf styling
        configure_cycles(samples=args.samples, width=640, height=550)
        bpy.context.scene.camera = configure_camera("Cam_Shelf", cam_shelf)
        out_b = os.path.join(out_dir, f"{var_spec['id']}-shelf.png")
        bpy.context.scene.render.filepath = out_b
        print(f"[Gate C] Rendering {var_spec['id']} bookshelf closeup -> {out_b}")
        bpy.ops.render.render(write_still=True)

    print("Gate C renders complete:", out_dir)


if __name__ == "__main__":
    main()
