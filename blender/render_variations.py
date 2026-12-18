"""
Headless Contact-Sheet Variation Renderer for Phase 2 (Gates A, B, C).

Run headlessly:
    blender --background --python blender/render_variations.py -- --gate a

Gate A renders 4 genuinely distinct dark-oak Football Study variations
varying:
  - Camera angle & overview FOV (e.g., whether Jersey Wall peeks into left edge)
  - Dark-oak wall paneling rhythm, trim depth, window style, and ceiling height
  - Warmth/coolness balance between green banker's lamp, warm study key, and
    cool floodlit stadium spill through the window

Also renders mobile portrait framing checks (`390x844` aspect) for the top
candidates so mobile composition can be critiqued alongside desktop.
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


# ---------------------------------------------------------------------------
# Gate A Variation Specifications
# ---------------------------------------------------------------------------
GATE_A_VARIATIONS = [
    {
        "id": "var-1",
        "title": "Var 1: Classic Symmetry · Warm Amber Library",
        "subtitle": "FOV 46° centered · Full-height dark-oak panels (2.95m) · Warm amber key + intimate lamp",
        "room_height": 2.95,
        "panel_style": "full_raised",       # Full-height recessed dark-oak paneling + coffered beams
        "window_width": 2.46,
        "window_bays": 3,
        "window_sill_depth": 0.16,
        "brass_inlay": False,
        "camera_desktop": {
            "position": (0.0, 1.56, 2.08),
            "target": (0.0, 1.22, -1.40),
            "fov": 46.0,
        },
        "camera_mobile": None,
        "lighting": {
            "world_color": (0.008, 0.012, 0.022),
            "world_strength": 0.18,
            "overhead_energy": 95.0,
            "overhead_color": (1.0, 0.76, 0.48),
            "lamp_energy": 85.0,
            "lamp_color": (1.0, 0.70, 0.30),
            "stadium_spill_energy": 42.0,
            "stadium_spill_color": (0.48, 0.68, 1.0),
            "jersey_spot_energy": 32.0,
            "bookshelf_spot_energy": 38.0,
            "career_spot_energy": 28.0,
            "sky_top": (0.012, 0.020, 0.048),
            "sky_horizon": (0.045, 0.085, 0.16),
            "floodlight_strength": 11.0,
        },
    },
    {
        "id": "var-2",
        "title": "Var 2: Diagonal Peek · Matchday Contrast",
        "subtitle": "FOV 52° angled · Half-wainscot + charcoal plaster (3.15m) · Crisp cool floodlight vs warm lamp",
        "room_height": 3.15,
        "panel_style": "half_wainscot_pilasters",  # Half-height oak wainscot + charcoal plaster + pilasters
        "window_width": 2.54,
        "window_bays": 3,
        "window_sill_depth": 0.18,
        "brass_inlay": False,
        "camera_desktop": {
            "position": (0.48, 1.54, 2.12),
            "target": (-0.22, 1.24, -1.35),
            "fov": 52.0,
        },
        "camera_mobile": {
            "position": (0.10, 1.58, 2.08),
            "target": (-0.04, 1.18, -1.40),
            "fov": 62.0,
        },
        "lighting": {
            "world_color": (0.006, 0.011, 0.024),
            "world_strength": 0.15,
            "overhead_energy": 52.0,
            "overhead_color": (1.0, 0.80, 0.56),
            "lamp_energy": 105.0,
            "lamp_color": (1.0, 0.68, 0.26),
            "stadium_spill_energy": 115.0,
            "stadium_spill_color": (0.52, 0.76, 1.0),
            "jersey_spot_energy": 55.0,
            "bookshelf_spot_energy": 44.0,
            "career_spot_energy": 34.0,
            "sky_top": (0.010, 0.022, 0.058),
            "sky_horizon": (0.065, 0.135, 0.24),
            "floodlight_strength": 18.0,
        },
    },
    {
        "id": "var-3",
        "title": "Var 3: Intimate Vault · Moody Emerald Noir",
        "subtitle": "FOV 48° closer/lower · Low beamed ceiling (2.68m) + fluted oak · Dramatic low-key pools",
        "room_height": 2.68,
        "panel_style": "fluted_beamed",     # Vertical fluted oak slats + heavy exposed walnut ceiling beams
        "window_width": 2.38,
        "window_bays": 3,
        "window_sill_depth": 0.24,
        "brass_inlay": False,
        "camera_desktop": {
            "position": (-0.20, 1.42, 1.84),
            "target": (0.04, 1.16, -1.45),
            "fov": 48.0,
        },
        "camera_mobile": None,
        "lighting": {
            "world_color": (0.004, 0.007, 0.014),
            "world_strength": 0.08,
            "overhead_energy": 18.0,
            "overhead_color": (1.0, 0.74, 0.44),
            "lamp_energy": 120.0,
            "lamp_color": (1.0, 0.72, 0.30),
            "stadium_spill_energy": 85.0,
            "stadium_spill_color": (0.42, 0.70, 1.0),
            "jersey_spot_energy": 28.0,
            "bookshelf_spot_energy": 48.0,
            "career_spot_energy": 24.0,
            "sky_top": (0.006, 0.012, 0.032),
            "sky_horizon": (0.040, 0.095, 0.18),
            "floodlight_strength": 20.0,
        },
    },
    {
        "id": "var-4",
        "title": "Var 4: Grand Gallery · Balanced Architectural Glow",
        "subtitle": "FOV 54° wide 4-zone · Tall double-tier oak + brass trim (3.25m) · 4-pane steel window",
        "room_height": 3.25,
        "panel_style": "double_tier_brass",  # Tall double-tier oak panels + warm brass inlay + 4-pane steel window
        "window_width": 2.74,
        "window_bays": 4,
        "window_sill_depth": 0.18,
        "brass_inlay": True,
        "camera_desktop": {
            "position": (0.24, 1.62, 2.20),
            "target": (-0.08, 1.26, -1.35),
            "fov": 54.0,
        },
        "camera_mobile": {
            "position": (0.0, 1.66, 2.20),
            "target": (0.0, 1.18, -1.40),
            "fov": 63.0,
        },
        "lighting": {
            "world_color": (0.010, 0.016, 0.030),
            "world_strength": 0.22,
            "overhead_energy": 78.0,
            "overhead_color": (1.0, 0.84, 0.64),
            "lamp_energy": 90.0,
            "lamp_color": (1.0, 0.72, 0.34),
            "stadium_spill_energy": 78.0,
            "stadium_spill_color": (0.56, 0.76, 1.0),
            "jersey_spot_energy": 60.0,
            "bookshelf_spot_energy": 56.0,
            "career_spot_energy": 42.0,
            "sky_top": (0.014, 0.028, 0.068),
            "sky_horizon": (0.070, 0.130, 0.23),
            "floodlight_strength": 15.0,
        },
    },
]


# ---------------------------------------------------------------------------
# Cycles + Metal GPU Setup
# ---------------------------------------------------------------------------
def configure_cycles(samples=24, width=960, height=600):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.03
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 3
    scene.cycles.transmission_bounces = 4
    scene.cycles.transparent_max_bounces = 4
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass

    # Enable Apple Metal GPU when available
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "METAL"
        prefs.get_devices()
        gpu_enabled = False
        for dev in prefs.devices:
            if dev.type == "METAL":
                dev.use = True
                gpu_enabled = True
            else:
                dev.use = False
        scene.cycles.device = "GPU" if gpu_enabled else "CPU"
    except Exception:
        scene.cycles.device = "CPU"

    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    # Color management (AgX with punchy contrast)
    vt_items = [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items]
    if "AgX" in vt_items:
        scene.view_settings.view_transform = "AgX"
        look_items = [i.identifier for i in scene.view_settings.bl_rna.properties["look"].enum_items]
        for preferred in ("AgX - Medium High Contrast", "AgX - Punchy", "None"):
            if preferred in look_items:
                scene.view_settings.look = preferred
                break
    else:
        scene.view_settings.view_transform = "Filmic"
    scene.view_settings.exposure = 0.15


# ---------------------------------------------------------------------------
# Procedural Materials (Dark-Oak Study Palette)
# ---------------------------------------------------------------------------
def make_wood_material(name, dark_col, light_col, roughness=0.46, scale=(1.4, 7.5, 1.4), bump=0.06):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.45

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = scale

    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "X"
    wave.inputs["Scale"].default_value = 3.2
    wave.inputs["Distortion"].default_value = 5.5
    wave.inputs["Detail"].default_value = 6.0
    wave.inputs["Detail Scale"].default_value = 1.8

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 18.0
    noise.inputs["Detail"].default_value = 6.0

    mix_fac = nt.nodes.new("ShaderNodeMix")
    mix_fac.data_type = "FLOAT"
    mix_fac.inputs["Factor"].default_value = 0.32

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.20
    ramp.color_ramp.elements[0].color = (*dark_col, 1.0)
    ramp.color_ramp.elements[1].position = 0.82
    ramp.color_ramp.elements[1].color = (*light_col, 1.0)

    rough_map = nt.nodes.new("ShaderNodeMapRange")
    rough_map.inputs["From Min"].default_value = 0.0
    rough_map.inputs["From Max"].default_value = 1.0
    rough_map.inputs["To Min"].default_value = max(0.18, roughness - 0.10)
    rough_map.inputs["To Max"].default_value = min(0.85, roughness + 0.12)

    bump_node = nt.nodes.new("ShaderNodeBump")
    bump_node.inputs["Strength"].default_value = bump
    bump_node.inputs["Distance"].default_value = 0.004

    nt.links.new(tex_coord.outputs["Object"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], wave.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
    nt.links.new(wave.outputs["Fac"], mix_fac.inputs["A"])
    nt.links.new(noise.outputs["Fac"], mix_fac.inputs["B"])
    nt.links.new(mix_fac.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(mix_fac.outputs["Result"], rough_map.inputs["Value"])
    nt.links.new(mix_fac.outputs["Result"], bump_node.inputs["Height"])

    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(rough_map.outputs["Result"], bsdf.inputs["Roughness"])
    nt.links.new(bump_node.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_floor_material(name):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.offset = 0.5
    brick.inputs["Scale"].default_value = 2.6
    brick.inputs["Mortar Size"].default_value = 0.008
    brick.inputs["Mortar Smooth"].default_value = 0.2
    brick.inputs["Brick Width"].default_value = 0.95
    brick.inputs["Row Height"].default_value = 0.14
    brick.inputs["Color1"].default_value = (0.042, 0.024, 0.014, 1.0)
    brick.inputs["Color2"].default_value = (0.068, 0.040, 0.022, 1.0)
    brick.inputs["Mortar"].default_value = (0.015, 0.010, 0.007, 1.0)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 24.0
    noise.inputs["Detail"].default_value = 6.0

    rough_map = nt.nodes.new("ShaderNodeMapRange")
    rough_map.inputs["To Min"].default_value = 0.28
    rough_map.inputs["To Max"].default_value = 0.48

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.08
    bump.inputs["Distance"].default_value = 0.004

    nt.links.new(tex_coord.outputs["Object"], brick.inputs["Vector"])
    nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(brick.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(noise.outputs["Fac"], rough_map.inputs["Value"])
    nt.links.new(rough_map.outputs["Result"], bsdf.inputs["Roughness"])
    nt.links.new(brick.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_plaster_material(name, color, roughness=0.84, bump_strength=0.05):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness

    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 35.0
    noise.inputs["Detail"].default_value = 8.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.003

    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_simple_material(
    name,
    color,
    roughness=0.55,
    metallic=0.0,
    emission=None,
    emission_strength=0.0,
    alpha=1.0,
    coat=0.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if coat > 0.0 and "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
    return mat


def make_stadium_sky_material(name, sky_top, sky_horizon):
    """Procedural night-matchday sky gradient with subtle floodlight haze."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = 1.35

    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.10
    ramp.color_ramp.elements[0].color = (*sky_horizon, 1.0)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (*sky_top, 1.0)

    nt.links.new(tc.outputs["UV"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Y"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], emit.inputs["Color"])
    nt.links.new(emit.outputs["Emission"], out.inputs["Surface"])
    return mat


def make_monitor_material(name, bg_col, accent_col, strength=1.1):
    """Procedural dark-slate emissive screen with subtle UI grid lines."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*bg_col, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.14
    bsdf.inputs["Emission Strength"].default_value = strength

    tc = nt.nodes.new("ShaderNodeTexCoord")
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "Y"
    wave.inputs["Scale"].default_value = 16.0
    wave.inputs["Distortion"].default_value = 0.0

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (*bg_col, 1.0)
    ramp.color_ramp.elements[1].position = 0.92
    ramp.color_ramp.elements[1].color = (*accent_col, 1.0)

    nt.links.new(tc.outputs["UV"], wave.inputs["Vector"])
    nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Emission Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_materials(var_spec):
    lt = var_spec["lighting"]
    return {
        "oak_dark": make_wood_material("Mat_Oak_Dark", (0.032, 0.018, 0.010), (0.068, 0.038, 0.020), roughness=0.44),
        "oak_panel": make_wood_material("Mat_Oak_Panel", (0.045, 0.026, 0.014), (0.095, 0.056, 0.030), roughness=0.48),
        "oak_trim": make_wood_material("Mat_Oak_Trim", (0.026, 0.014, 0.008), (0.052, 0.029, 0.015), roughness=0.40),
        "oak_desk": make_wood_material("Mat_Oak_Desk", (0.055, 0.032, 0.017), (0.115, 0.068, 0.036), roughness=0.34, bump=0.04),
        "floor_wood": make_floor_material("Mat_Floor_Wood"),
        "plaster_charcoal": make_plaster_material("Mat_Plaster_Charcoal", (0.034, 0.032, 0.030), roughness=0.86),
        "ceiling": make_plaster_material("Mat_Ceiling", (0.026, 0.024, 0.022), roughness=0.90),
        "rug": make_plaster_material("Mat_Rug", (0.085, 0.045, 0.035), roughness=0.94, bump_strength=0.14),
        "rug_border": make_plaster_material("Mat_Rug_Border", (0.038, 0.026, 0.020), roughness=0.92, bump_strength=0.10),
        "metal_dark": make_simple_material("Mat_Metal_Dark", (0.028, 0.028, 0.032), roughness=0.30, metallic=0.82),
        "steel_mullion": make_simple_material("Mat_Steel_Mullion", (0.020, 0.022, 0.026), roughness=0.34, metallic=0.85),
        "brass": make_simple_material("Mat_Brass", (0.68, 0.50, 0.22), roughness=0.24, metallic=0.90),
        "leather": make_plaster_material("Mat_Leather", (0.052, 0.026, 0.016), roughness=0.40, bump_strength=0.05),
        "lamp_emerald": make_simple_material(
            "Mat_Lamp_Emerald",
            (0.03, 0.24, 0.13),
            roughness=0.14,
            emission=(0.08, 0.52, 0.28),
            emission_strength=2.6,
            coat=0.7,
        ),
        "lamp_glow": make_simple_material(
            "Mat_Lamp_Glow",
            (1.0, 0.72, 0.34),
            roughness=0.9,
            emission=(1.0, 0.72, 0.32),
            emission_strength=0.35,
            alpha=0.12,
        ),
        "screen_left": make_monitor_material("Mat_Screen_Left", (0.018, 0.034, 0.048), (0.08, 0.24, 0.30), strength=1.15),
        "screen_center": make_monitor_material("Mat_Screen_Center", (0.024, 0.022, 0.026), (0.28, 0.16, 0.10), strength=1.05),
        "screen_right": make_monitor_material("Mat_Screen_Right", (0.016, 0.042, 0.028), (0.07, 0.28, 0.16), strength=1.15),
        "stadium_sky": make_stadium_sky_material("Mat_Stadium_Plate", lt["sky_top"], lt["sky_horizon"]),
        "stadium_stand": make_simple_material("Mat_Stadium_Stand", (0.018, 0.024, 0.036), roughness=0.72),
        "stadium_tier_lit": make_simple_material(
            "Mat_Stadium_Tier_Lit",
            (0.08, 0.12, 0.18),
            roughness=0.5,
            emission=(0.20, 0.30, 0.45),
            emission_strength=0.85,
        ),
        "stadium_pitch": make_simple_material(
            "Mat_Stadium_Pitch",
            (0.03, 0.22, 0.09),
            roughness=0.5,
            emission=(0.08, 0.42, 0.16),
            emission_strength=1.45,
        ),
        "floodlight": make_simple_material(
            "Mat_Floodlight",
            (0.92, 0.96, 1.0),
            roughness=0.1,
            emission=(0.86, 0.94, 1.0),
            emission_strength=lt["floodlight_strength"],
        ),
        "glass": make_simple_material("Mat_Window_Glass", (0.72, 0.82, 0.92), roughness=0.06, alpha=0.07),
        "audio_led": make_simple_material(
            "Mat_Audio_LED",
            (0.95, 0.48, 0.22),
            roughness=0.2,
            emission=(1.0, 0.50, 0.22),
            emission_strength=3.5,
        ),
        "board_bg": make_plaster_material("Mat_Board_BG", (0.07, 0.062, 0.055), roughness=0.85),
        "board_card": make_plaster_material("Mat_Board_Card", (0.68, 0.64, 0.56), roughness=0.72, bump_strength=0.02),
        "hitbox": make_simple_material("Mat_Hitbox", (1.0, 0.5, 0.2), roughness=0.5, alpha=0.0),
        "jersey_chelsea": make_simple_material("Mat_Jersey_Chelsea", (0.02, 0.14, 0.46), roughness=0.62),
        "jersey_japan": make_simple_material("Mat_Jersey_Japan", (0.76, 0.78, 0.82), roughness=0.62),
        "jersey_hk": make_simple_material("Mat_Jersey_HK", (0.56, 0.04, 0.08), roughness=0.62),
        "jersey_sturm": make_simple_material("Mat_Jersey_Sturm", (0.08, 0.08, 0.09), roughness=0.62),
        "jersey_empty": make_simple_material("Mat_Jersey_Empty", (0.10, 0.09, 0.08), roughness=0.70),
    }


# ---------------------------------------------------------------------------
# Geometry Helpers
# ---------------------------------------------------------------------------
def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def add_box(name, pos_three, size_three, mat, rot_z_deg=0.0, parent=None, hide_render=False, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=config.three_to_blender(pos_three))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = config.size_three_to_blender(size_three)
    if rot_z_deg != 0.0:
        obj.rotation_euler = (0.0, 0.0, math.radians(rot_z_deg))
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0.0:
        mod = obj.modifiers.new(name="Bevel", type="BEVEL")
        mod.width = bevel
        mod.segments = 2
    if mat is not None:
        obj.data.materials.append(mat)
    if parent is not None:
        obj.parent = parent
    if hide_render:
        obj.hide_render = True
    return obj


def add_cylinder(name, pos_three, radius, height, mat, vertices=28, parent=None, rot_euler=(0.0, 0.0, 0.0)):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices,
        radius=radius,
        depth=height,
        location=config.three_to_blender(pos_three),
    )
    obj = bpy.context.active_object
    obj.name = name
    if rot_euler != (0.0, 0.0, 0.0):
        obj.rotation_euler = rot_euler
    if mat is not None:
        obj.data.materials.append(mat)
    if parent is not None:
        obj.parent = parent
    return obj


def add_plane(name, pos_three, width, height, normal_axis, mat, yaw_deg=0.0, parent=None):
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=config.three_to_blender(pos_three))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (width, height, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if normal_axis == "+Z":
        obj.rotation_euler = (math.radians(90.0), 0.0, math.radians(yaw_deg))
    elif normal_axis == "+X":
        obj.rotation_euler = (math.radians(90.0), 0.0, math.radians(90.0 + yaw_deg))
    elif normal_axis == "-X":
        obj.rotation_euler = (math.radians(90.0), 0.0, math.radians(-90.0 + yaw_deg))
    elif normal_axis == "+Y":
        obj.rotation_euler = (0.0, 0.0, math.radians(yaw_deg))
    if mat is not None:
        obj.data.materials.append(mat)
    if parent is not None:
        obj.parent = parent
    return obj


# ---------------------------------------------------------------------------
# Architectural Dark-Oak Room Builder
# ---------------------------------------------------------------------------
def build_recessed_panel_strip(prefix, wall_axis, fixed_coord, start_span, end_span, y_bot, y_top, count, mats, inward_sign):
    """
    Build raised stiles/rails around recessed oak panels on a wall.
    wall_axis: 'Z' (back wall, spans X) or 'X' (left/right wall, spans Z)
    inward_sign: +1 or -1 pointing into the room
    """
    span = end_span - start_span
    panel_w = span / count
    rail_h = 0.065
    stile_w = 0.065
    depth = 0.032

    # Bottom and top rails
    mid_span = (start_span + end_span) / 2.0
    for r_idx, ry in enumerate((y_bot + rail_h / 2.0, y_top - rail_h / 2.0)):
        if wall_axis == "Z":
            add_box(f"{prefix}_Rail_{r_idx}", (mid_span, ry, fixed_coord + inward_sign * depth / 2), (span, rail_h, depth), mats["oak_trim"], bevel=0.004)
        else:
            add_box(f"{prefix}_Rail_{r_idx}", (fixed_coord + inward_sign * depth / 2, ry, mid_span), (depth, rail_h, span), mats["oak_trim"], bevel=0.004)

    # Vertical stiles
    mid_y = (y_bot + y_top) / 2.0
    inner_h = (y_top - y_bot) - 2 * rail_h
    for i in range(count + 1):
        s_pos = start_span + i * panel_w
        if wall_axis == "Z":
            add_box(f"{prefix}_Stile_{i}", (s_pos, mid_y, fixed_coord + inward_sign * depth / 2), (stile_w, inner_h, depth), mats["oak_trim"], bevel=0.004)
        else:
            add_box(f"{prefix}_Stile_{i}", (fixed_coord + inward_sign * depth / 2, mid_y, s_pos), (depth, inner_h, stile_w), mats["oak_trim"], bevel=0.004)


def build_room_shell(mats, var_spec):
    w = config.ROOM_WIDTH
    d = config.ROOM_DEPTH
    h = var_spec["room_height"]
    style = var_spec["panel_style"]
    win_w = var_spec["window_width"]
    win_bays = var_spec["window_bays"]
    sill_d = var_spec["window_sill_depth"]
    z_back = -d / 2.0

    # Floor & Layered Study Rug
    add_box("Room_Floor", (0.0, -0.05, 0.0), (w + 0.3, 0.1, d + 0.3), mats["floor_wood"])
    add_box("Study_Rug_Border", (0.0, 0.006, -0.45), (3.40, 0.012, 2.65), mats["rug_border"], bevel=0.003)
    add_box("Study_Rug", (0.0, 0.011, -0.45), (3.08, 0.012, 2.34), mats["rug"], bevel=0.003)

    # Ceiling
    add_box("Room_Ceiling", (0.0, h + 0.05, 0.0), (w + 0.3, 0.1, d + 0.3), mats["ceiling"])

    # Side & Front base walls
    wall_mat_upper = mats["plaster_charcoal"] if style == "half_wainscot_pilasters" else mats["oak_panel"]
    add_box("Wall_Left", (-w / 2 - 0.05, h / 2, 0.0), (0.1, h, d + 0.2), wall_mat_upper)
    add_box("Wall_Right", (w / 2 + 0.05, h / 2, 0.0), (0.1, h, d + 0.2), wall_mat_upper)
    add_box("Wall_Front", (0.0, h / 2, d / 2 + 0.05), (w + 0.2, h, 0.1), mats["plaster_charcoal"])

    # Back wall around panoramic window opening: Y in [0.82, min(h - 0.28, 2.58)]
    win_y_bot = 0.82
    win_y_top = min(h - 0.26, 2.58)
    win_h = win_y_top - win_y_bot
    win_y_mid = (win_y_bot + win_y_top) / 2.0
    side_w = (w - win_w) / 2.0

    back_wall_mat = mats["plaster_charcoal"] if style == "half_wainscot_pilasters" else mats["oak_panel"]
    add_box("Wall_Back_Left", (-w / 2 + side_w / 2, h / 2, z_back - 0.05), (side_w, h, 0.1), back_wall_mat)
    add_box("Wall_Back_Right", (w / 2 - side_w / 2, h / 2, z_back - 0.05), (side_w, h, 0.1), back_wall_mat)
    add_box("Wall_Back_Bottom", (0.0, win_y_bot / 2, z_back - 0.05), (win_w, win_y_bot, 0.1), mats["oak_panel"])
    top_h = h - win_y_top
    add_box("Wall_Back_Top", (0.0, win_y_top + top_h / 2, z_back - 0.05), (win_w, top_h, 0.1), back_wall_mat)

    # Baseboards & Crown Molding on Back, Left, Right walls
    add_box("Baseboard_Back", (0.0, 0.065, z_back + 0.015), (w, 0.13, 0.03), mats["oak_trim"], bevel=0.004)
    add_box("Baseboard_Left", (-w / 2 + 0.015, 0.065, 0.0), (0.03, 0.13, d), mats["oak_trim"], bevel=0.004)
    add_box("Baseboard_Right", (w / 2 - 0.015, 0.065, 0.0), (0.03, 0.13, d), mats["oak_trim"], bevel=0.004)

    add_box("Crown_Back", (0.0, h - 0.055, z_back + 0.035), (w, 0.11, 0.07), mats["oak_trim"], bevel=0.008)
    add_box("Crown_Left", (-w / 2 + 0.035, h - 0.055, 0.0), (0.07, 0.11, d), mats["oak_trim"], bevel=0.008)
    add_box("Crown_Right", (w / 2 - 0.035, h - 0.055, 0.0), (0.07, 0.11, d), mats["oak_trim"], bevel=0.008)

    # Style-Specific Architectural Paneling & Ceiling Beams
    if style == "full_raised":
        # Lower dado + full-height raised oak panels + coffered ceiling beams
        add_box("ChairRail_Left", (-w / 2 + 0.025, 0.92, 0.0), (0.05, 0.055, d), mats["oak_trim"], bevel=0.005)
        add_box("ChairRail_Right", (w / 2 - 0.025, 0.92, 0.0), (0.05, 0.055, d), mats["oak_trim"], bevel=0.005)
        build_recessed_panel_strip("Panel_Left_Lo", "X", -w / 2, -2.2, 2.0, 0.14, 0.88, 6, mats, +1)
        build_recessed_panel_strip("Panel_Left_Hi", "X", -w / 2, -2.2, 2.0, 0.96, h - 0.14, 6, mats, +1)
        build_recessed_panel_strip("Panel_Back_R", "Z", z_back, win_w / 2 + 0.08, w / 2 - 0.06, 0.16, h - 0.14, 2, mats, +1)
        build_recessed_panel_strip("Panel_Back_L_Lo", "Z", z_back, -w / 2 + 0.06, -win_w / 2 - 0.08, 0.16, 0.88, 2, mats, +1)
        for bz in (-1.55, -0.35, 0.85):
            add_box(f"Ceiling_Beam_{bz:.2f}", (0.0, h - 0.07, bz), (w, 0.14, 0.16), mats["oak_trim"], bevel=0.006)
        for bx in (-1.35, 1.35):
            add_box(f"Ceiling_CrossBeam_{bx:.2f}", (bx, h - 0.06, -0.35), (0.14, 0.12, d), mats["oak_trim"], bevel=0.006)

    elif style == "half_wainscot_pilasters":
        # Crisp half-height dark-oak wainscoting + charcoal plaster above + tall oak pilasters framing window
        add_box("Wainscot_Back_L", (-w / 2 + side_w / 2, 0.56, z_back + 0.014), (side_w, 1.12, 0.028), mats["oak_panel"])
        add_box("Wainscot_Back_R", (w / 2 - side_w / 2, 0.56, z_back + 0.014), (side_w, 1.12, 0.028), mats["oak_panel"])
        add_box("Wainscot_Left", (-w / 2 + 0.014, 0.56, 0.0), (0.028, 1.12, d), mats["oak_panel"])
        add_box("Wainscot_Right", (w / 2 - 0.014, 0.56, 0.0), (0.028, 1.12, d), mats["oak_panel"])
        add_box("Dado_Cap_Left", (-w / 2 + 0.032, 1.13, 0.0), (0.064, 0.048, d), mats["oak_trim"], bevel=0.005)
        add_box("Dado_Cap_Right", (w / 2 - 0.032, 1.13, 0.0), (0.064, 0.048, d), mats["oak_trim"], bevel=0.005)
        add_box("Dado_Cap_Back", (0.0, 1.13, z_back + 0.03), (w, 0.048, 0.06), mats["oak_trim"], bevel=0.005)
        build_recessed_panel_strip("WainPanel_Left", "X", -w / 2 + 0.02, -2.2, 2.0, 0.14, 1.08, 7, mats, +1)
        # Architectural vertical pilasters framing window
        for px in (-win_w / 2 - 0.09, win_w / 2 + 0.09):
            add_box(f"Pilaster_{px:.2f}", (px, h / 2, z_back + 0.045), (0.14, h, 0.09), mats["oak_trim"], bevel=0.006)

    elif style == "fluted_beamed":
        # Vertical fluted/slatted dark-oak acoustic slats flanking window + heavy exposed ceiling beams
        for side_start, side_end in ((-w / 2 + 0.08, -win_w / 2 - 0.10), (win_w / 2 + 0.10, w / 2 - 0.08)):
            n_slats = 14
            step = (side_end - side_start) / n_slats
            for s in range(n_slats):
                sx = side_start + (s + 0.5) * step
                add_box(f"Flute_Back_{sx:.2f}", (sx, h / 2, z_back + 0.024), (step * 0.58, h - 0.24, 0.042), mats["oak_trim"], bevel=0.003)
        # Heavy low-ceiling walnut beams
        for bz in (-1.80, -1.00, -0.20, 0.60, 1.40):
            add_box(f"Heavy_Beam_{bz:.2f}", (0.0, h - 0.09, bz), (w, 0.18, 0.18), mats["oak_trim"], bevel=0.008)
        build_recessed_panel_strip("Flute_Left_Lo", "X", -w / 2, -2.2, 2.0, 0.14, 0.86, 6, mats, +1)

    elif style == "double_tier_brass":
        # Tall double-tier oak paneling + warm brass accent strip along dado & window architrave
        build_recessed_panel_strip("Tier_Left_Lo", "X", -w / 2, -2.2, 2.0, 0.14, 0.94, 6, mats, +1)
        build_recessed_panel_strip("Tier_Left_Hi", "X", -w / 2, -2.2, 2.0, 1.04, h - 0.18, 6, mats, +1)
        build_recessed_panel_strip("Tier_Back_R", "Z", z_back, win_w / 2 + 0.08, w / 2 - 0.06, 0.16, h - 0.18, 2, mats, +1)
        add_box("Brass_Inlay_Left", (-w / 2 + 0.036, 0.99, 0.0), (0.012, 0.016, d), mats["brass"])
        add_box("Brass_Inlay_Back_L", (-w / 2 + side_w / 2, 0.99, z_back + 0.036), (side_w, 0.016, 0.012), mats["brass"])
        add_box("Brass_Inlay_Back_R", (w / 2 - side_w / 2, 0.99, z_back + 0.036), (side_w, 0.016, 0.012), mats["brass"])
        for bz in (-1.40, -0.10, 1.20):
            add_box(f"Grand_Beam_{bz:.2f}", (0.0, h - 0.075, bz), (w, 0.15, 0.15), mats["oak_trim"], bevel=0.006)

    # Window Frame, Deep Sill & Mullions
    mullion_mat = mats["steel_mullion"] if var_spec["brass_inlay"] else mats["oak_trim"]
    add_box("Window_Sill", (0.0, win_y_bot, z_back + sill_d * 0.35), (win_w + 0.18, 0.065, sill_d), mats["oak_trim"], bevel=0.006)
    add_box("Window_Header", (0.0, win_y_top + 0.03, z_back + 0.04), (win_w + 0.18, 0.08, 0.12), mats["oak_trim"], bevel=0.006)
    if var_spec["brass_inlay"]:
        add_box("Window_Brass_Trim", (0.0, win_y_top + 0.075, z_back + 0.08), (win_w + 0.14, 0.014, 0.014), mats["brass"])

    bay_w = win_w / win_bays
    for i in range(win_bays + 1):
        mx = -win_w / 2 + i * bay_w
        mw = 0.065 if (i == 0 or i == win_bays) else (0.032 if var_spec["brass_inlay"] else 0.050)
        add_box(f"Window_Mullion_{i}", (mx, win_y_mid, z_back + 0.01), (mw, win_h, 0.09), mullion_mat, bevel=0.004)
    # Transom bar near top of window
    add_box("Window_Transom", (0.0, win_y_top - 0.34, z_back + 0.01), (win_w, 0.036, 0.07), mullion_mat, bevel=0.003)

    # Deterministic Window_Glass & Window_Stadium_Plate
    add_plane("Window_Glass", (0.0, win_y_mid, z_back - 0.02), win_w, win_h, "+Z", mats["glass"])
    add_plane("Window_Stadium_Plate", (0.0, win_y_mid + 0.05, z_back - 0.85), win_w + 1.4, win_h + 1.0, "+Z", mats["stadium_sky"])

    # Night-Matchday Stadium Architectural Silhouette behind window
    st_z = z_back - 0.78
    # Glowing emerald pitch below
    add_box("Stadium_Pitch_Glow", (0.0, 0.98, st_z + 0.04), (win_w + 0.8, 0.30, 0.04), mats["stadium_pitch"])
    # Lower & upper stadium bowl stands
    add_box("Stadium_Stand_Lower", (0.0, 1.32, st_z + 0.06), (win_w + 0.7, 0.34, 0.05), mats["stadium_stand"])
    add_box("Stadium_Tier_Strip", (0.0, 1.44, st_z + 0.085), (win_w + 0.4, 0.045, 0.02), mats["stadium_tier_lit"])
    add_box("Stadium_Stand_Upper_L", (-0.98, 1.72, st_z + 0.07), (1.15, 0.44, 0.05), mats["stadium_stand"])
    add_box("Stadium_Stand_Upper_R", (0.98, 1.72, st_z + 0.07), (1.15, 0.44, 0.05), mats["stadium_stand"])
    # Roof cantilever + floodlight towers
    add_box("Stadium_Roof_L", (-0.96, 1.98, st_z + 0.09), (1.20, 0.06, 0.06), mats["metal_dark"])
    add_box("Stadium_Roof_R", (0.96, 1.98, st_z + 0.09), (1.20, 0.06, 0.06), mats["metal_dark"])
    for fx in (-0.95, 0.95):
        add_box(f"Stadium_Pylon_{fx:.2f}", (fx, 2.02, st_z + 0.09), (0.05, 0.55, 0.05), mats["metal_dark"])
        add_box(f"Stadium_Floodlight_{fx:.2f}", (fx, 2.24, st_z + 0.11), (0.34, 0.12, 0.03), mats["floodlight"])


def build_workstation(mats):
    desk_z = -1.45
    desk_y = 0.76

    # Desk tabletop + beveled apron + paneled pedestals
    add_box("Desk_Top", (0.0, desk_y, desk_z), (2.34, 0.055, 0.88), mats["oak_desk"], bevel=0.008)
    add_box("Desk_Apron", (0.0, desk_y - 0.055, desk_z - 0.28), (1.92, 0.07, 0.05), mats["oak_dark"])
    add_box("Desk_Pedestal_L", (-0.92, desk_y / 2 - 0.02, desk_z), (0.42, desk_y - 0.04, 0.76), mats["oak_dark"], bevel=0.006)
    add_box("Desk_Pedestal_R", (0.92, desk_y / 2 - 0.02, desk_z), (0.42, desk_y - 0.04, 0.76), mats["oak_dark"], bevel=0.006)
    # Drawer fronts + brass pulls on pedestals
    for px in (-0.92, 0.92):
        for dy in (0.20, 0.42, 0.60):
            add_box(f"Desk_Drawer_{px:.2f}_{dy:.2f}", (px, dy, desk_z + 0.385), (0.36, 0.16, 0.018), mats["oak_panel"], bevel=0.004)
            add_box(f"Desk_Pull_{px:.2f}_{dy:.2f}", (px, dy, desk_z + 0.402), (0.09, 0.014, 0.016), mats["brass"], bevel=0.002)

    add_box("Desk_Mat", (0.0, desk_y + 0.030, desk_z + 0.16), (0.88, 0.006, 0.36), mats["leather"], bevel=0.002)
    add_box("Desk_Keyboard", (0.0, desk_y + 0.042, desk_z + 0.16), (0.36, 0.016, 0.13), mats["metal_dark"], bevel=0.003)
    add_box("Desk_Mouse", (0.26, desk_y + 0.040, desk_z + 0.18), (0.065, 0.022, 0.11), mats["metal_dark"], bevel=0.006)

    # Executive Leather Study Chair — tucked slightly right & angled so all 3 monitors remain unobstructed
    chair_x, chair_z = 0.42, -0.74
    chair_yaw = -26.0
    add_box("Chair_Seat", (chair_x, 0.46, chair_z), (0.52, 0.085, 0.48), mats["leather"], rot_z_deg=chair_yaw, bevel=0.02)
    add_box("Chair_Back", (chair_x + 0.10, 0.76, chair_z + 0.19), (0.48, 0.50, 0.075), mats["leather"], rot_z_deg=chair_yaw, bevel=0.02)
    add_cylinder("Chair_Post", (chair_x, 0.24, chair_z), 0.032, 0.40, mats["metal_dark"])
    add_cylinder("Chair_Base", (chair_x, 0.045, chair_z), 0.28, 0.045, mats["metal_dark"])

    # Triple Monitors (Screen_Left, Screen_Center, Screen_Right)
    mon_y = desk_y + 0.35
    monitors = [
        ("Screen_Left", (-0.56, mon_y, desk_z - 0.13), 0.48, 0.29, 18.0, mats["screen_left"]),
        ("Screen_Center", (0.0, mon_y + 0.02, desk_z - 0.22), 0.58, 0.34, 0.0, mats["screen_center"]),
        ("Screen_Right", (0.56, mon_y, desk_z - 0.13), 0.48, 0.29, -18.0, mats["screen_right"]),
    ]
    for screen_name, pos, w_m, h_m, yaw, screen_mat in monitors:
        bezel_name = screen_name.replace("Screen_", "Monitor_Bezel_")
        add_box(bezel_name, pos, (w_m + 0.03, h_m + 0.03, 0.026), mats["metal_dark"], rot_z_deg=yaw, bevel=0.004)
        stand_name = screen_name.replace("Screen_", "Monitor_Stand_")
        add_box(stand_name, (pos[0], desk_y + 0.16, pos[2] - 0.02), (0.042, 0.30, 0.036), mats["metal_dark"], rot_z_deg=yaw, bevel=0.003)
        rad = math.radians(yaw)
        off_x = math.sin(rad) * 0.016
        off_z = math.cos(rad) * 0.016
        add_plane(
            screen_name,
            (pos[0] + off_x, pos[1], pos[2] + off_z),
            w_m,
            h_m,
            "+Z",
            screen_mat,
            yaw_deg=yaw,
        )

    # Green Banker's Lamp (Lamp_Hitbox, Lamp_Shade, Lamp_Glow_Pool)
    lx, lz = -0.94, desk_z - 0.04
    add_cylinder("Lamp_Base", (lx, desk_y + 0.040, lz), 0.085, 0.028, mats["brass"])
    add_cylinder("Lamp_Stem", (lx, desk_y + 0.20, lz), 0.013, 0.30, mats["brass"])
    add_box("Lamp_Shade", (lx, desk_y + 0.355, lz + 0.02), (0.24, 0.085, 0.13), mats["lamp_emerald"], rot_z_deg=14, bevel=0.018)
    add_plane("Lamp_Glow_Pool", (lx + 0.05, desk_y + 0.031, lz + 0.08), 0.56, 0.48, "+Y", mats["lamp_glow"])
    add_box("Lamp_Hitbox", (lx, desk_y + 0.22, lz), (0.30, 0.42, 0.26), mats["hitbox"], hide_render=True)

    # Vintage Desk Speaker / Turntable (Audio_Speaker_Hitbox, Audio_Speaker_LED, Audio_Turntable_Platter)
    ax, az = 0.94, desk_z + 0.02
    add_box("Audio_Turntable_Body", (ax, desk_y + 0.072, az), (0.35, 0.085, 0.29), mats["oak_trim"], rot_z_deg=-10, bevel=0.006)
    add_cylinder("Audio_Turntable_Platter", (ax - 0.02, desk_y + 0.125, az), 0.115, 0.016, mats["metal_dark"])
    add_box("Audio_Speaker_LED", (ax + 0.11, desk_y + 0.078, az + 0.148), (0.022, 0.012, 0.012), mats["audio_led"], rot_z_deg=-10)
    add_box("Audio_Speaker_Hitbox", (ax, desk_y + 0.12, az), (0.40, 0.24, 0.34), mats["hitbox"], hide_render=True)

    add_box("Hitbox_Workstation", (0.0, 1.04, desk_z), (2.36, 1.12, 0.96), mats["hitbox"], hide_render=True)


def build_career_board(mats):
    cx, cy, cz = -1.98, 1.62, -2.23
    add_box("Career_Board_Frame", (cx, cy, cz), (0.96, 1.18, 0.055), mats["oak_trim"], bevel=0.006)
    add_box("Career_Board_Backing", (cx, cy, cz + 0.025), (0.86, 1.08, 0.02), mats["board_bg"])
    # Brass picture light above Career Board
    add_box("Career_PictureLight", (cx, cy + 0.65, cz + 0.12), (0.36, 0.03, 0.045), mats["brass"], bevel=0.004)
    cards = [
        (cx - 0.19, cy + 0.28, 0.34, 0.24),
        (cx + 0.19, cy + 0.25, 0.34, 0.28),
        (cx - 0.16, cy - 0.06, 0.38, 0.26),
        (cx + 0.20, cy - 0.14, 0.32, 0.24),
        (cx - 0.02, cy - 0.38, 0.62, 0.16),
    ]
    for idx, (px, py, pw, ph) in enumerate(cards, start=1):
        add_box(f"Career_Card_{idx:02d}", (px, py, cz + 0.039), (pw, ph, 0.008), mats["board_card"], bevel=0.001)

    add_box("Hitbox_Career", (cx, cy, cz + 0.08), (1.08, 1.28, 0.22), mats["hitbox"], hide_render=True)


def build_bookshelf(mats):
    bx, bz = 2.48, -0.85
    shelf_w = 1.56
    shelf_h = 2.34
    shelf_d = 0.38

    add_box("Bookshelf_Back", (bx + shelf_d / 2 - 0.02, shelf_h / 2, bz), (0.04, shelf_h, shelf_w), mats["oak_dark"])
    add_box("Bookshelf_Side_N", (bx, shelf_h / 2, bz - shelf_w / 2), (shelf_d, shelf_h, 0.055), mats["oak_trim"], bevel=0.004)
    add_box("Bookshelf_Side_S", (bx, shelf_h / 2, bz + shelf_w / 2), (shelf_d, shelf_h, 0.055), mats["oak_trim"], bevel=0.004)

    shelf_ys = [0.12, 0.56, 1.00, 1.44, 1.88, 2.32]
    for idx, sy in enumerate(shelf_ys):
        add_box(f"Bookshelf_Plank_{idx:02d}", (bx, sy, bz), (shelf_d, 0.042, shelf_w), mats["oak_panel"], bevel=0.003)

    book_colors = [
        (0.45, 0.10, 0.08),
        (0.10, 0.22, 0.38),
        (0.62, 0.42, 0.15),
        (0.08, 0.30, 0.18),
        (0.38, 0.14, 0.12),
        (0.14, 0.16, 0.24),
        (0.52, 0.30, 0.14),
        (0.22, 0.18, 0.15),
    ]
    for i in range(8):
        shelf_base = 1.46 if i < 4 else 1.02
        col = i % 4
        z_pos = bz - 0.48 + col * 0.32
        b_h = 0.28 + (i % 3) * 0.02
        b_mat = make_simple_material(f"Mat_Book_{i + 1:02d}", book_colors[i], roughness=0.58)
        add_box(
            f"Book_Item_{i + 1:02d}",
            (bx - 0.04, shelf_base + b_h / 2, z_pos),
            (0.22, b_h, 0.065),
            b_mat,
            bevel=0.004,
        )

    filler_palette = [
        (0.16, 0.12, 0.10),
        (0.12, 0.16, 0.18),
        (0.24, 0.14, 0.11),
        (0.18, 0.16, 0.12),
    ]
    filler_mats = [make_simple_material(f"Mat_Book_Filler_{i}", c, roughness=0.72) for i, c in enumerate(filler_palette)]
    for shelf_base in (0.14, 0.58, 1.90):
        for k in range(6):
            z_pos = bz - 0.60 + k * 0.24
            bh = 0.24 + ((k + int(shelf_base * 10)) % 3) * 0.025
            add_box(
                f"Book_Filler_{int(shelf_base * 100)}_{k}",
                (bx - 0.04, shelf_base + bh / 2, z_pos),
                (0.20, bh, 0.16),
                filler_mats[(k + int(shelf_base * 10)) % len(filler_mats)],
                bevel=0.003,
            )

    add_box("Hitbox_Bookshelf", (bx - 0.04, 1.24, bz), (0.52, 2.38, 1.66), mats["hitbox"], hide_render=True)


def build_jersey_wall(mats):
    jx = -2.63
    slot_coords = [
        (-0.98, 1.92),  # 01 Chelsea FC
        (-0.24, 1.92),  # 02 Japan
        (-0.98, 1.18),  # 03 Hong Kong
        (-0.24, 1.18),  # 04 SK Sturm Graz
        (0.50, 1.92),   # 05 Expandable
        (0.50, 1.18),   # 06 Expandable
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

        frame = add_box(
            f"Jersey_Frame_{idx:02d}",
            (jx, sy, sz),
            (0.06, 0.64, 0.52),
            mats["oak_trim"],
            bevel=0.005,
        )
        frame.parent = slot_empty
        frame.matrix_parent_inverse = slot_empty.matrix_world.inverted()

        canvas = add_plane(
            f"Jersey_Canvas_{idx:02d}",
            (jx + 0.033, sy, sz),
            0.44,
            0.55,
            "+X",
            canvas_mats[idx - 1],
        )
        canvas.parent = slot_empty
        canvas.matrix_parent_inverse = slot_empty.matrix_world.inverted()

        # Hide expandable slots 5 & 6 for 4-shirt gallery preview
        if idx > 4:
            frame.hide_render = True
            canvas.hide_render = True

    # Brass gallery picture light bar over Jersey Wall
    add_box("Jersey_PictureLight_01", (jx + 0.12, 2.34, -0.98), (0.04, 0.03, 0.36), mats["brass"], bevel=0.003)
    add_box("Jersey_PictureLight_02", (jx + 0.12, 2.34, -0.24), (0.04, 0.03, 0.36), mats["brass"], bevel=0.003)

    add_box("Hitbox_Jerseys", (jx + 0.08, 1.55, -0.60), (0.28, 1.56, 1.65), mats["hitbox"], hide_render=True)


def aim_object_at(obj, target_three):
    pos = obj.location
    target = Vector(config.three_to_blender(target_three))
    direction = target - pos
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def build_lighting(var_spec):
    lt = var_spec["lighting"]
    h = var_spec["room_height"]

    world = bpy.data.worlds.new("Study_World")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (*lt["world_color"], 1.0)
    bg.inputs["Strength"].default_value = lt["world_strength"]

    def add_light(name, light_type, pos_three, energy, color, size=0.6, spot_deg=55.0, spot_blend=0.45, target_three=None):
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
            ldata.shadow_soft_size = 0.06
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        bpy.context.collection.objects.link(lobj)
        lobj.location = config.three_to_blender(pos_three)
        if target_three is not None:
            aim_object_at(lobj, target_three)
        return lobj

    # 1. Warm Banker's Lamp focal pool (downward spot + subtle local bounce)
    add_light(
        "Light_BankersLamp_Spot",
        "SPOT",
        (-0.92, 1.08, -1.46),
        lt["lamp_energy"],
        lt["lamp_color"],
        spot_deg=92.0,
        spot_blend=0.55,
        target_three=(-0.72, 0.76, -1.36),
    )
    add_light("Light_BankersLamp_Fill", "POINT", (-0.90, 1.02, -1.42), lt["lamp_energy"] * 0.22, lt["lamp_color"])

    # 2. Overhead Warm Study Key
    add_light(
        "Light_Overhead_Warm",
        "AREA",
        (0.0, h - 0.14, -0.35),
        lt["overhead_energy"],
        lt["overhead_color"],
        size=1.9,
        target_three=(0.0, 0.4, -0.8),
    )

    # 3. Cool Floodlit Stadium Spill through Window
    add_light(
        "Light_Stadium_Spill",
        "AREA",
        (0.0, 1.82, -2.14),
        lt["stadium_spill_energy"],
        lt["stadium_spill_color"],
        size=2.2,
        target_three=(0.0, 0.85, -0.2),
    )

    # 4. Warm Gallery Accent Spots (Jersey Wall, Career Board, Bookshelf)
    add_light(
        "Light_Jersey_Accent",
        "SPOT",
        (-1.95, min(h - 0.20, 2.55), -0.60),
        lt["jersey_spot_energy"],
        (1.0, 0.82, 0.58),
        spot_deg=68.0,
        spot_blend=0.55,
        target_three=(-2.62, 1.55, -0.60),
    )
    add_light(
        "Light_Career_Accent",
        "SPOT",
        (-1.98, min(h - 0.22, 2.45), -1.78),
        lt["career_spot_energy"],
        (1.0, 0.84, 0.62),
        spot_deg=58.0,
        spot_blend=0.5,
        target_three=(-1.98, 1.58, -2.23),
    )
    add_light(
        "Light_Bookshelf_Accent",
        "SPOT",
        (1.72, min(h - 0.20, 2.55), -0.85),
        lt["bookshelf_spot_energy"],
        (1.0, 0.80, 0.54),
        spot_deg=68.0,
        spot_blend=0.55,
        target_three=(2.48, 1.35, -0.85),
    )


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
    cam_obj.rotation_euler = (target - pos).to_track_quat("-Z", "Y").to_euler()
    return cam_obj


def render_gate_a(samples=24):
    out_dir = os.path.join(REPO_ROOT, "docs", "previews", "gate-a-layout-lighting")
    os.makedirs(out_dir, exist_ok=True)

    for var_spec in GATE_A_VARIATIONS:
        clear_scene()
        mats = build_materials(var_spec)
        build_room_shell(mats, var_spec)
        build_workstation(mats)
        build_career_board(mats)
        build_bookshelf(mats)
        build_jersey_wall(mats)
        build_lighting(var_spec)

        # Desktop render (960x600 -> exact 16:10 aspect of 1440x900)
        configure_cycles(samples=samples, width=960, height=600)
        cam_desktop = configure_camera("Cam_Desktop", var_spec["camera_desktop"])
        bpy.context.scene.camera = cam_desktop
        out_desktop = os.path.join(out_dir, f"{var_spec['id']}.png")
        bpy.context.scene.render.filepath = out_desktop
        print(f"[Gate A] Rendering {var_spec['id']} desktop -> {out_desktop} (device={bpy.context.scene.cycles.device})")
        bpy.ops.render.render(write_still=True)

        # Optional Mobile framing check (468x1012 -> exact 390x844 aspect)
        if var_spec.get("camera_mobile"):
            configure_cycles(samples=samples, width=468, height=1012)
            cam_mobile = configure_camera("Cam_Mobile", var_spec["camera_mobile"])
            bpy.context.scene.camera = cam_mobile
            out_mobile = os.path.join(out_dir, f"{var_spec['id']}-mobile.png")
            bpy.context.scene.render.filepath = out_mobile
            print(f"[Gate A] Rendering {var_spec['id']} mobile -> {out_mobile}")
            bpy.ops.render.render(write_still=True)

    print("Gate A renders complete:", out_dir)


def main():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []

    parser = argparse.ArgumentParser()
    parser.add_argument("--gate", choices=["a", "b"], default="a")
    parser.add_argument("--samples", type=int, default=24)
    args = parser.parse_args(argv)

    if args.gate == "a":
        render_gate_a(samples=args.samples)
    elif args.gate == "b":
        from gate_b_scene import render_gate_b
        render_gate_b(samples=args.samples)


if __name__ == "__main__":
    main()
