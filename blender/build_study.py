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
        "vinyl_black": make_simple_material("Mat_Vinyl", (0.012, 0.012, 0.014), roughness=0.16, metallic=0.15, coat=0.70),
        "vinyl_label": make_simple_material("Mat_Vinyl_Label", (0.76, 0.35, 0.18), roughness=0.50),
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
        "screen_left": make_emissive_image_material("Mat_Screen_Left", os.path.join(SCREENS_DIR, "screen_left.png"), strength=1.08, roughness=0.10, coat=0.55),
        "screen_center": make_emissive_image_material("Mat_Screen_Center", os.path.join(SCREENS_DIR, "screen_center.png"), strength=1.05, roughness=0.10, coat=0.55),
        "screen_right": make_emissive_image_material("Mat_Screen_Right", os.path.join(SCREENS_DIR, "screen_right.png"), strength=1.08, roughness=0.10, coat=0.55),
        "stadium_plate": make_night_stadium_material("Mat_Stadium_Plate", STADIUM_IMG, v["stadium_gamma"], v["stadium_value"], v["stadium_strength"]),
        "glass": make_soft_window_glass_material("Mat_Window_Glass"),
        "audio_led": make_simple_material("Mat_Audio_LED", (0.96, 0.48, 0.22), roughness=0.2, emission=(1.0, 0.50, 0.22), emission_strength=3.6),
        "tactical_board": make_image_surface_material("Mat_Tactical_Board", TACTICAL_BOARD_IMG, roughness=0.82, emission_strength=0.02),
        "puck_gold": make_simple_material("Mat_Puck_Gold", (0.80, 0.60, 0.24), roughness=0.34, metallic=0.45),
        "puck_parchment": make_simple_material("Mat_Puck_Parchment", (0.80, 0.77, 0.70), roughness=0.42),
        "puck_clay": make_simple_material("Mat_Puck_Clay", (0.76, 0.34, 0.20), roughness=0.42),
        "paper_cream": make_simple_material("Mat_Paper_Cream", (0.78, 0.74, 0.66), roughness=0.82),
        "matte_black": make_simple_material("Mat_Matte_Black", (0.022, 0.022, 0.024), roughness=0.52, metallic=0.10),
        "jersey_empty": make_simple_material("Mat_Jersey_Empty", (0.10, 0.09, 0.08), roughness=0.70),
        "hitbox": make_simple_material("Mat_Hitbox", (1.0, 0.5, 0.2), roughness=0.5, alpha=0.0),
    }


def build_production_workstation(mats):
    """Build Var 2 desk, monitors, mug, CC0 props, lamp, and turntable with all deterministic rigs."""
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

    add_box("Desk_Mat", (0.0, desk_surface_y + 0.003, desk_z + 0.16), (0.84, 0.006, 0.34), mats["leather"], bevel=0.002)
    add_box("Desk_Keyboard_Base", (0.0, desk_surface_y + 0.012, desk_z + 0.16), (0.34, 0.013, 0.12), mats["metal_dark"], bevel=0.004)
    for r in range(4):
        rz = desk_z + 0.120 + r * 0.025
        add_box(f"Desk_KeyRow_{r}", (0.0, desk_surface_y + 0.022, rz), (0.315, 0.008, 0.018), mats["trim_wood"], bevel=0.002)
    add_box("Desk_Mouse", (0.26, desk_surface_y + 0.013, desk_z + 0.18), (0.062, 0.020, 0.105), mats["metal_dark"], bevel=0.009)

    mx, mz = -0.52, desk_z + 0.27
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

    import_cc0_model("potted_plant_04", "CC0_WindowPlant", (-1.12, desk_surface_y, desk_z - 0.06), target_height=0.33, yaw_deg=22.0)
    import_cc0_model("mantel_clock_01", "CC0_MantelClock", (0.94, 0.850, -2.21), target_height=0.21, yaw_deg=-16.0)

    mon_y = desk_y + 0.305
    monitors = [
        ("Screen_Left", (-0.54, mon_y, desk_z - 0.14), 0.45, 0.275, 17.0, mats["screen_left"]),
        ("Screen_Center", (0.0, mon_y + 0.02, desk_z - 0.23), 0.55, 0.315, 0.0, mats["screen_center"]),
        ("Screen_Right", (0.54, mon_y, desk_z - 0.14), 0.45, 0.275, -17.0, mats["screen_right"]),
    ]
    for screen_name, pos, w_m, h_m, yaw, screen_mat in monitors:
        bezel_name = screen_name.replace("Screen_", "Monitor_Bezel_")
        add_box(bezel_name, pos, (w_m + 0.022, h_m + 0.022, 0.018), mats["metal_dark"], rot_z_deg=yaw, bevel=0.004)
        stand_name = screen_name.replace("Screen_", "Monitor_Stand_")
        add_box(stand_name, (pos[0], desk_y + 0.14, pos[2] - 0.02), (0.034, 0.24, 0.028), mats["metal_dark"], rot_z_deg=yaw, bevel=0.003)
        rad = math.radians(yaw)
        add_plane(
            screen_name,
            (pos[0] + math.sin(rad) * 0.012, pos[1], pos[2] + math.cos(rad) * 0.012),
            w_m,
            h_m,
            "+Z",
            screen_mat,
            yaw_deg=yaw,
        )

    # Sculpted Banker's Lamp
    lx, lz = -0.88, desk_z - 0.18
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
    add_plane("Lamp_Glow_Pool", (lx + 0.08, desk_surface_y + 0.003, lz + 0.14), 0.62, 0.52, "+Y", mats["lamp_glow"])
    add_box("Lamp_Hitbox", (lx, desk_y + 0.22, lz), (0.34, 0.44, 0.28), mats["hitbox"], hide_render=True)

    # Walnut Turntable with platter + vinyl LP parented for spinning, and gimbal tonearm pivot
    ax, az = 0.98, desk_z - 0.20
    base_y = desk_surface_y
    yaw = -12.0
    for fx, fz in ((-0.125, -0.10), (0.125, -0.10), (-0.125, 0.10), (0.125, 0.10)):
        add_cylinder(f"TT_Foot_{fx:.2f}_{fz:.2f}", (ax + fx, base_y + 0.007, az + fz), 0.015, 0.014, mats["aluminum"], vertices=20)
    add_box("Audio_Turntable_Body", (ax, base_y + 0.040, az), (0.33, 0.056, 0.27), mats["walnut"], rot_z_deg=yaw, bevel=0.006)
    add_box("Audio_Turntable_TopPlate", (ax, base_y + 0.069, az), (0.31, 0.005, 0.25), mats["metal_dark"], rot_z_deg=yaw, bevel=0.002)

    platter_y = base_y + 0.077
    px, pz = ax - 0.036, az
    platter = add_cylinder("Audio_Turntable_Platter", (px, platter_y, pz), 0.108, 0.012, mats["aluminum"], vertices=64)
    bpy.context.view_layer.update()
    vinyl_lp = add_cylinder("Audio_Vinyl_LP", (px, platter_y + 0.008, pz), 0.102, 0.0035, mats["vinyl_black"], vertices=64)
    vinyl_ring = add_cylinder("Audio_Vinyl_GrooveRing", (px, platter_y + 0.010, pz), 0.064, 0.001, mats["metal_dark"], vertices=48)
    vinyl_label = add_cylinder("Audio_Vinyl_Label", (px, platter_y + 0.0105, pz), 0.035, 0.0015, mats["vinyl_label"], vertices=48)
    spindle = add_cylinder("Audio_Spindle", (px, platter_y + 0.019, pz), 0.0035, 0.018, mats["aluminum"], vertices=16)
    for disc_part in (vinyl_lp, vinyl_ring, vinyl_label, spindle):
        disc_part.parent = platter
        disc_part.matrix_parent_inverse = platter.matrix_world.inverted()

    gx, gy, gz = ax + 0.106, base_y + 0.083, az - 0.070
    pivot = bpy.data.objects.new("Audio_Tonearm_Pivot", None)
    bpy.context.collection.objects.link(pivot)
    pivot.location = config.three_to_blender((gx, gy, gz))
    bpy.context.view_layer.update()

    add_cylinder("TT_Gimbal_Base", (gx, gy, gz), 0.022, 0.020, mats["metal_dark"], vertices=28)
    cw = add_cylinder("TT_Counterweight", (gx + 0.004, gy + 0.014, gz - 0.024), 0.011, 0.022, mats["aluminum"], vertices=24, rot_euler=(math.radians(90.0), 0.0, math.radians(4.0)))
    arm = add_cylinder("TT_Tonearm", (gx - 0.006, gy + 0.014, gz + 0.064), 0.0032, 0.165, brass, vertices=16, rot_euler=(math.radians(90.0), 0.0, math.radians(4.0)))
    head = add_box("TT_Headshell", (gx - 0.010, gy + 0.010, gz + 0.145), (0.015, 0.009, 0.028), mats["metal_dark"], rot_z_deg=4, bevel=0.002)
    for arm_part in (cw, arm, head):
        arm_part.parent = pivot
        arm_part.matrix_parent_inverse = pivot.matrix_world.inverted()

    add_box("TT_PitchSlot", (ax + 0.122, base_y + 0.073, az + 0.040), (0.011, 0.004, 0.068), mats["metal_dark"], rot_z_deg=yaw)
    add_cylinder("TT_Knob", (ax + 0.108, base_y + 0.079, az + 0.095), 0.012, 0.013, brass, vertices=24)
    add_box("Audio_Speaker_LED", (ax + 0.118, base_y + 0.043, az + 0.136), (0.018, 0.009, 0.009), mats["audio_led"], rot_z_deg=yaw)
    add_box("Audio_Speaker_Hitbox", (ax, desk_y + 0.14, az), (0.38, 0.28, 0.34), mats["hitbox"], hide_render=True)

    add_box("Hitbox_Workstation", (0.0, 1.04, desk_z - 0.04), (1.48, 0.72, 0.74), mats["hitbox"], hide_render=True)


def build_production_jerseys_and_tactical_board(mats, v):
    """Build all 6 deterministic Jersey_Slot_01..06 + Tactical Board + Hitboxes."""
    jz = -2.23
    frame_mat = mats["matte_black"]
    frame_depth = 0.056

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
        bpy.context.view_layer.update()

        frame = add_box(f"Jersey_Frame_{idx:02d}", (sx, sy, sz), (0.54, 0.66, frame_depth), frame_mat, bevel=0.005)
        frame.parent = slot_empty
        frame.matrix_parent_inverse = slot_empty.matrix_world.inverted()

        if idx <= 4:
            jmat = make_image_surface_material(
                f"Mat_Jersey_Art_{idx:02d}",
                os.path.join(JERSEYS_DIR, jersey_files[idx - 1]),
                roughness=0.52,
                emission_strength=0.02,
            )
        else:
            jmat = mats["jersey_empty"]

        canvas = add_plane(f"Jersey_Canvas_{idx:02d}", (sx, sy, sz + frame_depth / 2 + 0.002), 0.45, 0.57, "+Z", jmat)
        canvas.parent = slot_empty
        canvas.matrix_parent_inverse = slot_empty.matrix_world.inverted()

        if idx > 4:
            frame.hide_render = True
            canvas.hide_render = True

    for lx in (-1.64, 1.64):
        add_box(f"Jersey_PictureLight_{lx:.2f}", (lx, 2.39, jz + 0.10), (0.34, 0.022, 0.036), mats["brass"], bevel=0.003)

    hb_l = add_box("Hitbox_Jerseys", (-1.64, 1.60, jz + 0.08), (0.68, 1.52, 0.24), mats["hitbox"], hide_render=True)
    hb_r = add_box("Hitbox_Jerseys_R", (1.64, 1.60, jz + 0.08), (0.68, 1.52, 0.24), mats["hitbox"], hide_render=True)
    bpy.ops.object.select_all(action="DESELECT")
    hb_l.select_set(True)
    hb_r.select_set(True)
    bpy.context.view_layer.objects.active = hb_l
    bpy.ops.object.join()

    # Tabletop Tactical Board
    desk_y = 0.76
    desk_z = -1.45
    tx, ty, tz = -0.88, desk_y + 0.145, desk_z + 0.25

    board_root = bpy.data.objects.new("Tactical_Board_Root", None)
    bpy.context.collection.objects.link(board_root)

    board_parts = [
        add_box("Tactical_Board_Frame", (0.0, 0.0, 0.0), (0.33, 0.235, 0.016), mats["walnut"], bevel=0.004),
        add_box("Tactical_Board_Ledge", (0.0, -0.112, 0.016), (0.33, 0.014, 0.024), mats["trim_wood"], bevel=0.002),
        add_plane("Tactical_Board_Surface", (0.0, 0.0, 0.010), 0.295, 0.20, "+Z", mats["tactical_board"]),
    ]
    for sx in (-0.095, 0.095):
        strut = add_box(f"Tactical_Easel_Strut_{sx:+.2f}", (sx, -0.048, -0.048), (0.014, 0.17, 0.012), mats["trim_wood"], bevel=0.002)
        strut.rotation_euler = (math.radians(32.0), 0.0, 0.0)
        board_parts.append(strut)

    default_433 = [
        (-0.115, 0.000),
        (-0.064, -0.058),
        (-0.070, -0.020),
        (-0.070, 0.020),
        (-0.064, 0.058),
        (-0.012, 0.000),
        (0.016, -0.042),
        (0.016, 0.042),
        (0.076, -0.056),
        (0.090, 0.000),
        (0.076, 0.056),
    ]
    for p_idx, (px, py) in enumerate(default_433, start=1):
        pmat = mats["puck_gold"] if p_idx == 1 else mats["puck_parchment"] if p_idx <= 5 else mats["puck_clay"]
        puck = add_cylinder(f"Tactical_Puck_{p_idx:02d}", (px, py, 0.013), 0.0075, 0.005, pmat, vertices=20, rot_euler=(math.radians(90.0), 0.0, 0.0))
        board_parts.append(puck)

    for part in board_parts:
        part.parent = board_root

    board_root.location = config.three_to_blender((tx, ty, tz))
    board_root.rotation_mode = "XYZ"
    board_root.rotation_euler = (math.radians(-18.0), 0.0, math.radians(24.0))
    bpy.context.view_layer.update()

    add_box("Hitbox_Career", (tx, desk_y + 0.16, tz), (0.40, 0.32, 0.28), mats["hitbox"], hide_render=True)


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

    add_light("Light_BankersLamp_Spot", "SPOT", (-0.84, 1.07, -1.60), v["lamp_spot_energy"], (1.0, 0.66, 0.26), spot_deg=102.0, spot_blend=0.65, target_three=(-0.56, 0.78, -1.26))
    add_light("Light_BankersLamp_Fill", "POINT", (-0.86, 1.03, -1.56), v["lamp_fill_energy"], (1.0, 0.68, 0.30))
    add_light("Light_Lamp_WallBounce", "POINT", (-0.98, 1.18, -1.45), 14.0, (1.0, 0.68, 0.32))
    add_light("Light_Overhead_Soft", "AREA", (0.0, 2.78, -0.35), v["overhead_energy"], (1.0, 0.76, 0.48), size=2.2, target_three=(0.0, 0.4, -0.8))
    add_light("Light_Stadium_Spill", "AREA", (0.0, 1.82, -2.14), v["stadium_spill_energy"], (0.56, 0.76, 1.0), size=2.1, target_three=(0.0, 0.80, -0.20))

    je = v["jersey_spot_energy"]
    add_light("Light_Jerseys_L", "SPOT", (-1.64, 2.35, -1.90), je, (1.0, 0.80, 0.52), spot_deg=60.0, spot_blend=0.65, target_three=(-1.64, 1.56, -2.23))
    add_light("Light_Jerseys_R", "SPOT", (1.64, 2.35, -1.90), je, (1.0, 0.80, 0.52), spot_deg=60.0, spot_blend=0.65, target_three=(1.64, 1.56, -2.23))
    add_light("Light_RightDesk_Accent", "SPOT", (0.92, 1.72, -0.92), 18.0, (1.0, 0.78, 0.50), spot_deg=56.0, spot_blend=0.65, target_three=(0.88, 0.84, -1.28))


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
    build_production_jerseys_and_tactical_board(mats, v)
    build_organic_book_stacks(mats)
    # Add Hitbox_Bookshelf for the desk book stacks
    add_box("Hitbox_Bookshelf", (0.88, 0.874, -1.27), (0.58, 0.24, 0.38), mats["hitbox"], hide_render=True)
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
        "Rad_", "Jersey_PictureLight_",
    )
    desk_prefixes = (
        "Desk_Top", "Desk_Apron", "Desk_Pedestal_", "Desk_Drawer_",
        "Desk_Pull_", "Desk_Mat", "Desk_Keyboard_Base", "Desk_KeyRow_",
        "Desk_Mouse", "Desk_Coaster", "Desk_Mug_",
        "Monitor_Bezel_", "Monitor_Stand_",
        "Lamp_Base_", "Lamp_Collar", "Lamp_Stem", "Lamp_Yoke_Cross",
        "Lamp_Knob_", "Lamp_PullChain", "Lamp_PullFinial",
        "TT_Foot_", "Audio_Turntable_Body", "Audio_Turntable_TopPlate",
        "TT_Gimbal_Base", "TT_PitchSlot", "TT_Knob",
        "Tactical_Board_Frame", "Tactical_Board_Ledge", "Tactical_Easel_Strut_",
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
