"""
Gate B v2 — High-Craft PBR & CC0 Hero Props Polish Preview.

Uses:
  - Verified CC0 Poly Haven 1K PBR textures (american_walnut_veneer, dark_wood,
    dark_wooden_planks, brown_leather, poly_wool_herringbone)
  - Verified CC0 Poly Haven 3D models (potted_plant_04, mantel_clock_01, binder_notebook)
  - High-craft sculpted curved-hood emerald banker's lamp & walnut vinyl turntable
  - Photoreal elevated floodlit Stamford Bridge pitch vista (`public/scene/stadium-poster.png`)
  - Realistic dark-slate monitor UI previews (`blender/assets/screens/*.png`)

Run headlessly:
    blender --background --python blender/gate_b_v2_polish.py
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
    build_bookshelf,
    build_recessed_panel_strip,
    clear_scene,
    configure_camera,
    configure_cycles,
    make_plaster_material,
    make_simple_material,
)
from gate_b_scene import (  # noqa: E402
    build_front_jerseys_and_left_career,
    make_rain_glass_material,
)

ASSETS_DIR = os.path.join(BLENDER_DIR, "assets")
TEX_DIR = os.path.join(ASSETS_DIR, "textures")
MOD_DIR = os.path.join(ASSETS_DIR, "models")
SCREENS_DIR = os.path.join(ASSETS_DIR, "screens")
STADIUM_IMG = os.path.join(REPO_ROOT, "public", "scene", "stadium-poster.png")


# ---------------------------------------------------------------------------
# Real Poly Haven PBR Image-Texture Material Loader (Box-Projected)
# ---------------------------------------------------------------------------
def load_image_cached(filepath, colorspace="sRGB"):
    img = bpy.data.images.load(filepath, check_existing=True)
    try:
        img.colorspace_settings.name = colorspace
    except Exception:
        pass
    return img


def make_pbr_material(name, slug, scale=(1.0, 1.0, 1.0), tint=None, rough_mult=1.0, normal_strength=0.65):
    """Build a Principled BSDF material from Poly Haven 1K diffuse/rough/nor_gl maps."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = scale
    nt.links.new(tc.outputs["Object"], mapping.inputs["Vector"])

    folder = os.path.join(TEX_DIR, slug)

    def add_tex(fname, colorspace):
        p = os.path.join(folder, fname)
        if not os.path.exists(p):
            return None
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = load_image_cached(p, colorspace)
        node.projection = "BOX"
        node.projection_blend = 0.25
        nt.links.new(mapping.outputs["Vector"], node.inputs["Vector"])
        return node

    diff = add_tex("diffuse.jpg", "sRGB")
    if diff:
        if tint is not None:
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            mix.blend_type = "MULTIPLY"
            mix.inputs["Factor"].default_value = 0.72
            mix.inputs["B"].default_value = (*tint, 1.0)
            nt.links.new(diff.outputs["Color"], mix.inputs["A"])
            nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
        else:
            nt.links.new(diff.outputs["Color"], bsdf.inputs["Base Color"])

    rough = add_tex("rough.jpg", "Non-Color")
    if rough:
        if abs(rough_mult - 1.0) > 0.01:
            math_node = nt.nodes.new("ShaderNodeMath")
            math_node.operation = "MULTIPLY"
            math_node.use_clamp = True
            math_node.inputs[1].default_value = rough_mult
            nt.links.new(rough.outputs["Color"], math_node.inputs[0])
            nt.links.new(math_node.outputs["Value"], bsdf.inputs["Roughness"])
        else:
            nt.links.new(rough.outputs["Color"], bsdf.inputs["Roughness"])

    nor = add_tex("nor_gl.jpg", "Non-Color")
    if nor:
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = normal_strength
        nt.links.new(nor.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_radial_glow_material(name):
    """Soft radial alpha falloff warm lamp pool with zero rectangular edge."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mix = nt.nodes.new("ShaderNodeMixShader")
    transp = nt.nodes.new("ShaderNodeBsdfTransparent")
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Color"].default_value = (1.0, 0.72, 0.32, 1.0)
    emit.inputs["Strength"].default_value = 0.55

    tc = nt.nodes.new("ShaderNodeTexCoord")
    grad = nt.nodes.new("ShaderNodeTexGradient")
    grad.gradient_type = "SPHERICAL"
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Location"].default_value = (-1.0, -1.0, 0.0)
    mapping.inputs["Scale"].default_value = (2.0, 2.0, 1.0)

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    ramp.color_ramp.elements[1].position = 1.0
    ramp.color_ramp.elements[1].color = (0.22, 0.22, 0.22, 1.0)

    nt.links.new(tc.outputs["UV"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], grad.inputs["Vector"])
    nt.links.new(grad.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], mix.inputs["Fac"])
    nt.links.new(transp.outputs["BSDF"], mix.inputs[1])
    nt.links.new(emit.outputs["Emission"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return mat


def make_emissive_image_material(name, filepath, strength=1.25, roughness=0.10, coat=0.4):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Emission Strength"].default_value = strength
    if coat > 0.0 and "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat

    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = load_image_cached(filepath, "sRGB")
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


# ---------------------------------------------------------------------------
# Verified CC0 Poly Haven glTF Prop Importer
# ---------------------------------------------------------------------------
def import_cc0_model(slug, name_prefix, target_pos_three, target_height, yaw_deg=0.0):
    """Import a Poly Haven glTF model, normalize its height, and seat its bottom flush on target_pos_three."""
    gltf_path = os.path.join(MOD_DIR, slug, f"{slug}.gltf")
    if not os.path.exists(gltf_path):
        print(f"[Warn] Missing CC0 model: {gltf_path}")
        return None

    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=gltf_path)
    new_objs = [o for o in bpy.data.objects if o not in before]
    if not new_objs:
        return None

    root = bpy.data.objects.new(name_prefix, None)
    bpy.context.collection.objects.link(root)

    # Compute world-space bounding box of imported mesh objects
    mesh_objs = [o for o in new_objs if o.type == "MESH"]
    bpy.context.view_layer.update()
    min_v = Vector((1e9, 1e9, 1e9))
    max_v = Vector((-1e9, -1e9, -1e9))
    for o in mesh_objs:
        for corner in o.bound_box:
            wc = o.matrix_world @ Vector(corner)
            min_v.x = min(min_v.x, wc.x)
            min_v.y = min(min_v.y, wc.y)
            min_v.z = min(min_v.z, wc.z)
            max_v.x = max(max_v.x, wc.x)
            max_v.y = max(max_v.y, wc.y)
            max_v.z = max(max_v.z, wc.z)

    cur_h = max(1e-4, max_v.z - min_v.z)
    scale_f = target_height / cur_h
    center_xy = Vector(((min_v.x + max_v.x) * 0.5, (min_v.y + max_v.y) * 0.5, min_v.z))

    # Parent top-level imported objects to root after offsetting so origin sits at bottom-center
    for o in new_objs:
        if o.parent is None:
            o.location = (o.location - center_xy) * scale_f
            o.scale = o.scale * scale_f
            o.parent = root

    root.location = config.three_to_blender(target_pos_three)
    root.rotation_euler = (0.0, 0.0, math.radians(yaw_deg))
    return root


# ---------------------------------------------------------------------------
# High-Craft Sculpted Banker's Lamp & Walnut Turntable
# ---------------------------------------------------------------------------
def build_sculpted_bankers_lamp(mats, desk_y, desk_z):
    lx, lz = -1.04, desk_z - 0.22
    brass = mats["brass"]

    # Stepped turned brass base (3 concentric tiers + beveled collar)
    add_cylinder("Lamp_Base_01", (lx, desk_y + 0.034, lz), 0.092, 0.012, brass, vertices=48)
    add_cylinder("Lamp_Base_02", (lx, desk_y + 0.045, lz), 0.074, 0.014, brass, vertices=48)
    add_cylinder("Lamp_Base_03", (lx, desk_y + 0.058, lz), 0.044, 0.014, brass, vertices=48)
    add_cylinder("Lamp_Collar", (lx, desk_y + 0.072, lz), 0.022, 0.018, brass, vertices=36)

    # Tapered brass stem + upper yoke arm
    add_cylinder("Lamp_Stem", (lx, desk_y + 0.215, lz), 0.010, 0.28, brass, vertices=28)
    add_cylinder("Lamp_Yoke_Cross", (lx, desk_y + 0.352, lz + 0.022), 0.006, 0.265, brass, vertices=20, rot_euler=(0.0, math.radians(90.0), math.radians(14.0)))
    # Knurled brass side thumbscrews
    add_cylinder("Lamp_Knob_L", (lx - 0.132, desk_y + 0.352, lz + 0.055), 0.016, 0.014, brass, vertices=24, rot_euler=(0.0, math.radians(90.0), math.radians(14.0)))
    add_cylinder("Lamp_Knob_R", (lx + 0.132, desk_y + 0.352, lz - 0.011), 0.016, 0.014, brass, vertices=24, rot_euler=(0.0, math.radians(90.0), math.radians(14.0)))

    # Sculpted hollow arched emerald glass hood (Lamp_Shade) via half-cylinder + Solidify
    shade_y = desk_y + 0.355
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=36,
        radius=0.068,
        depth=0.25,
        location=config.three_to_blender((lx, shade_y, lz + 0.024)),
        end_fill_type="NOTHING",
    )
    shade = bpy.context.active_object
    shade.name = "Lamp_Shade"
    shade.rotation_euler = (0.0, math.radians(90.0), math.radians(14.0))
    # Delete bottom faces so it forms a true open-bottom arched cased-glass banker's hood!
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    bpy.ops.object.mode_set(mode="OBJECT")
    for poly in shade.data.polygons:
        # In local cylinder space before rotation, X > 0.01 points downward after +90° Y rotation
        if poly.center.x > 0.012:
            poly.select = True
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.delete(type="FACE")
    bpy.ops.object.mode_set(mode="OBJECT")
    sol = shade.modifiers.new(name="Solidify", type="SOLIDIFY")
    sol.thickness = 0.006
    shade.data.materials.append(mats["lamp_emerald"])
    for poly in shade.data.polygons:
        poly.use_smooth = True

    # Warm glowing tubular filament bulb nestled inside the arched shade
    add_cylinder("Lamp_Bulb", (lx, shade_y - 0.008, lz + 0.024), 0.016, 0.11, mats["lamp_bulb"], vertices=24, rot_euler=(0.0, math.radians(90.0), math.radians(14.0)))
    # Brass pull-chain + teardrop finial
    add_cylinder("Lamp_PullChain", (lx + 0.055, shade_y - 0.075, lz + 0.036), 0.0022, 0.10, brass, vertices=12)
    add_cylinder("Lamp_PullFinial", (lx + 0.055, shade_y - 0.128, lz + 0.036), 0.006, 0.016, brass, vertices=16)

    add_plane("Lamp_Glow_Pool", (lx + 0.05, desk_y + 0.031, lz + 0.08), 0.56, 0.48, "+Y", mats["lamp_glow"])
    add_box("Lamp_Hitbox", (lx, desk_y + 0.22, lz), (0.34, 0.44, 0.28), mats["hitbox"], hide_render=True)


def build_sculpted_turntable(mats, desk_y, desk_z):
    ax, az = 0.98, desk_z - 0.20
    base_y = desk_y + 0.030
    yaw = -12.0

    # 4 brushed-aluminum isolation feet
    for fx, fz in ((-0.125, -0.10), (0.125, -0.10), (-0.125, 0.10), (0.125, 0.10)):
        add_cylinder(f"TT_Foot_{fx:.2f}_{fz:.2f}", (ax + fx, base_y + 0.008, az + fz), 0.016, 0.014, mats["aluminum"], vertices=20)

    # Real walnut-veneer plinth with dark-metal sub-plate
    add_box("Audio_Turntable_Body", (ax, base_y + 0.041, az), (0.33, 0.056, 0.27), mats["walnut"], rot_z_deg=yaw, bevel=0.006)
    add_box("Audio_Turntable_TopPlate", (ax, base_y + 0.070, az), (0.31, 0.005, 0.25), mats["metal_dark"], rot_z_deg=yaw, bevel=0.002)

    # Spun-aluminum platter + grooved black vinyl LP + clay center label + chrome spindle
    platter_y = base_y + 0.078
    px, pz = ax - 0.036, az
    add_cylinder("Audio_Turntable_Platter", (px, platter_y, pz), 0.108, 0.012, mats["aluminum"], vertices=64)
    add_cylinder("Audio_Vinyl_LP", (px, platter_y + 0.008, pz), 0.102, 0.0035, mats["vinyl_black"], vertices=64)
    add_cylinder("Audio_Vinyl_GrooveRing", (px, platter_y + 0.010, pz), 0.064, 0.001, mats["metal_dark"], vertices=48)
    add_cylinder("Audio_Vinyl_Label", (px, platter_y + 0.0105, pz), 0.035, 0.0015, mats["vinyl_label"], vertices=48)
    add_cylinder("Audio_Spindle", (px, platter_y + 0.019, pz), 0.0035, 0.018, mats["aluminum"], vertices=16)

    # Tonearm pivot Empty at gimbal center so Three.js smoothly drops the tonearm onto the vinyl
    gx, gy, gz = ax + 0.106, base_y + 0.084, az - 0.070
    pivot = bpy.data.objects.new("Audio_Tonearm_Pivot", None)
    bpy.context.collection.objects.link(pivot)
    pivot.location = config.three_to_blender((gx, gy, gz))
    bpy.context.view_layer.update()

    add_cylinder("TT_Gimbal_Base", (gx, gy, gz), 0.022, 0.020, mats["metal_dark"], vertices=28)
    cw = add_cylinder("TT_Counterweight", (gx + 0.004, gy + 0.014, gz - 0.024), 0.011, 0.022, mats["aluminum"], vertices=24, rot_euler=(math.radians(90.0), 0.0, math.radians(4.0)))
    arm = add_cylinder("TT_Tonearm", (gx - 0.006, gy + 0.014, gz + 0.064), 0.0032, 0.165, mats["brass"], vertices=16, rot_euler=(math.radians(90.0), 0.0, math.radians(4.0)))
    head = add_box("TT_Headshell", (gx - 0.010, gy + 0.010, gz + 0.145), (0.015, 0.009, 0.028), mats["metal_dark"], rot_z_deg=4, bevel=0.002)

    for part in (cw, arm, head):
        part.parent = pivot
        part.matrix_parent_inverse = pivot.matrix_world.inverted()

    # Pitch fader & rotary speed/volume knob + glowing amber LED
    add_box("TT_PitchSlot", (ax + 0.122, base_y + 0.074, az + 0.040), (0.011, 0.004, 0.068), mats["metal_dark"], rot_z_deg=yaw)
    add_cylinder("TT_Knob", (ax + 0.108, base_y + 0.080, az + 0.095), 0.012, 0.013, mats["brass"], vertices=24)
    add_box("Audio_Speaker_LED", (ax + 0.118, base_y + 0.044, az + 0.136), (0.018, 0.009, 0.009), mats["audio_led"], rot_z_deg=yaw)
    add_box("Audio_Speaker_Hitbox", (ax, desk_y + 0.14, az), (0.38, 0.28, 0.34), mats["hitbox"], hide_render=True)


def build_materials(stadium_img_path):
    return {
        # Real CC0 Poly Haven 1K PBR Image Textures!
        "oak_dark": make_pbr_material("Mat_Oak_Dark", "dark_wood", scale=(0.9, 0.9, 0.9), tint=(0.45, 0.34, 0.26), rough_mult=0.88),
        "oak_panel": make_pbr_material("Mat_Oak_Panel", "dark_wood", scale=(0.8, 0.8, 0.8), tint=(0.56, 0.42, 0.32), rough_mult=0.92),
        "oak_trim": make_pbr_material("Mat_Oak_Trim", "dark_wood", scale=(1.1, 1.1, 1.1), tint=(0.36, 0.27, 0.20), rough_mult=0.82),
        "oak_desk": make_pbr_material("Mat_Oak_Desk", "dark_wood", scale=(0.95, 0.95, 0.95), tint=(0.60, 0.44, 0.32), rough_mult=0.68, normal_strength=0.45),
        "walnut": make_pbr_material("Mat_Walnut", "dark_wood", scale=(1.5, 1.5, 1.5), tint=(0.52, 0.36, 0.24), rough_mult=0.66, normal_strength=0.45),
        "floor_wood": make_pbr_material("Mat_Floor_Wood", "dark_wooden_planks", scale=(0.75, 0.75, 0.75), tint=(0.58, 0.48, 0.40), rough_mult=0.82, normal_strength=0.70),
        "leather": make_pbr_material("Mat_Leather", "brown_leather", scale=(2.8, 2.8, 2.8), tint=(0.38, 0.28, 0.22), rough_mult=0.88, normal_strength=0.55),
        "rug": make_pbr_material("Mat_Rug", "poly_wool_herringbone", scale=(2.6, 2.6, 2.6), tint=(0.36, 0.20, 0.16), rough_mult=1.05, normal_strength=0.75),
        "rug_border": make_pbr_material("Mat_Rug_Border", "poly_wool_herringbone", scale=(2.6, 2.6, 2.6), tint=(0.18, 0.13, 0.10), rough_mult=1.05, normal_strength=0.65),
        "ceiling": make_plaster_material("Mat_Ceiling", (0.028, 0.025, 0.023), roughness=0.90),
        "metal_dark": make_simple_material("Mat_Metal_Dark", (0.026, 0.027, 0.032), roughness=0.26, metallic=0.86),
        "aluminum": make_simple_material("Mat_Aluminum", (0.68, 0.70, 0.72), roughness=0.20, metallic=0.94),
        "vinyl_black": make_simple_material("Mat_Vinyl", (0.010, 0.010, 0.012), roughness=0.14, metallic=0.15, coat=0.75),
        "vinyl_label": make_simple_material("Mat_Vinyl_Label", (0.76, 0.35, 0.18), roughness=0.45),
        "brass": make_simple_material("Mat_Brass", (0.72, 0.54, 0.24), roughness=0.20, metallic=0.94),
        "ceramic_mug": make_simple_material("Mat_Ceramic", (0.10, 0.10, 0.10), roughness=0.18, coat=0.65),
        "lamp_emerald": make_simple_material(
            "Mat_Lamp_Emerald",
            (0.02, 0.24, 0.12),
            roughness=0.10,
            emission=(0.06, 0.50, 0.24),
            emission_strength=2.5,
            coat=0.90,
        ),
        "lamp_bulb": make_simple_material("Mat_Lamp_Bulb", (1.0, 0.88, 0.62), roughness=0.1, emission=(1.0, 0.76, 0.38), emission_strength=9.0),
        "lamp_glow": make_radial_glow_material("Mat_Lamp_Glow"),
        "screen_left": make_emissive_image_material("Mat_Screen_Left", os.path.join(SCREENS_DIR, "screen_left.png"), strength=1.22, roughness=0.08, coat=0.65),
        "screen_center": make_emissive_image_material("Mat_Screen_Center", os.path.join(SCREENS_DIR, "screen_center.png"), strength=1.18, roughness=0.08, coat=0.65),
        "screen_right": make_emissive_image_material("Mat_Screen_Right", os.path.join(SCREENS_DIR, "screen_right.png"), strength=1.22, roughness=0.08, coat=0.65),
        "stadium_plate": make_emissive_image_material("Mat_Stadium_Plate", stadium_img_path, strength=1.55, roughness=0.4, coat=0.0),
        "glass": make_rain_glass_material("Mat_Window_Glass", rain_density=0.32),
        "audio_led": make_simple_material("Mat_Audio_LED", (0.96, 0.48, 0.22), roughness=0.2, emission=(1.0, 0.50, 0.22), emission_strength=4.2),
        "board_bg": make_plaster_material("Mat_Board_BG", (0.07, 0.062, 0.055), roughness=0.85),
        "board_card": make_plaster_material("Mat_Board_Card", (0.68, 0.64, 0.56), roughness=0.72, bump_strength=0.02),
        "hitbox": make_simple_material("Mat_Hitbox", (1.0, 0.5, 0.2), roughness=0.5, alpha=0.0),
        "jersey_chelsea": make_simple_material("Mat_Jersey_Chelsea", (0.02, 0.14, 0.46), roughness=0.62),
        "jersey_japan": make_simple_material("Mat_Jersey_Japan", (0.76, 0.78, 0.82), roughness=0.62),
        "jersey_hk": make_simple_material("Mat_Jersey_HK", (0.56, 0.04, 0.08), roughness=0.62),
        "jersey_sturm": make_simple_material("Mat_Jersey_Sturm", (0.08, 0.08, 0.09), roughness=0.62),
        "jersey_empty": make_simple_material("Mat_Jersey_Empty", (0.10, 0.09, 0.08), roughness=0.70),
    }


def build_var1_pbr_shell(mats):
    w, d, h = config.ROOM_WIDTH, config.ROOM_DEPTH, 2.95
    z_back = -d / 2.0
    win_w = 2.46
    win_y_bot, win_y_top = 0.82, 2.58
    win_h = win_y_top - win_y_bot
    win_y_mid = (win_y_bot + win_y_top) / 2.0
    side_w = (w - win_w) / 2.0

    add_box("Room_Floor", (0.0, -0.05, 0.0), (w + 0.3, 0.1, d + 0.3), mats["floor_wood"])
    add_box("Study_Rug_Border", (0.0, 0.006, -0.45), (3.40, 0.012, 2.65), mats["rug_border"], bevel=0.004)
    add_box("Study_Rug", (0.0, 0.011, -0.45), (3.08, 0.012, 2.34), mats["rug"], bevel=0.004)
    add_box("Room_Ceiling", (0.0, h + 0.05, 0.0), (w + 0.3, 0.1, d + 0.3), mats["ceiling"])

    add_box("Wall_Left", (-w / 2 - 0.05, h / 2, 0.0), (0.1, h, d + 0.2), mats["oak_panel"])
    add_box("Wall_Right", (w / 2 + 0.05, h / 2, 0.0), (0.1, h, d + 0.2), mats["oak_panel"])
    add_box("Wall_Front", (0.0, h / 2, d / 2 + 0.05), (w + 0.2, h, 0.1), mats["oak_panel"])
    add_box("Wall_Back_Left", (-w / 2 + side_w / 2, h / 2, z_back - 0.05), (side_w, h, 0.1), mats["oak_panel"])
    add_box("Wall_Back_Right", (w / 2 - side_w / 2, h / 2, z_back - 0.05), (side_w, h, 0.1), mats["oak_panel"])
    add_box("Wall_Back_Bottom", (0.0, win_y_bot / 2, z_back - 0.05), (win_w, win_y_bot, 0.1), mats["oak_panel"])
    add_box("Wall_Back_Top", (0.0, win_y_top + (h - win_y_top) / 2, z_back - 0.05), (win_w, h - win_y_top, 0.1), mats["oak_panel"])

    add_box("Baseboard_Back", (0.0, 0.065, z_back + 0.015), (w, 0.13, 0.03), mats["oak_trim"], bevel=0.004)
    add_box("Baseboard_Left", (-w / 2 + 0.015, 0.065, 0.0), (0.03, 0.13, d), mats["oak_trim"], bevel=0.004)
    add_box("Baseboard_Right", (w / 2 - 0.015, 0.065, 0.0), (0.03, 0.13, d), mats["oak_trim"], bevel=0.004)
    add_box("Crown_Back", (0.0, h - 0.055, z_back + 0.035), (w, 0.11, 0.07), mats["oak_trim"], bevel=0.008)
    add_box("Crown_Left", (-w / 2 + 0.035, h - 0.055, 0.0), (0.07, 0.11, d), mats["oak_trim"], bevel=0.008)
    add_box("Crown_Right", (w / 2 - 0.035, h - 0.055, 0.0), (0.07, 0.11, d), mats["oak_trim"], bevel=0.008)

    add_box("ChairRail_Left", (-w / 2 + 0.025, 0.92, 0.0), (0.05, 0.055, d), mats["oak_trim"], bevel=0.005)
    add_box("ChairRail_Right", (w / 2 - 0.025, 0.92, 0.0), (0.05, 0.055, d), mats["oak_trim"], bevel=0.005)
    build_recessed_panel_strip("Panel_Left_Lo", "X", -w / 2, -2.2, 2.0, 0.14, 0.88, 6, mats, +1)
    build_recessed_panel_strip("Panel_Left_Hi", "X", -w / 2, -2.2, 2.0, 0.96, h - 0.14, 6, mats, +1)
    build_recessed_panel_strip("Panel_Right_Lo", "X", w / 2, -2.2, 2.0, 0.14, 0.88, 6, mats, -1)
    build_recessed_panel_strip("Panel_Right_Hi", "X", w / 2, -2.2, 2.0, 0.96, h - 0.14, 6, mats, -1)
    build_recessed_panel_strip("Panel_Back_L_Lo", "Z", z_back, -w / 2 + 0.06, -win_w / 2 - 0.08, 0.14, 0.86, 1, mats, +1)
    build_recessed_panel_strip("Panel_Back_R_Lo", "Z", z_back, win_w / 2 + 0.08, w / 2 - 0.06, 0.14, 0.86, 1, mats, +1)

    for bz in (-1.55, -0.35, 0.85):
        add_box(f"Ceiling_Beam_{bz:.2f}", (0.0, h - 0.07, bz), (w, 0.14, 0.16), mats["oak_trim"], bevel=0.006)
    for bx in (-1.15, 1.15):
        add_box(f"Ceiling_CrossBeam_{bx:.2f}", (bx, h - 0.06, -0.35), (0.14, 0.12, d), mats["oak_trim"], bevel=0.006)

    # Classic 3-Bay Oak Mullioned Window
    add_box("Window_Sill", (0.0, win_y_bot, z_back + 0.065), (win_w + 0.18, 0.065, 0.19), mats["oak_trim"], bevel=0.006)
    add_box("Window_Header", (0.0, win_y_top + 0.03, z_back + 0.04), (win_w + 0.18, 0.08, 0.12), mats["oak_trim"], bevel=0.006)
    bay_w = win_w / 3.0
    for i in range(4):
        mx = -win_w / 2 + i * bay_w
        mw = 0.065 if (i == 0 or i == 3) else 0.044
        add_box(f"Window_Mullion_{i}", (mx, win_y_mid, z_back + 0.01), (mw, win_h, 0.09), mats["oak_trim"], bevel=0.004)
    add_box("Window_Transom", (0.0, win_y_top - 0.34, z_back + 0.01), (win_w, 0.034, 0.07), mats["oak_trim"], bevel=0.003)

    add_plane("Window_Glass", (0.0, win_y_mid, z_back - 0.02), win_w, win_h, "+Z", mats["glass"])
    # High-res elevated Stamford Bridge pitch vista plate sized cleanly behind window opening
    add_plane("Window_Stadium_Plate", (0.0, win_y_mid + 0.08, z_back - 0.45), 3.15, 1.98, "+Z", mats["stadium_plate"])


def build_polished_workstation(mats):
    desk_z = -1.45
    desk_y = 0.76

    # Desk tabletop + beveled apron + paneled pedestals + brass pulls (NO CHAIR!)
    add_box("Desk_Top", (0.0, desk_y, desk_z), (2.48, 0.055, 0.92), mats["oak_desk"], bevel=0.008)
    add_box("Desk_Apron", (0.0, desk_y - 0.055, desk_z - 0.30), (2.04, 0.07, 0.05), mats["oak_dark"])
    add_box("Desk_Pedestal_L", (-0.98, desk_y / 2 - 0.02, desk_z), (0.42, desk_y - 0.04, 0.78), mats["oak_dark"], bevel=0.006)
    add_box("Desk_Pedestal_R", (0.98, desk_y / 2 - 0.02, desk_z), (0.42, desk_y - 0.04, 0.78), mats["oak_dark"], bevel=0.006)
    for px in (-0.98, 0.98):
        for dy in (0.20, 0.42, 0.60):
            add_box(f"Desk_Drawer_{px:.2f}_{dy:.2f}", (px, dy, desk_z + 0.395), (0.36, 0.16, 0.018), mats["oak_panel"], bevel=0.004)
            add_box(f"Desk_Pull_{px:.2f}_{dy:.2f}", (px, dy, desk_z + 0.412), (0.09, 0.014, 0.016), mats["brass"], bevel=0.002)

    # Stitched leather desk mat, sculpted mechanical keyboard (with keycap rows), wireless mouse
    add_box("Desk_Mat", (0.0, desk_y + 0.030, desk_z + 0.16), (0.86, 0.006, 0.34), mats["leather"], bevel=0.002)
    add_box("Desk_Keyboard_Base", (0.0, desk_y + 0.040, desk_z + 0.16), (0.35, 0.014, 0.125), mats["metal_dark"], bevel=0.004)
    for r in range(4):
        rz = desk_z + 0.118 + r * 0.026
        add_box(f"Desk_KeyRow_{r}", (0.0, desk_y + 0.050, rz), (0.325, 0.009, 0.019), mats["oak_trim"], bevel=0.002)
    add_box("Desk_Mouse", (0.27, desk_y + 0.040, desk_z + 0.18), (0.064, 0.022, 0.108), mats["metal_dark"], bevel=0.009)

    # Ceramic coffee mug with sculpted handle on leather coaster (left-front, clear of tactical board)
    add_cylinder("Desk_Coaster", (-0.54, desk_y + 0.030, desk_z + 0.26), 0.050, 0.005, mats["leather"], vertices=36)
    add_cylinder("Desk_Mug_Body", (-0.54, desk_y + 0.078, desk_z + 0.26), 0.037, 0.090, mats["ceramic_mug"], vertices=36)
    add_box("Desk_Mug_Handle", (-0.503, desk_y + 0.078, desk_z + 0.26), (0.022, 0.050, 0.012), mats["ceramic_mug"], bevel=0.004)

    # Verified CC0 Poly Haven 3D Hero Props on window sill
    # 1. Organic leafy potted plant tucked cleanly left on window sill
    import_cc0_model("potted_plant_04", "CC0_WindowPlant", (-1.14, 0.855, -2.21), target_height=0.30, yaw_deg=24.0)
    # 2. Classic brass-and-wood mantel clock on the right window sill corner
    import_cc0_model("mantel_clock_01", "CC0_MantelClock", (1.02, 0.855, -2.21), target_height=0.22, yaw_deg=-14.0)

    # Triple Monitors (Screen_Left, Screen_Center, Screen_Right) — sleekly grouped over desk center
    mon_y = desk_y + 0.31
    monitors = [
        ("Screen_Left", (-0.54, mon_y, desk_z - 0.14), 0.46, 0.28, 18.0, mats["screen_left"]),
        ("Screen_Center", (0.0, mon_y + 0.02, desk_z - 0.23), 0.56, 0.32, 0.0, mats["screen_center"]),
        ("Screen_Right", (0.54, mon_y, desk_z - 0.14), 0.46, 0.28, -18.0, mats["screen_right"]),
    ]
    for screen_name, pos, w_m, h_m, yaw, screen_mat in monitors:
        bezel_name = screen_name.replace("Screen_", "Monitor_Bezel_")
        add_box(bezel_name, pos, (w_m + 0.024, h_m + 0.024, 0.020), mats["metal_dark"], rot_z_deg=yaw, bevel=0.004)
        stand_name = screen_name.replace("Screen_", "Monitor_Stand_")
        add_box(stand_name, (pos[0], desk_y + 0.14, pos[2] - 0.02), (0.036, 0.24, 0.030), mats["metal_dark"], rot_z_deg=yaw, bevel=0.003)
        rad = math.radians(yaw)
        add_plane(
            screen_name,
            (pos[0] + math.sin(rad) * 0.013, pos[1], pos[2] + math.cos(rad) * 0.013),
            w_m,
            h_m,
            "+Z",
            screen_mat,
            yaw_deg=yaw,
        )

    build_sculpted_bankers_lamp(mats, desk_y, desk_z)
    build_sculpted_turntable(mats, desk_y, desk_z)
    add_box("Hitbox_Workstation", (0.0, 1.04, desk_z - 0.04), (1.48, 0.72, 0.74), mats["hitbox"], hide_render=True)


def build_lighting():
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

    # Warm Banker's Lamp focal pool
    add_light("Light_BankersLamp_Spot", "SPOT", (-0.92, 1.09, -1.46), 110.0, (1.0, 0.70, 0.30), spot_deg=92.0, spot_blend=0.55, target_three=(-0.72, 0.76, -1.36))
    add_light("Light_BankersLamp_Fill", "POINT", (-0.90, 1.02, -1.42), 26.0, (1.0, 0.70, 0.30))
    # Warm Amber Overhead Study Key
    add_light("Light_Overhead_Warm", "AREA", (0.0, 2.80, -0.35), 90.0, (1.0, 0.78, 0.50), size=1.9, target_three=(0.0, 0.4, -0.8))
    # Cool Floodlight + Subtle Emerald Pitch Spill through Window
    add_light("Light_Stadium_Spill", "AREA", (0.0, 1.82, -2.14), 80.0, (0.58, 0.78, 1.0), size=2.2, target_three=(0.0, 0.82, -0.25))
    # Symmetrical Picture Lights on Left & Right Front Jersey Columns
    add_light("Light_Jerseys_L", "SPOT", (-1.98, 2.40, -1.80), 42.0, (1.0, 0.82, 0.56), spot_deg=65.0, spot_blend=0.55, target_three=(-1.98, 1.56, -2.23))
    add_light("Light_Jerseys_R", "SPOT", (1.98, 2.40, -1.80), 42.0, (1.0, 0.82, 0.56), spot_deg=65.0, spot_blend=0.55, target_three=(1.98, 1.56, -2.23))
    # Left-Wall Career Board & Right-Wall Bookshelf Accents
    add_light("Light_Career_Left", "SPOT", (-1.95, 2.42, -0.65), 36.0, (1.0, 0.84, 0.60), spot_deg=62.0, spot_blend=0.55, target_three=(-2.62, 1.55, -0.65))
    add_light("Light_Bookshelf_Accent", "SPOT", (1.72, 2.45, -0.85), 40.0, (1.0, 0.80, 0.54), spot_deg=68.0, spot_blend=0.55, target_three=(2.48, 1.35, -0.85))


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--stadium", default=STADIUM_IMG)
    parser.add_argument("--prefix", default="gate-b-v2")
    parser.add_argument("--samples", type=int, default=32)
    args = parser.parse_args(argv)

    out_dir = os.path.join(REPO_ROOT, "docs", "previews", "gate-b-desk-stadium")
    os.makedirs(out_dir, exist_ok=True)

    clear_scene()
    mats = build_materials(args.stadium)
    build_var1_pbr_shell(mats)
    build_polished_workstation(mats)
    build_front_jerseys_and_left_career(mats)
    build_bookshelf(mats)
    build_lighting()

    # 1. Full Var 1 Overview (1280x800)
    configure_cycles(samples=args.samples, width=1280, height=800)
    cam_ov = configure_camera("Cam_Overview", {"position": (0.0, 1.56, 2.08), "target": (0.0, 1.22, -1.40), "fov": 46.0})
    bpy.context.scene.camera = cam_ov
    out_ov = os.path.join(out_dir, f"{args.prefix}-overview.png")
    bpy.context.scene.render.filepath = out_ov
    print(f"[Gate B v2] Rendering overview -> {out_ov}")
    bpy.ops.render.render(write_still=True)

    # 2. Workstation & Window Close-Up (1280x800)
    cam_cu = configure_camera("Cam_Closeup", {"position": (0.0, 1.36, 0.68), "target": (0.0, 1.18, -1.55), "fov": 44.0})
    bpy.context.scene.camera = cam_cu
    out_cu = os.path.join(out_dir, f"{args.prefix}-closeup.png")
    bpy.context.scene.render.filepath = out_cu
    print(f"[Gate B v2] Rendering closeup -> {out_cu}")
    bpy.ops.render.render(write_still=True)

    print("Gate B v2 polish renders complete!")


if __name__ == "__main__":
    main()
