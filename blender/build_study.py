"""
Phase 2 Production Football Study Builder, Poster Renderer & Cycles Lightmap Baker.

Integrates the user-approved Natural Redesign Var 2:
  - Warm taupe-charcoal limewash plaster walls (`painted_plaster_wall`) + calm
    matte wainscoting (`fine_grained_wood`) + satin American walnut desk
    (`american_walnut_veneer`) with matching walnut drawer fronts
  - Pleated slate-oatmeal linen curtains (`rough_linen`) + cast-iron radiator
  - Deep jewel-emerald banker's lamp + chiaroscuro golden lighting
  - Moody night-graded Kai Tak Stadium vista (`stadium-poster.png`)
  - All 4 real framed football shirts (`Jersey_Slot_01..06`, zero neon halo strips)
  - 8 cloth-bound hardcover books (`Book_Item_01..08`) + chalkboard tactical board
    (`Tactical_Board_Root`, `Tactical_Puck_01..11`) + walnut vinyl turntable

Pipeline:
  1. Render camera-matched Cycles posters (`poster-desktop.png`, `poster-mobile.png`).
  2. Join static architecture (`Baked_Room_Shell`) and static desk/props
     (`Baked_Desk_Furniture`) while preserving all deterministic interactive meshes.
  3. Smart-UV unwrap (`BakeUV`) and bake Cycles `COMBINED` lightmaps for both
     Lamp-ON (`2048x2048`) and Lamp-OFF (`1024x1024`), saved with AgX tonemapping.
  4. Verify `SPEC.md` Section 4.3 deterministic mesh contract and export `study-raw.glb`.

Run via `npm run scene:build`:
    blender --background --python blender/build_study.py && node blender/optimize_glb.mjs
"""

import math
import os
import sys
import bpy
import bmesh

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
    import_cc0_model,
    load_image_cached,
    make_emissive_image_material,
    make_radial_glow_material,
)
from render_natural_redesign import (  # noqa: E402
    BOOKS_DIR,
    JERSEYS_DIR,
    SCREENS_DIR,
    STADIUM_IMG,
    TACTICAL_BOARD_IMG,
    TEX_DIR,
    VARIATIONS,
    build_natural_shell,
    build_organic_book_stacks,
    make_cloth_material,
    make_image_surface_material,
    make_natural_plaster_material,
    make_natural_wood_material,
    make_night_stadium_material,
    make_soft_window_glass_material,
)

OUT_DIR = os.path.join(REPO_ROOT, "public", "scene")
os.makedirs(OUT_DIR, exist_ok=True)


def make_curtain_uvmap_material(name, tint):
    """Woven matte linen curtains reading explicitly from `UVMap` (bake-safe)."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.92
    if "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = 0.45
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.18

    uv_node = nt.nodes.new("ShaderNodeUVMap")
    uv_node.uv_map = "UVMap"
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (4.0, 4.0, 4.0)
    nt.links.new(uv_node.outputs["UV"], mapping.inputs["Vector"])

    folder = os.path.join(TEX_DIR, "rough_linen")
    diff = nt.nodes.new("ShaderNodeTexImage")
    diff.image = load_image_cached(os.path.join(folder, "diffuse.jpg"), "sRGB")
    nt.links.new(mapping.outputs["Vector"], diff.inputs["Vector"])

    hsv = nt.nodes.new("ShaderNodeHueSaturation")
    hsv.inputs["Saturation"].default_value = 0.06
    hsv.inputs["Value"].default_value = 1.15
    nt.links.new(diff.outputs["Color"], hsv.inputs["Color"])

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 0.95
    mix.inputs["B"].default_value = (*tint, 1.0)
    nt.links.new(hsv.outputs["Color"], mix.inputs["A"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])

    nor_p = os.path.join(folder, "nor_gl.jpg")
    if os.path.exists(nor_p):
        nor = nt.nodes.new("ShaderNodeTexImage")
        nor.image = load_image_cached(nor_p, "Non-Color")
        nt.links.new(mapping.outputs["Vector"], nor.inputs["Vector"])
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = 0.30
        nt.links.new(nor.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_var2_materials(v):
    """Build Var 2 materials with refined jewel-emerald lamp & cohesive walnut drawers."""
    return {
        "wall_plaster": make_natural_plaster_material("Mat_Wall_Plaster", v["wall_tex"], v["wall_tint"], v["wall_scale"]),
        "trim_wood": make_natural_wood_material("Mat_Trim_Wood", v["trim_tex"], v["trim_tint"], scale=(0.9, 0.9, 0.9), rot_z_deg=0.0, rough_mult=1.08, normal_strength=0.35, lived_in_patina=False),
        "wainscot_wood": make_natural_wood_material("Mat_Wainscot_Wood", v["trim_tex"], v["trim_tint"], scale=(0.8, 0.8, 0.8), rot_z_deg=90.0, rough_mult=1.12, normal_strength=0.35),
        "desk_wood": make_natural_wood_material(
            "Mat_Desk_Wood",
            v["desk_tex"],
            v["desk_tint"],
            scale=v["desk_scale"],
            rot_z_deg=v["desk_rot_z_deg"],
            rough_mult=v["desk_rough_mult"],
            normal_strength=0.32,
            lived_in_patina=True,
        ),
        "desk_drawer_wood": make_natural_wood_material(
            "Mat_Desk_Drawer_Wood",
            "american_walnut_veneer",
            (0.46, 0.33, 0.23),
            scale=(0.95, 0.95, 0.95),
            rot_z_deg=0.0,
            rough_mult=1.08,
            normal_strength=0.32,
            lived_in_patina=False,
        ),
        "walnut": make_natural_wood_material("Mat_Walnut", "american_walnut_veneer", (0.50, 0.36, 0.25), scale=(1.2, 1.2, 1.2), rough_mult=1.05, normal_strength=0.30, lived_in_patina=False),
        "floor_wood": make_natural_wood_material("Mat_Floor_Wood", "dark_wooden_planks", (0.56, 0.46, 0.38), scale=(0.72, 0.72, 0.72), rough_mult=1.02, normal_strength=0.55, lived_in_patina=False),
        "curtain": make_curtain_uvmap_material("Mat_Curtain_Linen", v["curtain_tint"]),
        "leather": make_natural_wood_material("Mat_Leather", "brown_leather", (0.36, 0.27, 0.21), scale=(2.6, 2.6, 2.6), rough_mult=1.02, normal_strength=0.45, lived_in_patina=False),
        "rug": make_cloth_material("Mat_Rug", (0.32, 0.19, 0.15)),
        "rug_border": make_cloth_material("Mat_Rug_Border", (0.16, 0.12, 0.10)),
        "ceiling": make_simple_material("Mat_Ceiling", (0.04, 0.036, 0.032), roughness=0.92),
        "metal_dark": make_simple_material("Mat_Metal_Dark", (0.028, 0.029, 0.034), roughness=0.34, metallic=0.84),
        "radiator_iron": make_simple_material("Mat_Radiator_Iron", (0.14, 0.12, 0.11), roughness=0.58, metallic=0.35),
        "aluminum": make_simple_material("Mat_Aluminum", (0.68, 0.70, 0.72), roughness=0.22, metallic=0.92),
        "brass": make_simple_material("Mat_Brass", (0.68, 0.50, 0.22), roughness=0.24, metallic=0.92),
        "stoneware_mug": make_simple_material("Mat_Stoneware_Mug", (0.76, 0.72, 0.65), roughness=0.24, coat=0.45),
        "coffee_dark": make_simple_material("Mat_Coffee_Dark", (0.035, 0.018, 0.008), roughness=0.08, coat=0.8),
        "lamp_emerald": make_simple_material(
            "Mat_Lamp_Emerald",
            (0.015, 0.14, 0.068),
            roughness=0.12,
            emission=(0.02, 0.16, 0.07),
            emission_strength=0.22,
            coat=0.90,
        ),
        "lamp_bulb": make_simple_material("Mat_Lamp_Bulb", (1.0, 0.88, 0.62), roughness=0.1, emission=(1.0, 0.74, 0.36), emission_strength=8.5),
        "lamp_glow": make_radial_glow_material("Mat_Lamp_Glow"),
        "screen_macbook": make_emissive_image_material("Mat_Screen_MacBook", os.path.join(SCREENS_DIR, "screen_left.png"), strength=1.06, roughness=0.10, coat=0.55),
        "screen_ultrawide": make_emissive_image_material("Mat_Screen_Ultrawide", os.path.join(SCREENS_DIR, "screen_center.png"), strength=1.05, roughness=0.10, coat=0.55),
        "screen_vertical": make_emissive_image_material("Mat_Screen_Vertical", os.path.join(SCREENS_DIR, "screen_right.png"), strength=1.06, roughness=0.10, coat=0.55),
        "stadium_plate": make_night_stadium_material("Mat_Stadium_Plate", STADIUM_IMG, v["stadium_gamma"], v["stadium_value"], v["stadium_strength"]),
        "glass": make_soft_window_glass_material("Mat_Window_Glass"),
        "radio_grille": make_cloth_material("Mat_Radio_Grille", (0.19, 0.16, 0.13)),
        "radio_dial": make_simple_material("Mat_Radio_Dial", (0.38, 0.24, 0.10), roughness=0.18, emission=(0.95, 0.56, 0.18), emission_strength=0.28, coat=0.65),
        "radio_needle": make_simple_material("Mat_Radio_Needle", (0.86, 0.22, 0.14), roughness=0.35, emission=(0.86, 0.22, 0.14), emission_strength=0.25),
        "tactical_board": make_image_surface_material("Mat_Tactical_Board", TACTICAL_BOARD_IMG, roughness=0.82, emission_strength=0.02),
        "puck_gold": make_simple_material("Mat_Puck_Gold", (0.80, 0.60, 0.24), roughness=0.34, metallic=0.45),
        "puck_parchment": make_simple_material("Mat_Puck_Parchment", (0.80, 0.77, 0.70), roughness=0.42),
        "puck_clay": make_simple_material("Mat_Puck_Clay", (0.76, 0.34, 0.20), roughness=0.42),
        "paper_cream": make_simple_material("Mat_Paper_Cream", (0.88, 0.85, 0.77), roughness=0.82),
        "felt_green": make_cloth_material("Mat_Felt_Green", (0.07, 0.17, 0.12)),
        "matte_black": make_simple_material("Mat_Matte_Black", (0.022, 0.022, 0.024), roughness=0.52, metallic=0.10),
        "jersey_empty": make_simple_material("Mat_Jersey_Empty", (0.10, 0.09, 0.08), roughness=0.70),
        "hitbox": make_simple_material("Mat_Hitbox", (1.0, 0.5, 0.2), roughness=0.5, alpha=0.0),
    }


def local_to_world(origin_three, local_three, yaw_deg):
    """Rotate a local Three.js offset around Y by `yaw_deg` (matching Blender Z rot) and add `origin_three`."""
    ox, oy, oz = origin_three
    dx, dy, dz = local_three
    rad = math.radians(yaw_deg)
    c, s = math.cos(rad), math.sin(rad)
    return (
        ox + dx * c + dz * s,
        oy + dy,
        oz - dx * s + dz * c,
    )


def build_production_workstation(mats):
    """Build Trading Desk: MacBook, Ultrawide, Vertical Monitor, Programme Rack, Squad Sheet, Lamp & Radio."""
    desk_z = -1.45
    desk_y = 0.76
    desk_surface_y = desk_y + 0.024

    add_box("Desk_Top", (0.0, desk_y, desk_z), (2.48, 0.048, 0.92), mats["desk_wood"], bevel=0.008)
    add_box("Desk_Apron", (0.0, desk_y - 0.052, desk_z - 0.28), (2.04, 0.064, 0.045), mats["trim_wood"])
    add_box("Desk_Pedestal_L", (-0.98, desk_y / 2 - 0.02, desk_z), (0.42, desk_y - 0.04, 0.78), mats["desk_wood"], bevel=0.006)
    add_box("Desk_Pedestal_R", (0.98, desk_y / 2 - 0.02, desk_z), (0.42, desk_y - 0.04, 0.78), mats["desk_wood"], bevel=0.006)
    for px in (-0.98, 0.98):
        for dy in (0.20, 0.42, 0.60):
            add_box(f"Desk_Drawer_{px:.2f}_{dy:.2f}", (px, dy, desk_z + 0.395), (0.36, 0.16, 0.016), mats["desk_drawer_wood"], bevel=0.004)
            add_box(f"Desk_Pull_{px:.2f}_{dy:.2f}", (px, dy, desk_z + 0.410), (0.085, 0.012, 0.014), mats["brass"], bevel=0.002)

    # Center keyboard mat + keyboard + mouse (clear of MacBook left & Programme Rack right)
    add_box("Desk_Mat", (0.06, desk_surface_y + 0.003, desk_z + 0.23), (0.62, 0.006, 0.28), mats["leather"], bevel=0.002)
    add_box("Desk_Keyboard_Base", (0.04, desk_surface_y + 0.012, desk_z + 0.23), (0.34, 0.013, 0.12), mats["metal_dark"], bevel=0.004)
    for r in range(4):
        rz = desk_z + 0.190 + r * 0.025
        add_box(f"Desk_KeyRow_{r}", (0.04, desk_surface_y + 0.022, rz), (0.315, 0.008, 0.018), mats["trim_wood"], bevel=0.002)
    add_box("Desk_Mouse", (0.28, desk_surface_y + 0.013, desk_z + 0.24), (0.062, 0.020, 0.105), mats["metal_dark"], bevel=0.009)

    # Stoneware mug cleanly in front-right of MacBook
    mx, mz = -0.46, desk_z + 0.33
    add_cylinder("Desk_Coaster", (mx, desk_surface_y + 0.0025, mz), 0.046, 0.005, mats["leather"], vertices=36)
    add_cylinder("Desk_Mug_Body", (mx, desk_surface_y + 0.048, mz), 0.036, 0.088, mats["stoneware_mug"], vertices=40)
    add_cylinder("Desk_Mug_Coffee", (mx, desk_surface_y + 0.086, mz), 0.031, 0.004, mats["coffee_dark"], vertices=32)
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.021,
        minor_radius=0.0055,
        major_segments=24,
        minor_segments=12,
        location=config.three_to_blender((mx + 0.035, desk_surface_y + 0.049, mz)),
        rotation=(math.radians(90.0), 0.0, 0.0),
    )
    mug_h = bpy.context.active_object
    mug_h.name = "Desk_Mug_Handle"
    mug_h.data.materials.append(mats["stoneware_mug"])
    for poly in mug_h.data.polygons:
        poly.use_smooth = True

    import_cc0_model("potted_plant_04", "CC0_WindowPlant", (-1.12, desk_surface_y, desk_z - 0.07), target_height=0.33, yaw_deg=22.0)
    import_cc0_model("mantel_clock_01", "CC0_MantelClock", (0.94, 0.850, -2.21), target_height=0.21, yaw_deg=-16.0)

    # 1. MacBook (mid-left, angled inward toward viewer, beside Banker's Lamp)
    mb_pos = (-0.50, desk_surface_y, -1.41)
    mb_yaw = 22.0
    add_box("MacBook_Base", local_to_world(mb_pos, (0.0, 0.006, 0.0), mb_yaw), (0.315, 0.012, 0.220), mats["aluminum"], rot_z_deg=mb_yaw, bevel=0.003)
    add_box("MacBook_Keyboard", local_to_world(mb_pos, (0.0, 0.013, -0.022), mb_yaw), (0.275, 0.003, 0.105), mats["matte_black"], rot_z_deg=mb_yaw, bevel=0.001)
    add_box("MacBook_Trackpad", local_to_world(mb_pos, (0.0, 0.013, 0.062), mb_yaw), (0.115, 0.002, 0.070), mats["metal_dark"], rot_z_deg=mb_yaw, bevel=0.001)

    tilt_deg = 16.0
    tilt_rad = math.radians(tilt_deg)
    lid_h = 0.205
    hinge_local = (0.0, 0.012, -0.106)
    lid_center_local = (
        hinge_local[0],
        hinge_local[1] + (lid_h / 2.0) * math.cos(tilt_rad),
        hinge_local[2] - (lid_h / 2.0) * math.sin(tilt_rad),
    )
    lid_obj = add_box("MacBook_Lid", local_to_world(mb_pos, lid_center_local, mb_yaw), (0.315, lid_h, 0.007), mats["aluminum"], bevel=0.002)
    lid_obj.rotation_mode = "XYZ"
    lid_obj.rotation_euler = (math.radians(-tilt_deg), 0.0, math.radians(mb_yaw))

    scr_local = (
        lid_center_local[0],
        lid_center_local[1] + 0.005 * math.sin(tilt_rad),
        lid_center_local[2] + 0.005 * math.cos(tilt_rad),
    )
    scr_obj = add_plane("Screen_MacBook", local_to_world(mb_pos, scr_local, mb_yaw), 0.298, 0.188, "+Z", mats["screen_macbook"], yaw_deg=mb_yaw)
    scr_obj.rotation_mode = "XYZ"
    scr_obj.rotation_euler = (math.radians(90.0 - tilt_deg), 0.0, math.radians(mb_yaw))

    add_box("Hitbox_About_MacBook", (-0.50, desk_surface_y + 0.13, -1.41), (0.38, 0.28, 0.34), mats["hitbox"], hide_render=True)

    # 2. Ultrawide Monitor (low center so Kai Tak pitch stays unobstructed)
    uw_pos = (-0.02, desk_surface_y + 0.215, -1.70)
    uw_w, uw_h = 0.62, 0.27
    add_box("Monitor_Bezel_Ultrawide", uw_pos, (uw_w + 0.022, uw_h + 0.022, 0.018), mats["metal_dark"], bevel=0.004)
    add_box("Monitor_Stand_Ultrawide", (uw_pos[0], desk_y + 0.115, uw_pos[2] - 0.02), (0.042, 0.19, 0.032), mats["metal_dark"], bevel=0.003)
    add_box("Monitor_Base_Ultrawide", (uw_pos[0], desk_surface_y + 0.006, uw_pos[2] - 0.01), (0.20, 0.012, 0.13), mats["metal_dark"], bevel=0.003)
    add_plane("Screen_Ultrawide", (uw_pos[0], uw_pos[1], uw_pos[2] + 0.011), uw_w, uw_h, "+Z", mats["screen_ultrawide"])

    # 3. Vertical Monitor (mid-right, cleanly aligned with right window mullion X = +0.41)
    vm_pos = (0.49, desk_surface_y + 0.255, -1.60)
    vm_yaw = -15.0
    vm_w, vm_h = 0.245, 0.41
    add_box("Monitor_Bezel_Vertical", vm_pos, (vm_w + 0.022, vm_h + 0.022, 0.018), mats["metal_dark"], rot_z_deg=vm_yaw, bevel=0.004)
    add_box("Monitor_Stand_Vertical", (vm_pos[0], desk_y + 0.13, vm_pos[2] - 0.02), (0.034, 0.22, 0.028), mats["metal_dark"], rot_z_deg=vm_yaw, bevel=0.003)
    add_box("Monitor_Base_Vertical", (vm_pos[0], desk_surface_y + 0.006, vm_pos[2] - 0.01), (0.16, 0.012, 0.13), mats["metal_dark"], rot_z_deg=vm_yaw, bevel=0.003)
    add_plane("Screen_Vertical", local_to_world(vm_pos, (0.0, 0.0, 0.011), vm_yaw), vm_w, vm_h, "+Z", mats["screen_vertical"], yaw_deg=vm_yaw)

    # 4. Matchday Programme Rack (tucked cleanly beside Ultrawide's lower-right edge, clear of Vertical Monitor)
    pr_pos = (0.28, desk_surface_y, -1.45)
    pr_yaw = -10.0
    add_box("Programme_Rack", local_to_world(pr_pos, (0.0, 0.010, 0.0), pr_yaw), (0.145, 0.018, 0.138), mats["walnut"], rot_z_deg=pr_yaw, bevel=0.003)
    add_box("Programme_Rack_SideL", local_to_world(pr_pos, (-0.068, 0.038, 0.0), pr_yaw), (0.009, 0.056, 0.138), mats["walnut"], rot_z_deg=pr_yaw, bevel=0.002)
    add_box("Programme_Rack_SideR", local_to_world(pr_pos, (0.068, 0.038, 0.0), pr_yaw), (0.009, 0.056, 0.138), mats["walnut"], rot_z_deg=pr_yaw, bevel=0.002)
    add_box("Programme_Rack_Back", local_to_world(pr_pos, (0.0, 0.040, -0.064), pr_yaw), (0.145, 0.060, 0.009), mats["walnut"], rot_z_deg=pr_yaw, bevel=0.002)

    prog_colors = [
        (0.76, 0.34, 0.20),  # Terracotta
        (0.14, 0.32, 0.48),  # Cobalt
        (0.16, 0.38, 0.26),  # Pitch green
        (0.74, 0.56, 0.22),  # Brass gold
        (0.46, 0.20, 0.24),  # Claret
        (0.24, 0.28, 0.34),  # Slate
    ]
    for p_idx in range(1, 7):
        dz_slot = -0.044 + (p_idx - 1) * 0.0175
        pmat = make_simple_material(f"Mat_Programme_{p_idx:02d}", prog_colors[p_idx - 1], roughness=0.52)
        prog_box = add_box(
            f"Programme_Item_{p_idx:02d}",
            local_to_world(pr_pos, (0.0, 0.078, dz_slot), pr_yaw),
            (0.120, 0.128, 0.009),
            pmat,
            bevel=0.0015,
        )
        prog_box.rotation_mode = "XYZ"
        prog_box.rotation_euler = (math.radians(-8.0), 0.0, math.radians(pr_yaw))

    add_box("Hitbox_Projects_Desk", (0.14, 1.04, -1.58), (1.08, 0.62, 0.56), mats["hitbox"], hide_render=True)

    # 5. Matchday Squad Sheet Clipboard (far-left foreground, replacing desk tactical board)
    sq_pos = (-0.92, desk_surface_y, -1.21)
    sq_yaw = 18.0
    add_box("SquadSheet_Clipboard_Base", local_to_world(sq_pos, (0.0, 0.0045, 0.0), sq_yaw), (0.240, 0.009, 0.320), mats["leather"], rot_z_deg=sq_yaw, bevel=0.003)
    add_box("SquadSheet_Clip_Bar", local_to_world(sq_pos, (0.0, 0.014, -0.135), sq_yaw), (0.105, 0.010, 0.024), mats["brass"], rot_z_deg=sq_yaw, bevel=0.002)
    add_cylinder("SquadSheet_Clip_Arch", local_to_world(sq_pos, (0.0, 0.019, -0.150), sq_yaw), 0.014, 0.006, mats["brass"], vertices=24)
    add_plane("SquadSheet_Paper", local_to_world(sq_pos, (0.0, 0.0105, 0.008), sq_yaw), 0.215, 0.285, "+Y", mats["paper_cream"], yaw_deg=sq_yaw)
    add_box("Hitbox_Skills_Clipboard", (-0.92, desk_surface_y + 0.06, -1.21), (0.34, 0.14, 0.38), mats["hitbox"], hide_render=True)

    # 6. Sculpted Green Banker's Lamp (back-left, clear of MacBook & Squad Sheet)
    lx, lz = -0.90, desk_z - 0.24
    brass = mats["brass"]
    add_cylinder("Lamp_Base_01", (lx, desk_surface_y + 0.006, lz), 0.082, 0.012, brass, vertices=48)
    add_cylinder("Lamp_Base_02", (lx, desk_surface_y + 0.017, lz), 0.064, 0.013, brass, vertices=48)
    add_cylinder("Lamp_Base_03", (lx, desk_surface_y + 0.029, lz), 0.038, 0.013, brass, vertices=48)
    add_cylinder("Lamp_Collar", (lx, desk_surface_y + 0.042, lz), 0.020, 0.016, brass, vertices=36)
    add_cylinder("Lamp_Stem", (lx, desk_surface_y + 0.180, lz), 0.009, 0.27, brass, vertices=28)
    add_cylinder("Lamp_Yoke_Cross", (lx, desk_surface_y + 0.312, lz + 0.020), 0.0055, 0.235, brass, vertices=20, rot_euler=(0.0, math.radians(90.0), math.radians(16.0)))
    add_cylinder("Lamp_Knob_L", (lx - 0.116, desk_surface_y + 0.312, lz + 0.052), 0.014, 0.012, brass, vertices=24, rot_euler=(0.0, math.radians(90.0), math.radians(16.0)))
    add_cylinder("Lamp_Knob_R", (lx + 0.116, desk_surface_y + 0.312, lz - 0.012), 0.014, 0.012, brass, vertices=24, rot_euler=(0.0, math.radians(90.0), math.radians(16.0)))

    shade_y = desk_surface_y + 0.315
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=36,
        radius=0.062,
        depth=0.225,
        location=config.three_to_blender((lx, shade_y, lz + 0.022)),
        end_fill_type="NOTHING",
    )
    shade = bpy.context.active_object
    shade.name = "Lamp_Shade"
    shade.rotation_euler = (0.0, math.radians(90.0), math.radians(16.0))
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    bpy.ops.object.mode_set(mode="OBJECT")
    for poly in shade.data.polygons:
        if poly.center.x > 0.010:
            poly.select = True
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.delete(type="FACE")
    bpy.ops.object.mode_set(mode="OBJECT")
    sol = shade.modifiers.new(name="Solidify", type="SOLIDIFY")
    sol.thickness = 0.0055
    shade.data.materials.append(mats["lamp_emerald"])
    for poly in shade.data.polygons:
        poly.use_smooth = True

    add_cylinder("Lamp_Bulb", (lx, shade_y - 0.007, lz + 0.022), 0.014, 0.10, mats["lamp_bulb"], vertices=24, rot_euler=(0.0, math.radians(90.0), math.radians(16.0)))
    add_cylinder("Lamp_PullChain", (lx + 0.048, shade_y - 0.068, lz + 0.032), 0.0020, 0.09, brass, vertices=12)
    add_cylinder("Lamp_PullFinial", (lx + 0.048, shade_y - 0.116, lz + 0.032), 0.005, 0.014, brass, vertices=16)
    add_plane("Lamp_Glow_Pool", (lx + 0.12, desk_surface_y + 0.003, lz + 0.18), 0.62, 0.52, "+Y", mats["lamp_glow"])
    add_box("Lamp_Hitbox", (lx, desk_y + 0.22, lz), (0.34, 0.44, 0.28), mats["hitbox"], hide_render=True)

    # 7. Vintage Commentary Radio (far-right rear corner behind book stacks)
    rx, rz = 0.96, desk_z - 0.22
    ryaw = -18.0
    r_base = (rx, desk_surface_y, rz)
    for fx, fz in ((-0.105, -0.052), (0.105, -0.052), (-0.105, 0.052), (0.105, 0.052)):
        add_cylinder(f"Radio_Foot_{fx:+.2f}_{fz:+.2f}", local_to_world(r_base, (fx, 0.005, fz), ryaw), 0.012, 0.010, brass, vertices=20)
    cab_center = local_to_world(r_base, (0.0, 0.0875, 0.0), ryaw)
    add_box("Radio_Cabinet", cab_center, (0.280, 0.155, 0.145), mats["walnut"], rot_z_deg=ryaw, bevel=0.006)
    add_box("Radio_Bezel", local_to_world(cab_center, (0.0, 0.0, 0.071), ryaw), (0.258, 0.134, 0.006), mats["metal_dark"], rot_z_deg=ryaw, bevel=0.002)
    add_box("Radio_DialFrame", local_to_world(cab_center, (0.0, 0.036, 0.073), ryaw), (0.228, 0.042, 0.005), brass, rot_z_deg=ryaw, bevel=0.001)
    add_box("Radio_Grille", local_to_world(cab_center, (-0.025, -0.025, 0.074), ryaw), (0.175, 0.064, 0.004), mats["radio_grille"], rot_z_deg=ryaw, bevel=0.001)
    add_cylinder("Radio_Crest", local_to_world(cab_center, (-0.025, -0.025, 0.077), ryaw), 0.016, 0.004, brass, vertices=24, rot_euler=(math.radians(90.0), 0.0, math.radians(ryaw)))
    add_cylinder("Radio_Power_Knob", local_to_world(cab_center, (0.080, -0.025, 0.082), ryaw), 0.012, 0.014, brass, vertices=24, rot_euler=(math.radians(90.0), 0.0, math.radians(ryaw)))
    add_cylinder("Radio_Antenna_Base", local_to_world(r_base, (0.11, 0.168, -0.045), ryaw), 0.007, 0.010, brass, vertices=16)
    ant = add_cylinder("Radio_Antenna", local_to_world(r_base, (0.145, 0.255, -0.045), ryaw), 0.0025, 0.19, mats["aluminum"], vertices=14)
    ant.rotation_mode = "XYZ"
    ant.rotation_euler = (0.0, math.radians(-18.0), math.radians(ryaw))

    # Separate unbaked interactive radio meshes
    add_plane("Audio_Radio_Dial", local_to_world(cab_center, (0.0, 0.036, 0.076), ryaw), 0.214, 0.032, "+Z", mats["radio_dial"], yaw_deg=ryaw)
    add_box("Audio_Radio_Needle", local_to_world(cab_center, (-0.055, 0.036, 0.0785), ryaw), (0.004, 0.030, 0.003), mats["radio_needle"], rot_z_deg=ryaw)
    add_cylinder("Audio_Radio_Knob", local_to_world(cab_center, (0.112, -0.025, 0.082), ryaw), 0.013, 0.015, brass, vertices=24, rot_euler=(math.radians(90.0), 0.0, math.radians(ryaw)))
    add_box("Audio_Radio_Hitbox", (rx, desk_surface_y + 0.095, rz), (0.34, 0.24, 0.24), mats["hitbox"], hide_render=True)


def build_production_jerseys_and_collections(mats, v):
    """Build 4 window jerseys + Left Wall jerseys/scarves + Right Wall Ticket Pinboard & Best XI Board."""
    jz = -2.23
    frame_mat = mats["matte_black"]
    frame_depth = 0.056

    window_jerseys = [
        ("chelsea-home.png", (-1.64, 1.98, jz)),     # 01 Chelsea FC
        ("japan-away.png", (1.64, 1.98, jz)),        # 02 Japan
        ("hong-kong-home.png", (-1.64, 1.24, jz)),   # 03 Hong Kong
        ("sturm-graz-home.png", (1.64, 1.24, jz)),   # 04 SK Sturm Graz
    ]

    for idx, (jfile, (sx, sy, sz)) in enumerate(window_jerseys, start=1):
        slot_empty = bpy.data.objects.new(f"Jersey_Slot_{idx:02d}", None)
        bpy.context.collection.objects.link(slot_empty)
        slot_empty.location = config.three_to_blender((sx, sy, sz))
        bpy.context.view_layer.update()

        frame = add_box(f"Jersey_Frame_{idx:02d}", (sx, sy, sz), (0.54, 0.66, frame_depth), frame_mat, bevel=0.005)
        frame.parent = slot_empty
        frame.matrix_parent_inverse = slot_empty.matrix_world.inverted()

        jmat = make_image_surface_material(
            f"Mat_Jersey_Art_{idx:02d}",
            os.path.join(JERSEYS_DIR, jfile),
            roughness=0.52,
            emission_strength=0.02,
        )
        canvas = add_plane(f"Jersey_Canvas_{idx:02d}", (sx, sy, sz + frame_depth / 2 + 0.002), 0.45, 0.57, "+Z", jmat)
        canvas.parent = slot_empty
        canvas.matrix_parent_inverse = slot_empty.matrix_world.inverted()

    for lx in (-1.64, 1.64):
        add_box(f"Jersey_PictureLight_{lx:.2f}", (lx, 2.39, jz + 0.10), (0.34, 0.022, 0.036), mats["brass"], bevel=0.003)

    # Left Side Wall (X = -2.02, facing +X): Jersey_Slot_05..08 + Scarf Rail & Scarf_Slot_01..04
    lw_x = -2.022
    left_wall_colors = [
        (0.11, 0.24, 0.48),
        (0.56, 0.14, 0.16),
        (0.16, 0.32, 0.22),
        (0.22, 0.22, 0.25),
    ]
    left_z_slots = (-1.42, -0.80, -0.18, 0.44)
    for offset, sz in enumerate(left_z_slots):
        idx = 5 + offset
        sy = 1.94
        slot_empty = bpy.data.objects.new(f"Jersey_Slot_{idx:02d}", None)
        bpy.context.collection.objects.link(slot_empty)
        slot_empty.location = config.three_to_blender((lw_x, sy, sz))
        bpy.context.view_layer.update()

        frame = add_box(f"Jersey_Frame_{idx:02d}", (lw_x, sy, sz), (0.048, 0.62, 0.50), frame_mat, bevel=0.004)
        frame.parent = slot_empty
        frame.matrix_parent_inverse = slot_empty.matrix_world.inverted()

        jmat = make_cloth_material(f"Mat_Jersey_Art_{idx:02d}", left_wall_colors[offset])
        canvas = add_plane(f"Jersey_Canvas_{idx:02d}", (lw_x + 0.026, sy, sz), 0.42, 0.53, "+X", jmat)
        canvas.parent = slot_empty
        canvas.matrix_parent_inverse = slot_empty.matrix_world.inverted()

        add_box(f"Jersey_LeftWall_Light_{idx:02d}", (-1.94, 2.33, sz), (0.045, 0.020, 0.28), mats["brass"], bevel=0.003)

    # Scarf Gallery Rail below Left Wall frames (horizontal along Z axis)
    add_cylinder("Scarf_Rail_Bar", (-1.96, 1.48, -0.49), 0.010, 2.24, mats["brass"], vertices=20, rot_euler=(math.radians(90.0), 0.0, 0.0))
    for b_idx, bz in enumerate((-1.52, -0.49, 0.54), start=1):
        add_box(f"Scarf_Rail_Bracket_{b_idx:02d}", (-2.005, 1.48, bz), (0.09, 0.022, 0.022), mats["walnut"], bevel=0.002)

    scarf_colors = [
        (0.08, 0.20, 0.52),
        (0.68, 0.14, 0.16),
        (0.14, 0.14, 0.16),
        (0.12, 0.34, 0.22),
    ]
    scarf_zs = (-1.26, -0.74, -0.22, 0.30)
    for s_idx, sz in enumerate(scarf_zs, start=1):
        smat = make_cloth_material(f"Mat_Scarf_{s_idx:02d}", scarf_colors[s_idx - 1])
        add_box(f"Scarf_Slot_{s_idx:02d}", (-1.96, 1.24, sz), (0.024, 0.50, 0.155), smat, bevel=0.004)

    add_box("Hitbox_Collections_LeftWall", (-1.94, 1.58, -0.49), (0.26, 1.48, 2.50), mats["hitbox"], hide_render=True)

    # Right Side Wall (X = +2.02, facing -X): Match Ticket Pinboard + "My Best XI" Tactical Board
    rw_x = 2.028
    # 1. Match Ticket Pinboard (Z = -1.18)
    pb_z = -1.18
    add_box("Pinboard_Frame", (rw_x, 1.56, pb_z), (0.038, 0.78, 1.04), mats["walnut"], bevel=0.004)
    add_box("Pinboard_Felt", (rw_x - 0.014, 1.56, pb_z), (0.016, 0.70, 0.96), mats["felt_green"])
    add_box("RightWall_PictureLight_Tickets", (1.94, 2.04, pb_z), (0.045, 0.022, 0.36), mats["brass"], bevel=0.003)

    ticket_coords = [
        (1.72, pb_z - 0.28, -2.5),
        (1.72, pb_z + 0.00, 1.8),
        (1.72, pb_z + 0.28, -1.6),
        (1.40, pb_z - 0.28, 2.2),
        (1.40, pb_z + 0.00, -2.0),
        (1.40, pb_z + 0.28, 2.8),
    ]
    for t_idx, (ty, tz, _tilt) in enumerate(ticket_coords, start=1):
        stub = add_plane(f"Ticket_Stub_{t_idx:02d}", (rw_x - 0.028, ty, tz), 0.20, 0.105, "-X", mats["paper_cream"])
        stub.rotation_mode = "XYZ"
        stub.rotation_euler = (math.radians(90.0), math.radians(_tilt), math.radians(-90.0))
        add_cylinder(f"Ticket_Pin_{t_idx:02d}", (rw_x - 0.032, ty + 0.038, tz), 0.005, 0.008, mats["brass"], vertices=14, rot_euler=(0.0, math.radians(90.0), 0.0))

    add_box("Hitbox_Collections_Tickets", (1.94, 1.56, pb_z), (0.24, 0.88, 1.14), mats["hitbox"], hide_render=True)

    # 2. "My Best XI" Magnetic Tactical Board (Z = +0.08)
    bx_z = 0.08
    add_box("BestXI_Board_Frame", (rw_x, 1.56, bx_z), (0.038, 0.76, 1.04), mats["walnut"], bevel=0.004)
    add_box("BestXI_Board_Ledge", (rw_x - 0.020, 1.18, bx_z), (0.048, 0.022, 1.04), mats["trim_wood"], bevel=0.002)
    add_box("RightWall_PictureLight_BestXI", (1.94, 2.04, bx_z), (0.045, 0.022, 0.36), mats["brass"], bevel=0.003)
    add_plane("BestXI_Pitch_Canvas", (rw_x - 0.023, 1.56, bx_z), 0.94, 0.66, "-X", mats["tactical_board"])

    default_433_wall = [
        (-0.37, 0.00),
        (-0.21, -0.20),
        (-0.23, -0.07),
        (-0.23, 0.07),
        (-0.21, 0.20),
        (-0.04, 0.00),
        (0.06, -0.15),
        (0.06, 0.15),
        (0.25, -0.19),
        (0.30, 0.00),
        (0.25, 0.19),
    ]
    for p_idx, (pz_off, py_off) in enumerate(default_433_wall, start=1):
        pmat = mats["puck_gold"] if p_idx == 1 else mats["puck_parchment"] if p_idx <= 5 else mats["puck_clay"]
        add_cylinder(
            f"BestXI_Magnet_{p_idx:02d}",
            (rw_x - 0.029, 1.56 + py_off, bx_z + pz_off),
            0.022,
            0.010,
            pmat,
            vertices=24,
            rot_euler=(0.0, math.radians(90.0), 0.0),
        )

    add_box("Hitbox_Collections_BestXI", (1.94, 1.56, bx_z), (0.24, 0.88, 1.14), mats["hitbox"], hide_render=True)


def build_var2_lighting(v):
    world = bpy.data.worlds.new("Study_World")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.005, 0.008, 0.016, 1.0)
    bg.inputs["Strength"].default_value = 0.06

    def add_light(name, light_type, pos_three, energy, color, size=0.6, spot_deg=60.0, spot_blend=0.5, target_three=None):
        ldata = bpy.data.lights.new(name=name, type=light_type)
        ldata.energy = energy
        ldata.color = color
        if light_type == "AREA":
            ldata.size = size
        elif light_type == "SPOT":
            ldata.spot_size = math.radians(spot_deg)
            ldata.spot_blend = spot_blend
            ldata.shadow_soft_size = 0.09
        elif light_type == "POINT":
            ldata.shadow_soft_size = 0.06
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        bpy.context.collection.objects.link(lobj)
        lobj.location = config.three_to_blender(pos_three)
        if target_three is not None:
            aim_object_at(lobj, target_three)
        return lobj

    add_light("Light_BankersLamp_Spot", "SPOT", (-0.86, 1.07, -1.64), v["lamp_spot_energy"], (1.0, 0.66, 0.26), spot_deg=104.0, spot_blend=0.65, target_three=(-0.60, 0.78, -1.26))
    add_light("Light_BankersLamp_Fill", "POINT", (-0.88, 1.03, -1.60), v["lamp_fill_energy"], (1.0, 0.68, 0.30))
    add_light("Light_Lamp_WallBounce", "POINT", (-0.98, 1.18, -1.45), 14.0, (1.0, 0.68, 0.32))
    add_light("Light_Overhead_Soft", "AREA", (0.0, 2.78, -0.35), v["overhead_energy"], (1.0, 0.76, 0.48), size=2.2, target_three=(0.0, 0.4, -0.8))
    add_light("Light_Stadium_Spill", "AREA", (0.0, 1.82, -2.14), v["stadium_spill_energy"], (0.56, 0.76, 1.0), size=2.1, target_three=(0.0, 0.80, -0.20))

    je = v["jersey_spot_energy"]
    add_light("Light_Jerseys_L", "SPOT", (-1.64, 2.35, -1.90), je, (1.0, 0.80, 0.52), spot_deg=60.0, spot_blend=0.65, target_three=(-1.64, 1.56, -2.23))
    add_light("Light_Jerseys_R", "SPOT", (1.64, 2.35, -1.90), je, (1.0, 0.80, 0.52), spot_deg=60.0, spot_blend=0.65, target_three=(1.64, 1.56, -2.23))
    add_light("Light_RightDesk_Accent", "SPOT", (0.92, 1.72, -0.92), 18.0, (1.0, 0.78, 0.50), spot_deg=56.0, spot_blend=0.65, target_three=(0.88, 0.84, -1.28))

    # Warm gallery lighting for Left Side Wall & Right Side Wall collections
    add_light("Light_LeftWall_Gallery", "AREA", (-1.15, 2.35, -0.49), 34.0, (1.0, 0.78, 0.52), size=1.4, target_three=(-2.00, 1.55, -0.49))
    add_light("Light_RightWall_Tickets", "SPOT", (1.30, 2.18, -1.18), 26.0, (1.0, 0.80, 0.54), spot_deg=68.0, spot_blend=0.65, target_three=(2.00, 1.54, -1.18))
    add_light("Light_RightWall_BestXI", "SPOT", (1.30, 2.18, 0.08), 26.0, (1.0, 0.80, 0.54), spot_deg=68.0, spot_blend=0.65, target_three=(2.00, 1.54, 0.08))


# ---------------------------------------------------------------------------
# Baking & Joining Helpers
# ---------------------------------------------------------------------------
def apply_modifiers_and_join(obj_names, joined_name):
    """Unparent (keeping world transform), apply modifiers, and join meshes into one object."""
    meshes = []
    bpy.ops.object.select_all(action="DESELECT")
    for name in obj_names:
        obj = bpy.data.objects.get(name)
        if obj is None or obj.type != "MESH":
            continue
        if obj.parent is not None:
            world_mat = obj.matrix_world.copy()
            obj.parent = None
            obj.matrix_world = world_mat
        if obj.modifiers:
            bpy.context.view_layer.objects.active = obj
            for mod in list(obj.modifiers):
                try:
                    bpy.ops.object.modifier_apply(modifier=mod.name)
                except Exception as exc:
                    print(f"[Warn] Could not apply modifier {mod.name} on {name}: {exc}")
        meshes.append(obj)

    if not meshes:
        raise RuntimeError(f"No meshes found to join for {joined_name}")

    bpy.ops.object.select_all(action="DESELECT")
    for m in meshes:
        m.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    joined = bpy.context.active_object
    joined.name = joined_name
    print(f"[Join] Created {joined_name} from {len(meshes)} meshes ({len(joined.data.polygons)} tris/polys).")
    return joined


def prepare_bake_uv(obj):
    """Add `BakeUV`, make it active, and Smart UV Project all faces."""
    mesh = obj.data
    bake_uv = mesh.uv_layers.get("BakeUV") or mesh.uv_layers.new(name="BakeUV")
    mesh.uv_layers.active = bake_uv

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(
        angle_limit=math.radians(66.0),
        island_margin=0.008,
        correct_aspect=True,
        scale_to_bounds=True,
    )
    bpy.ops.object.mode_set(mode="OBJECT")
    return bake_uv


def set_bake_target_image(obj, img):
    """Create/update an unconnected active ShaderNodeTexImage on every material slot of obj."""
    for slot in obj.material_slots:
        mat = slot.material
        if not mat or not mat.use_nodes or not mat.node_tree:
            continue
        nt = mat.node_tree
        node = nt.nodes.get("__BakeTarget__")
        if node is None:
            node = nt.nodes.new("ShaderNodeTexImage")
            node.name = "__BakeTarget__"
        node.image = img
        for n in nt.nodes:
            n.select = False
        node.select = True
        nt.nodes.active = node


def bake_combined_to_file(obj, img_name, res, out_png_path):
    """Run Cycles COMBINED bake on `obj` and save with AgX + exposure tonemapping."""
    bake_img = bpy.data.images.new(img_name, width=res, height=res, alpha=False)
    set_bake_target_image(obj, bake_img)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    print(f"[Bake] Baking COMBINED ({res}x{res}) for {obj.name} -> {os.path.basename(out_png_path)}")
    bpy.ops.object.bake(type="COMBINED")

    scene = bpy.context.scene
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    bake_img.save_render(filepath=out_png_path)
    print(f"[Bake] Saved {out_png_path}")
    return bake_img


def assign_baked_unlit_material(obj, img_path, mat_name):
    """Replace all slots on `obj` with a single clean unlit/emissive glTF material and drop old UVMap."""
    mesh = obj.data
    bake_uv = mesh.uv_layers.get("BakeUV")
    for uv in list(mesh.uv_layers):
        if uv != bake_uv:
            mesh.uv_layers.remove(uv)
    if bake_uv:
        mesh.uv_layers.active = bake_uv
        mesh.uv_layers.active_render = bake_uv

    mat = bpy.data.materials.new(name=mat_name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 1.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.0
    bsdf.inputs["Base Color"].default_value = (0.0, 0.0, 0.0, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 1.0

    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = load_image_cached(img_path, "sRGB")
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    mesh.materials.clear()
    mesh.materials.append(mat)


def convert_remaining_box_textures_to_uv():
    """Ensure non-baked meshes (books, etc.) use clean FLAT UV coordinates for glTF export."""
    for mat in bpy.data.materials:
        if not mat.use_nodes or not mat.node_tree:
            continue
        nt = mat.node_tree
        tc_node = next((n for n in nt.nodes if n.type == "TEX_COORD"), None)
        map_node = next((n for n in nt.nodes if n.type == "MAPPING"), None)
        if tc_node and map_node:
            for link in list(nt.links):
                if link.to_node == map_node and link.to_socket.name == "Vector":
                    nt.links.remove(link)
            if "UV" in tc_node.outputs:
                nt.links.new(tc_node.outputs["UV"], map_node.inputs["Vector"])
        for node in nt.nodes:
            if node.type == "TEX_IMAGE":
                node.projection = "FLAT"

    for obj in bpy.data.objects:
        if obj.type == "MESH" and not obj.data.uv_layers:
            obj.data.uv_layers.new(name="UVMap")


def verify_mesh_contract():
    """Fail fast if any deterministic mesh name from SPEC.md Section 4.3 is missing."""
    existing = set(bpy.data.objects.keys())
    missing = []
    for group, names in config.MESH_NAMES.items():
        for n in names:
            if n not in existing:
                missing.append(f"{group}:{n}")
    for required_baked in ("Baked_Room_Shell", "Baked_Desk_Furniture"):
        if required_baked not in existing:
            missing.append(f"baked:{required_baked}")
    if missing:
        raise RuntimeError(f"Missing deterministic meshes: {', '.join(missing)}")
    print(f"[Verify] All {sum(len(v) for v in config.MESH_NAMES.values())} deterministic mesh names + 2 baked shells present.")


def export_raw_glb(out_path):
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_lights=False,
        export_cameras=False,
        export_materials="EXPORT",
        export_image_format="AUTO",
        export_texcoords=True,
        export_normals=True,
    )
    print(f"[Export] Wrote raw GLB: {out_path}")


def main():
    v = VARIATIONS[1]  # Approved Var 2: Warm Taupe Plaster + Matte Wainscot · Satin American Walnut Desk

    clear_scene()
    mats = build_var2_materials(v)
    build_natural_shell(mats, v)
    build_production_workstation(mats)
    build_production_jerseys_and_collections(mats, v)
    build_organic_book_stacks(mats)
    # Add Hitbox_Books_Stack for the desk book stacks
    add_box("Hitbox_Books_Stack", (0.88, 0.874, -1.27), (0.58, 0.24, 0.38), mats["hitbox"], hide_render=True)
    build_var2_lighting(v)

    # 1. Render exact camera-matched Cycles posters FIRST (Lamp-ON)
    poster_samples = int(os.environ.get("POSTER_SAMPLES", "48"))

    configure_cycles(samples=poster_samples, width=1440, height=900)
    bpy.context.scene.view_settings.exposure = v["exposure"]
    cam_desktop = configure_camera("Cam_Desktop_Start", config.DESKTOP_OVERVIEW_START)
    bpy.context.scene.camera = cam_desktop
    desktop_png = os.path.join(OUT_DIR, "poster-desktop.png")
    bpy.context.scene.render.filepath = desktop_png
    print(f"[Poster] Rendering desktop poster ({poster_samples} samples) -> {desktop_png}")
    bpy.ops.render.render(write_still=True)

    configure_cycles(samples=poster_samples, width=780, height=1688)
    bpy.context.scene.view_settings.exposure = v["exposure"]
    cam_mobile = configure_camera("Cam_Mobile_Start", config.MOBILE_OVERVIEW_START)
    bpy.context.scene.camera = cam_mobile
    mobile_png = os.path.join(OUT_DIR, "poster-mobile.png")
    bpy.context.scene.render.filepath = mobile_png
    print(f"[Poster] Rendering mobile poster ({poster_samples} samples) -> {mobile_png}")
    bpy.ops.render.render(write_still=True)

    if os.environ.get("POSTER_ONLY") == "1":
        print("POSTER_ONLY=1 set; skipping lightmap bake and GLB export.")
        return

    # 2. Join static architecture & desk furniture into 2 bake shells
    room_prefixes = (
        "Room_Floor", "Study_Rug", "Room_Ceiling", "Wall_",
        "Baseboard_", "Crown_", "Wainscot_", "Dado_Cap_",
        "Ceiling_Beam_", "Window_Sill", "Window_Header",
        "Window_Mullion_", "Window_Transom", "Curtain_",
        "Rad_", "Jersey_PictureLight_", "Jersey_LeftWall_Light_",
        "Scarf_Rail_", "Pinboard_Felt", "Ticket_Pin_",
        "RightWall_PictureLight_", "BestXI_Board_Ledge",
    )
    desk_prefixes = (
        "Desk_Top", "Desk_Apron", "Desk_Pedestal_", "Desk_Drawer_",
        "Desk_Pull_", "Desk_Mat", "Desk_Keyboard_Base", "Desk_KeyRow_",
        "Desk_Mouse", "Desk_Coaster", "Desk_Mug_",
        "Monitor_Bezel_", "Monitor_Stand_", "Monitor_Base_",
        "MacBook_Base", "MacBook_Keyboard", "MacBook_Trackpad", "MacBook_Lid",
        "Programme_Rack_Side", "Programme_Rack_Back",
        "SquadSheet_Clipboard_Base", "SquadSheet_Clip_",
        "Lamp_Base_", "Lamp_Collar", "Lamp_Stem", "Lamp_Yoke_Cross",
        "Lamp_Knob_", "Lamp_PullChain", "Lamp_PullFinial",
        "Radio_Foot_", "Radio_Cabinet", "Radio_Bezel", "Radio_DialFrame",
        "Radio_Grille", "Radio_Crest", "Radio_Power_Knob", "Radio_Antenna",
    )

    all_mesh_names = [o.name for o in bpy.data.objects if o.type == "MESH"]
    room_names = [n for n in all_mesh_names if n.startswith(room_prefixes)]
    desk_names = [n for n in all_mesh_names if n.startswith(desk_prefixes)]

    baked_room = apply_modifiers_and_join(room_names, "Baked_Room_Shell")
    baked_desk = apply_modifiers_and_join(desk_names, "Baked_Desk_Furniture")

    prepare_bake_uv(baked_room)
    prepare_bake_uv(baked_desk)

    # Hide Lamp_Glow_Pool during bake so desk lightmap has pure Cycles lamp illumination
    glow_pool = bpy.data.objects.get("Lamp_Glow_Pool")
    if glow_pool:
        glow_pool.hide_render = True

    # 3. Bake Cycles COMBINED Lightmaps (Lamp-ON 2048x2048, Lamp-OFF 1024x1024)
    bake_samples = int(os.environ.get("BAKE_SAMPLES", "40"))
    configure_cycles(samples=bake_samples, width=2048, height=2048)
    bpy.context.scene.view_settings.exposure = v["exposure"]
    bpy.context.scene.render.bake.margin = 16
    bpy.context.scene.render.bake.use_clear = True

    room_on_png = os.path.join(OUT_DIR, "room-baked-on.png")
    desk_on_png = os.path.join(OUT_DIR, "desk-baked-on.png")
    room_off_png = os.path.join(OUT_DIR, "room-baked-off.png")
    desk_off_png = os.path.join(OUT_DIR, "desk-baked-off.png")

    bake_combined_to_file(baked_room, "Room_Baked_ON", 2048, room_on_png)
    bake_combined_to_file(baked_desk, "Desk_Baked_ON", 2048, desk_on_png)

    # Turn off Banker's Lamp lights & bulb emission for Lamp-OFF bake
    for lname in ("Light_BankersLamp_Spot", "Light_BankersLamp_Fill", "Light_Lamp_WallBounce"):
        lobj = bpy.data.objects.get(lname)
        if lobj and lobj.data:
            lobj.data.energy = 0.0
    for mname in ("Mat_Lamp_Bulb", "Mat_Lamp_Emerald"):
        mat = bpy.data.materials.get(mname)
        if mat and mat.use_nodes and mat.node_tree:
            bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if bsdf and "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = 0.0

    bake_combined_to_file(baked_room, "Room_Baked_OFF", 1024, room_off_png)
    bake_combined_to_file(baked_desk, "Desk_Baked_OFF", 1024, desk_off_png)

    if glow_pool:
        glow_pool.hide_render = False

    # Restore emerald shade emission for GLB export
    emerald_mat = bpy.data.materials.get("Mat_Lamp_Emerald")
    if emerald_mat and emerald_mat.use_nodes and emerald_mat.node_tree:
        bsdf = next((n for n in emerald_mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf and "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = 0.22

    # 4. Bind baked Lamp-ON textures onto Baked_Room_Shell & Baked_Desk_Furniture
    assign_baked_unlit_material(baked_room, room_on_png, "Mat_Baked_Room_Shell")
    assign_baked_unlit_material(baked_desk, desk_on_png, "Mat_Baked_Desk_Furniture")

    convert_remaining_box_textures_to_uv()
    verify_mesh_contract()

    raw_glb = os.path.join(OUT_DIR, "study-raw.glb")
    export_raw_glb(raw_glb)
    print("Production Var 2 Blender build + Cycles lightmap bake complete.")


if __name__ == "__main__":
    main()
