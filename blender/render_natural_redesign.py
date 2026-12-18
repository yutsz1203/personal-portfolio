"""
Natural Room Redesign — 4-Variation Cycles Contact Sheet Renderer.

Fixes the CGI "wood sauna" monoculture and flat over-lit lighting from Gate B/C
by introducing:
  - Matte limewash / painted plaster walls (`painted_plaster_wall` / `beige_wall_001`)
  - Fine-grained matte-satin natural desk woods (`fine_grained_wood`,
    `american_walnut_veneer`, `oak_veneer_01`) with organic tonal/roughness variation
  - Sculpted pleated linen curtains (`rough_linen`) flanking the Kai Tak window
  - Chiaroscuro golden banker's lamp lighting (no flat 88W overhead flood, no harsh
    white LED strips around the jerseys, moody night-graded Kai Tak Stadium plate)
  - Upgraded tactile props (cream stoneware mug, cloth-bound books with organic
    dimensions, chalkboard pitch tactical board, cast-iron radiator under desk)

Run headlessly:
    blender --background --python blender/render_natural_redesign.py -- --samples 32
"""

import argparse
import math
import os
import sys
import bpy
import bmesh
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
    import_cc0_model,
    load_image_cached,
    make_emissive_image_material,
    make_radial_glow_material,
)

ASSETS_DIR = os.path.join(BLENDER_DIR, "assets")
TEX_DIR = os.path.join(ASSETS_DIR, "textures")
SCREENS_DIR = os.path.join(ASSETS_DIR, "screens")
JERSEYS_DIR = os.path.join(ASSETS_DIR, "jerseys")
BOOKS_DIR = os.path.join(ASSETS_DIR, "book_covers")
STADIUM_IMG = os.path.join(ASSETS_DIR, "stadium-poster.png")
TACTICAL_BOARD_IMG = os.path.join(ASSETS_DIR, "tactical_board_surface.png")
OUT_DIR = os.path.join(REPO_ROOT, "docs", "previews", "natural-redesign")


# ---------------------------------------------------------------------------
# 4 Genuinely Distinct Natural Redesign Variations
# ---------------------------------------------------------------------------
VARIATIONS = [
    {
        "id": "var-1",
        "title": "Var 1: Warm Ochre Plaster · Honey-Oak Desk",
        "subtitle": "Felix-inspired warm limewash walls · Matte honey-oak desk · Oatmeal linen drapes · Golden lamp chiaroscuro",
        "wall_style": "full_plaster",
        "wall_tex": "painted_plaster_wall",
        "wall_tint": (0.58, 0.44, 0.30),
        "wall_scale": (0.52, 0.52, 0.52),
        "trim_tex": "fine_grained_wood",
        "trim_tint": (0.52, 0.38, 0.27),
        "desk_tex": "oak_veneer_01",
        "desk_rot_z_deg": 90.0,
        "desk_scale": (0.70, 0.70, 0.70),
        "desk_tint": (0.76, 0.56, 0.36),
        "desk_rough_mult": 1.15,
        "curtain_tint": (0.68, 0.60, 0.49),
        "frame_style": "dark_walnut",
        "lamp_spot_energy": 115.0,
        "lamp_fill_energy": 22.0,
        "overhead_energy": 7.0,
        "stadium_spill_energy": 32.0,
        "jersey_spot_energy": 20.0,
        "stadium_gamma": 1.32,
        "stadium_value": 0.72,
        "stadium_strength": 0.86,
        "exposure": 0.12,
    },
    {
        "id": "var-2",
        "title": "Var 2: Warm Taupe Plaster + Wainscot · Walnut Desk",
        "subtitle": "Taupe-charcoal plaster + calm matte wainscot · Satin American walnut desk · Slate-oatmeal drapes",
        "wall_style": "half_wainscot",
        "wall_tex": "painted_plaster_wall",
        "wall_tint": (0.36, 0.31, 0.28),
        "wall_scale": (0.55, 0.55, 0.55),
        "trim_tex": "fine_grained_wood",
        "trim_tint": (0.42, 0.31, 0.23),
        "desk_tex": "american_walnut_veneer",
        "desk_rot_z_deg": 0.0,
        "desk_scale": (0.85, 0.85, 0.85),
        "desk_tint": (0.58, 0.42, 0.30),
        "desk_rough_mult": 1.05,
        "curtain_tint": (0.52, 0.49, 0.45),
        "frame_style": "matte_black",
        "lamp_spot_energy": 110.0,
        "lamp_fill_energy": 20.0,
        "overhead_energy": 8.0,
        "stadium_spill_energy": 38.0,
        "jersey_spot_energy": 24.0,
        "stadium_gamma": 1.28,
        "stadium_value": 0.76,
        "stadium_strength": 0.90,
        "exposure": 0.14,
    },
    {
        "id": "var-3",
        "title": "Var 3: Earthy Olive-Umber Plaster · Aged Oak Desk",
        "subtitle": "Deep olive-umber limewash · Weathered matte oak desk · Stone-grey drapes · Moody rainy-night low-key",
        "wall_style": "full_plaster",
        "wall_tex": "painted_plaster_wall",
        "wall_tint": (0.34, 0.35, 0.25),
        "wall_scale": (0.48, 0.48, 0.48),
        "trim_tex": "fine_grained_wood",
        "trim_tint": (0.36, 0.27, 0.20),
        "desk_tex": "fine_grained_wood",
        "desk_rot_z_deg": 90.0,
        "desk_scale": (0.95, 0.95, 0.95),
        "desk_tint": (0.74, 0.58, 0.43),
        "desk_rough_mult": 1.12,
        "curtain_tint": (0.50, 0.48, 0.43),
        "frame_style": "dark_walnut",
        "lamp_spot_energy": 125.0,
        "lamp_fill_energy": 24.0,
        "overhead_energy": 4.0,
        "stadium_spill_energy": 30.0,
        "jersey_spot_energy": 18.0,
        "stadium_gamma": 1.36,
        "stadium_value": 0.68,
        "stadium_strength": 0.80,
        "exposure": 0.10,
    },
    {
        "id": "var-4",
        "title": "Var 4: Warm Sand Plaster · Mid-Walnut Desk",
        "subtitle": "Soft sand-parchment plaster · Warm mid-walnut desk · Natural cream linen · Soft editorial night bounce",
        "wall_style": "full_plaster",
        "wall_tex": "beige_wall_001",
        "wall_tint": (0.72, 0.61, 0.49),
        "wall_scale": (0.60, 0.60, 0.60),
        "trim_tex": "oak_veneer_01",
        "trim_tint": (0.44, 0.32, 0.22),
        "desk_tex": "american_walnut_veneer",
        "desk_rot_z_deg": 0.0,
        "desk_scale": (0.85, 0.85, 0.85),
        "desk_tint": (0.68, 0.50, 0.35),
        "desk_rough_mult": 1.02,
        "curtain_tint": (0.74, 0.68, 0.58),
        "frame_style": "warm_oak",
        "lamp_spot_energy": 102.0,
        "lamp_fill_energy": 18.0,
        "overhead_energy": 12.0,
        "stadium_spill_energy": 34.0,
        "jersey_spot_energy": 22.0,
        "stadium_gamma": 1.26,
        "stadium_value": 0.78,
        "stadium_strength": 0.90,
        "exposure": 0.12,
    },
]


# ---------------------------------------------------------------------------
# Natural PBR Material Builders
# ---------------------------------------------------------------------------
def _add_box_tex(nt, mapping, folder, fname, colorspace):
    p = os.path.join(folder, fname)
    if not os.path.exists(p):
        return None
    node = nt.nodes.new("ShaderNodeTexImage")
    node.image = load_image_cached(p, colorspace)
    node.projection = "BOX"
    node.projection_blend = 0.25
    nt.links.new(mapping.outputs["Vector"], node.inputs["Vector"])
    return node


def make_natural_plaster_material(name, slug, tint, scale=(0.52, 0.52, 0.52)):
    """Matte limewash/plaster wall with subtle large-scale organic mottling and zero plastic shine."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.22

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = scale
    nt.links.new(tc.outputs["Object"], mapping.inputs["Vector"])

    folder = os.path.join(TEX_DIR, slug)
    diff = _add_box_tex(nt, mapping, folder, "diffuse.jpg", "sRGB")

    # Organic large-scale limewash mottling so walls never look flat CGI
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 1.45
    noise.inputs["Detail"].default_value = 6.0
    noise.inputs["Roughness"].default_value = 0.65
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])

    mottle_ramp = nt.nodes.new("ShaderNodeValToRGB")
    mottle_ramp.color_ramp.elements[0].position = 0.25
    mottle_ramp.color_ramp.elements[0].color = (tint[0] * 0.80, tint[1] * 0.78, tint[2] * 0.75, 1.0)
    mottle_ramp.color_ramp.elements[1].position = 0.78
    mottle_ramp.color_ramp.elements[1].color = (min(1.0, tint[0] * 1.10), min(1.0, tint[1] * 1.08), min(1.0, tint[2] * 1.05), 1.0)
    nt.links.new(noise.outputs["Fac"], mottle_ramp.inputs["Fac"])

    if diff:
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = 0.90
        nt.links.new(diff.outputs["Color"], mix.inputs["A"])
        nt.links.new(mottle_ramp.outputs["Color"], mix.inputs["B"])
        nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    else:
        nt.links.new(mottle_ramp.outputs["Color"], bsdf.inputs["Base Color"])

    # Matte plaster roughness in [0.87, 0.96]
    rmap = nt.nodes.new("ShaderNodeMapRange")
    rmap.inputs["To Min"].default_value = 0.87
    rmap.inputs["To Max"].default_value = 0.96
    nt.links.new(noise.outputs["Fac"], rmap.inputs["Value"])
    nt.links.new(rmap.outputs["Result"], bsdf.inputs["Roughness"])

    nor = _add_box_tex(nt, mapping, folder, "nor_gl.jpg", "Non-Color")
    if nor:
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = 0.35
        nt.links.new(nor.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_natural_wood_material(
    name,
    slug,
    tint,
    scale=(0.85, 0.85, 0.85),
    rot_z_deg=0.0,
    rough_mult=1.05,
    normal_strength=0.35,
    lived_in_patina=True,
):
    """Fine-grained matte-satin wood with optional subtle lived-in tonal & roughness variation."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.36

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = scale
    mapping.inputs["Rotation"].default_value = (0.0, 0.0, math.radians(rot_z_deg))
    nt.links.new(tc.outputs["Object"], mapping.inputs["Vector"])

    folder = os.path.join(TEX_DIR, slug)
    diff = _add_box_tex(nt, mapping, folder, "diffuse.jpg", "sRGB")

    # Subtle large-scale wear/patina noise
    wear = nt.nodes.new("ShaderNodeTexNoise")
    wear.inputs["Scale"].default_value = 2.1
    wear.inputs["Detail"].default_value = 5.0
    nt.links.new(tc.outputs["Object"], wear.inputs["Vector"])

    if diff:
        mix_tint = nt.nodes.new("ShaderNodeMix")
        mix_tint.data_type = "RGBA"
        mix_tint.blend_type = "MULTIPLY"
        mix_tint.inputs["Factor"].default_value = 0.82
        mix_tint.inputs["B"].default_value = (*tint, 1.0)
        nt.links.new(diff.outputs["Color"], mix_tint.inputs["A"])

        if lived_in_patina:
            wear_ramp = nt.nodes.new("ShaderNodeValToRGB")
            wear_ramp.color_ramp.elements[0].position = 0.20
            wear_ramp.color_ramp.elements[0].color = (0.86, 0.84, 0.82, 1.0)
            wear_ramp.color_ramp.elements[1].position = 0.82
            wear_ramp.color_ramp.elements[1].color = (1.04, 1.02, 1.00, 1.0)
            nt.links.new(wear.outputs["Fac"], wear_ramp.inputs["Fac"])

            mix_wear = nt.nodes.new("ShaderNodeMix")
            mix_wear.data_type = "RGBA"
            mix_wear.blend_type = "MULTIPLY"
            mix_wear.inputs["Factor"].default_value = 0.55
            nt.links.new(mix_tint.outputs["Result"], mix_wear.inputs["A"])
            nt.links.new(wear_ramp.outputs["Color"], mix_wear.inputs["B"])
            nt.links.new(mix_wear.outputs["Result"], bsdf.inputs["Base Color"])
        else:
            nt.links.new(mix_tint.outputs["Result"], bsdf.inputs["Base Color"])

    rough = _add_box_tex(nt, mapping, folder, "rough.jpg", "Non-Color")
    if rough:
        math_node = nt.nodes.new("ShaderNodeMath")
        math_node.operation = "MULTIPLY"
        math_node.use_clamp = True
        math_node.inputs[1].default_value = rough_mult
        nt.links.new(rough.outputs["Color"], math_node.inputs[0])

        # Floor minimum roughness at 0.54 so wood never turns into glossy CGI plastic
        clamp_range = nt.nodes.new("ShaderNodeMapRange")
        clamp_range.inputs["From Min"].default_value = 0.0
        clamp_range.inputs["From Max"].default_value = 1.0
        clamp_range.inputs["To Min"].default_value = 0.54
        clamp_range.inputs["To Max"].default_value = 0.84
        nt.links.new(math_node.outputs["Value"], clamp_range.inputs["Value"])
        nt.links.new(clamp_range.outputs["Result"], bsdf.inputs["Roughness"])
    else:
        bsdf.inputs["Roughness"].default_value = 0.68

    nor = _add_box_tex(nt, mapping, folder, "nor_gl.jpg", "Non-Color")
    if nor:
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = normal_strength
        nt.links.new(nor.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_linen_curtain_material(name, tint):
    """Woven matte linen curtains with soft fabric sheen & gentle warm translucency."""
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
        bsdf.inputs["Subsurface Weight"].default_value = 0.08
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.18

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (4.0, 4.0, 4.0)
    nt.links.new(tc.outputs["UV"], mapping.inputs["Vector"])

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


def make_cloth_material(name, tint):
    """Tactile woven bookcloth / herringbone rug fabric."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.88
    if "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = 0.30

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (3.4, 3.4, 3.4)
    nt.links.new(tc.outputs["Object"], mapping.inputs["Vector"])

    folder = os.path.join(TEX_DIR, "poly_wool_herringbone")
    diff = _add_box_tex(nt, mapping, folder, "diffuse.jpg", "sRGB")
    if diff:
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = 0.88
        mix.inputs["B"].default_value = (*tint, 1.0)
        nt.links.new(diff.outputs["Color"], mix.inputs["A"])
        nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])

    nor = _add_box_tex(nt, mapping, folder, "nor_gl.jpg", "Non-Color")
    if nor:
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = 0.45
        nt.links.new(nor.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_night_stadium_material(name, filepath, gamma_val=1.30, value_val=0.72, strength=0.86):
    """Night-graded Kai Tak Stadium plate so the exterior reads moody rather than daylight-bright."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.6
    bsdf.inputs["Emission Strength"].default_value = strength

    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = load_image_cached(filepath, "sRGB")

    gamma = nt.nodes.new("ShaderNodeGamma")
    gamma.inputs["Gamma"].default_value = gamma_val

    hsv = nt.nodes.new("ShaderNodeHueSaturation")
    hsv.inputs["Saturation"].default_value = 0.94
    hsv.inputs["Value"].default_value = value_val

    nt.links.new(tex.outputs["Color"], gamma.inputs["Color"])
    nt.links.new(gamma.outputs["Color"], hsv.inputs["Color"])
    nt.links.new(hsv.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(hsv.outputs["Color"], bsdf.inputs["Emission Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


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


def make_soft_window_glass_material(name):
    """Subtle night window glass with soft reflections and light rain-streak texture."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mix = nt.nodes.new("ShaderNodeMixShader")
    transp = nt.nodes.new("ShaderNodeBsdfTransparent")
    transp.inputs["Color"].default_value = (0.86, 0.90, 0.96, 1.0)
    glossy = nt.nodes.new("ShaderNodeBsdfPrincipled")
    glossy.inputs["Base Color"].default_value = (0.62, 0.72, 0.85, 1.0)
    glossy.inputs["Roughness"].default_value = 0.06
    glossy.inputs["IOR"].default_value = 1.48

    # Faint diagonal rain streaks modulating reflection factor
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Rotation"].default_value = (0.0, 0.0, math.radians(-10.0))
    mapping.inputs["Scale"].default_value = (42.0, 5.5, 1.0)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 3.0
    noise.inputs["Detail"].default_value = 3.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.56
    ramp.color_ramp.elements[0].color = (0.045, 0.045, 0.045, 1.0)
    ramp.color_ramp.elements[1].position = 0.86
    ramp.color_ramp.elements[1].color = (0.20, 0.20, 0.20, 1.0)

    nt.links.new(tc.outputs["UV"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], mix.inputs["Fac"])
    nt.links.new(transp.outputs["BSDF"], mix.inputs[1])
    nt.links.new(glossy.outputs["BSDF"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return mat


def build_variant_materials(v):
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
        "walnut": make_natural_wood_material("Mat_Walnut", "american_walnut_veneer", (0.50, 0.36, 0.25), scale=(1.2, 1.2, 1.2), rough_mult=1.05, normal_strength=0.30, lived_in_patina=False),
        "floor_wood": make_natural_wood_material("Mat_Floor_Wood", "dark_wooden_planks", (0.56, 0.46, 0.38), scale=(0.72, 0.72, 0.72), rough_mult=1.02, normal_strength=0.55, lived_in_patina=False),
        "curtain": make_linen_curtain_material("Mat_Curtain_Linen", v["curtain_tint"]),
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
            emission=(0.03, 0.24, 0.10),
            emission_strength=0.65,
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
        "hitbox": make_simple_material("Mat_Hitbox", (1.0, 0.5, 0.2), roughness=0.5, alpha=0.0),
    }


# ---------------------------------------------------------------------------
# Sculpted Architectural & Natural Prop Builders
# ---------------------------------------------------------------------------
def build_pleated_curtain(name, x_center, width, y_bot, y_top, z_pos, mat, pleats=6):
    """Build a vertical sinusoidal pleated linen curtain mesh using bmesh."""
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    nx = 44
    ny = 18
    verts_grid = []
    for iy in range(ny + 1):
        v_t = iy / ny
        y_three = y_bot + v_t * (y_top - y_bot)
        # Subtle pinch near top rod and soft gentle gather below
        gather = 0.026 * (0.65 + 0.35 * (1.0 - v_t))
        row = []
        for ix in range(nx + 1):
            u_t = ix / nx
            x_three = x_center + (u_t - 0.5) * width
            z_wave = math.sin(u_t * pleats * 2.0 * math.pi) * gather
            v = bm.verts.new(config.three_to_blender((x_three, y_three, z_pos + z_wave)))
            row.append(v)
        verts_grid.append(row)

    for iy in range(ny):
        for ix in range(nx):
            v00 = verts_grid[iy][ix]
            v10 = verts_grid[iy][ix + 1]
            v11 = verts_grid[iy + 1][ix + 1]
            v01 = verts_grid[iy + 1][ix]
            bm.faces.new((v00, v10, v11, v01))

    bm.to_mesh(mesh)
    bm.free()

    # Assign UV coordinates cleanly for linen weave
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        for loop_idx in poly.loop_indices:
            v_idx = mesh.loops[loop_idx].vertex_index
            co = mesh.vertices[v_idx].co
            uv_layer.data[loop_idx].uv = ((co.x - x_center) * 1.5, co.z * 0.8)

    for poly in mesh.polygons:
        poly.use_smooth = True

    sol = obj.modifiers.new(name="Solidify", type="SOLIDIFY")
    sol.thickness = 0.008
    obj.data.materials.append(mat)
    return obj


def build_radiator(mats, z_back):
    """Tucked cast-iron radiator against back wall under the desk (grounds the lower center)."""
    rz = z_back + 0.08
    ry_bot = 0.08
    ry_top = 0.66
    rad_h = ry_top - ry_bot
    rad_mid_y = (ry_bot + ry_top) / 2.0
    mat = mats["radiator_iron"]

    # Top and bottom horizontal manifolds
    add_cylinder("Rad_Pipe_Top", (0.0, ry_top - 0.03, rz), 0.022, 1.12, mat, vertices=20, rot_euler=(0.0, math.radians(90.0), 0.0))
    add_cylinder("Rad_Pipe_Bot", (0.0, ry_bot + 0.03, rz), 0.022, 1.12, mat, vertices=20, rot_euler=(0.0, math.radians(90.0), 0.0))
    for i in range(18):
        rx = -0.52 + i * (1.04 / 17.0)
        add_box(f"Rad_Fin_{i:02d}", (rx, rad_mid_y, rz), (0.028, rad_h, 0.095), mat, bevel=0.006)


def build_natural_shell(mats, v):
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

    # Plaster walls
    add_box("Wall_Left", (-w / 2 - 0.05, h / 2, 0.0), (0.1, h, d + 0.2), mats["wall_plaster"])
    add_box("Wall_Right", (w / 2 + 0.05, h / 2, 0.0), (0.1, h, d + 0.2), mats["wall_plaster"])
    add_box("Wall_Front", (0.0, h / 2, d / 2 + 0.05), (w + 0.2, h, 0.1), mats["wall_plaster"])
    add_box("Wall_Back_Left", (-w / 2 + side_w / 2, h / 2, z_back - 0.05), (side_w, h, 0.1), mats["wall_plaster"])
    add_box("Wall_Back_Right", (w / 2 - side_w / 2, h / 2, z_back - 0.05), (side_w, h, 0.1), mats["wall_plaster"])
    add_box("Wall_Back_Bottom", (0.0, win_y_bot / 2, z_back - 0.05), (win_w, win_y_bot, 0.1), mats["wall_plaster"])
    add_box("Wall_Back_Top", (0.0, win_y_top + (h - win_y_top) / 2, z_back - 0.05), (win_w, h - win_y_top, 0.1), mats["wall_plaster"])

    # Calm baseboards + crown molding
    add_box("Baseboard_Back", (0.0, 0.06, z_back + 0.015), (w, 0.12, 0.028), mats["trim_wood"], bevel=0.004)
    add_box("Baseboard_Left", (-w / 2 + 0.015, 0.06, 0.0), (0.028, 0.12, d), mats["trim_wood"], bevel=0.004)
    add_box("Baseboard_Right", (w / 2 - 0.015, 0.06, 0.0), (0.028, 0.12, d), mats["trim_wood"], bevel=0.004)
    add_box("Crown_Back", (0.0, h - 0.045, z_back + 0.025), (w, 0.09, 0.05), mats["trim_wood"], bevel=0.006)
    add_box("Crown_Left", (-w / 2 + 0.025, h - 0.045, 0.0), (0.05, 0.09, d), mats["trim_wood"], bevel=0.006)
    add_box("Crown_Right", (w / 2 - 0.025, h - 0.045, 0.0), (0.05, 0.09, d), mats["trim_wood"], bevel=0.006)

    if v["wall_style"] == "half_wainscot":
        wh = 0.84
        add_box("Wainscot_Back_L", (-w / 2 + side_w / 2, wh / 2, z_back + 0.012), (side_w, wh, 0.024), mats["wainscot_wood"])
        add_box("Wainscot_Back_R", (w / 2 - side_w / 2, wh / 2, z_back + 0.012), (side_w, wh, 0.024), mats["wainscot_wood"])
        add_box("Wainscot_Left", (-w / 2 + 0.012, wh / 2, 0.0), (0.024, wh, d), mats["wainscot_wood"])
        add_box("Wainscot_Right", (w / 2 - 0.012, wh / 2, 0.0), (0.024, wh, d), mats["wainscot_wood"])
        add_box("Dado_Cap_Left", (-w / 2 + 0.026, wh + 0.02, 0.0), (0.052, 0.04, d), mats["trim_wood"], bevel=0.004)
        add_box("Dado_Cap_Right", (w / 2 - 0.026, wh + 0.02, 0.0), (0.052, 0.04, d), mats["trim_wood"], bevel=0.004)
        add_box("Dado_Cap_Back_L", (-w / 2 + side_w / 2, wh + 0.02, z_back + 0.024), (side_w, 0.04, 0.048), mats["trim_wood"], bevel=0.004)
        add_box("Dado_Cap_Back_R", (w / 2 - side_w / 2, wh + 0.02, z_back + 0.024), (side_w, 0.04, 0.048), mats["trim_wood"], bevel=0.004)

    # Subtle ceiling beams (calm, not oppressive)
    for bz in (-1.55, -0.35, 0.85):
        add_box(f"Ceiling_Beam_{bz:.2f}", (0.0, h - 0.055, bz), (w, 0.11, 0.14), mats["trim_wood"], bevel=0.005)

    # 3-Bay Natural Timber Mullioned Window + Brass Latch
    add_box("Window_Sill", (0.0, win_y_bot, z_back + 0.065), (win_w + 0.18, 0.058, 0.18), mats["trim_wood"], bevel=0.006)
    add_box("Window_Header", (0.0, win_y_top + 0.03, z_back + 0.04), (win_w + 0.18, 0.07, 0.11), mats["trim_wood"], bevel=0.006)
    bay_w = win_w / 3.0
    for i in range(4):
        mx = -win_w / 2 + i * bay_w
        mw = 0.060 if (i == 0 or i == 3) else 0.040
        add_box(f"Window_Mullion_{i}", (mx, win_y_mid, z_back + 0.01), (mw, win_h, 0.085), mats["trim_wood"], bevel=0.004)
    add_box("Window_Transom", (0.0, win_y_top - 0.36, z_back + 0.01), (win_w, 0.032, 0.065), mats["trim_wood"], bevel=0.003)

    # Pleated Linen Curtains framing the window jambs cleanly (zero overlap on jerseys at +-1.64 or Kai Tak 啟德)
    curtain_y_bot = 0.80
    curtain_y_top = 2.66
    add_cylinder("Curtain_Rod", (0.0, curtain_y_top + 0.015, z_back + 0.11), 0.012, win_w + 0.38, mats["brass"], vertices=20, rot_euler=(0.0, math.radians(90.0), 0.0))
    for rx in (-win_w / 2 - 0.19, win_w / 2 + 0.19):
        add_cylinder(f"Curtain_Finial_{rx:.2f}", (rx, curtain_y_top + 0.015, z_back + 0.11), 0.022, 0.03, mats["brass"], vertices=20, rot_euler=(0.0, math.radians(90.0), 0.0))

    build_pleated_curtain("Curtain_Left", -1.16, 0.32, curtain_y_bot, curtain_y_top, z_back + 0.095, mats["curtain"], pleats=5)
    build_pleated_curtain("Curtain_Right", 1.16, 0.32, curtain_y_bot, curtain_y_top, z_back + 0.095, mats["curtain"], pleats=5)

    add_plane("Window_Glass", (0.0, win_y_mid, z_back - 0.02), win_w, win_h, "+Z", mats["glass"])
    add_plane("Window_Stadium_Plate", (0.0, win_y_mid + 0.08, z_back - 0.45), 3.15, 1.98, "+Z", mats["stadium_plate"])

    build_radiator(mats, z_back)


def build_natural_workstation(mats):
    desk_z = -1.45
    desk_y = 0.76
    desk_surface_y = desk_y + 0.024

    # Refined fine-grained wood desk (0.048m thick top, recessed apron, paneled pedestals)
    add_box("Desk_Top", (0.0, desk_y, desk_z), (2.48, 0.048, 0.92), mats["desk_wood"], bevel=0.008)
    add_box("Desk_Apron", (0.0, desk_y - 0.052, desk_z - 0.28), (2.04, 0.064, 0.045), mats["trim_wood"])
    add_box("Desk_Pedestal_L", (-0.98, desk_y / 2 - 0.02, desk_z), (0.42, desk_y - 0.04, 0.78), mats["desk_wood"], bevel=0.006)
    add_box("Desk_Pedestal_R", (0.98, desk_y / 2 - 0.02, desk_z), (0.42, desk_y - 0.04, 0.78), mats["desk_wood"], bevel=0.006)
    for px in (-0.98, 0.98):
        for dy in (0.20, 0.42, 0.60):
            add_box(f"Desk_Drawer_{px:.2f}_{dy:.2f}", (px, dy, desk_z + 0.395), (0.36, 0.16, 0.016), mats["trim_wood"], bevel=0.004)
            add_box(f"Desk_Pull_{px:.2f}_{dy:.2f}", (px, dy, desk_z + 0.410), (0.085, 0.012, 0.014), mats["brass"], bevel=0.002)

    # Stitched leather desk mat + mechanical keyboard + mouse
    add_box("Desk_Mat", (0.0, desk_surface_y + 0.003, desk_z + 0.16), (0.84, 0.006, 0.34), mats["leather"], bevel=0.002)
    add_box("Desk_Keyboard_Base", (0.0, desk_surface_y + 0.012, desk_z + 0.16), (0.34, 0.013, 0.12), mats["metal_dark"], bevel=0.004)
    for r in range(4):
        rz = desk_z + 0.120 + r * 0.025
        add_box(f"Desk_KeyRow_{r}", (0.0, desk_surface_y + 0.022, rz), (0.315, 0.008, 0.018), mats["trim_wood"], bevel=0.002)
    add_box("Desk_Mouse", (0.26, desk_surface_y + 0.013, desk_z + 0.18), (0.062, 0.020, 0.105), mats["metal_dark"], bevel=0.009)

    # Cream Stoneware Coffee Mug with curved torus handle & dark coffee inside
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

    # Leafy Potted Plant on far left of desk (Felix-inspired lived-in natural foreground)
    import_cc0_model("potted_plant_04", "CC0_WindowPlant", (-1.12, desk_surface_y, desk_z - 0.06), target_height=0.33, yaw_deg=22.0)
    # Classic brass-and-wood mantel clock on the right window sill
    import_cc0_model("mantel_clock_01", "CC0_MantelClock", (0.94, 0.850, -2.21), target_height=0.21, yaw_deg=-16.0)

    # Triple Monitors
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

    # Sculpted Banker's Lamp positioned cleanly between Potted Plant (-1.12) and Screen_Left (-0.54)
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

    # Walnut Turntable on back-right of desk
    ax, az = 0.98, desk_z - 0.20
    base_y = desk_surface_y
    yaw = -12.0
    for fx, fz in ((-0.125, -0.10), (0.125, -0.10), (-0.125, 0.10), (0.125, 0.10)):
        add_cylinder(f"TT_Foot_{fx:.2f}_{fz:.2f}", (ax + fx, base_y + 0.007, az + fz), 0.015, 0.014, mats["aluminum"], vertices=20)
    add_box("Audio_Turntable_Body", (ax, base_y + 0.040, az), (0.33, 0.056, 0.27), mats["walnut"], rot_z_deg=yaw, bevel=0.006)
    add_box("Audio_Turntable_TopPlate", (ax, base_y + 0.069, az), (0.31, 0.005, 0.25), mats["metal_dark"], rot_z_deg=yaw, bevel=0.002)
    platter_y = base_y + 0.077
    px, pz = ax - 0.036, az
    add_cylinder("Audio_Turntable_Platter", (px, platter_y, pz), 0.108, 0.012, mats["aluminum"], vertices=64)
    add_cylinder("Audio_Vinyl_LP", (px, platter_y + 0.008, pz), 0.102, 0.0035, mats["vinyl_black"], vertices=64)
    add_cylinder("Audio_Vinyl_Label", (px, platter_y + 0.0105, pz), 0.035, 0.0015, mats["vinyl_label"], vertices=48)
    add_cylinder("Audio_Spindle", (px, platter_y + 0.019, pz), 0.0035, 0.018, mats["aluminum"], vertices=16)

    gx, gy, gz = ax + 0.106, base_y + 0.083, az - 0.070
    add_cylinder("TT_Gimbal_Base", (gx, gy, gz), 0.022, 0.020, mats["metal_dark"], vertices=28)
    add_cylinder("TT_Tonearm", (gx - 0.006, gy + 0.014, gz + 0.064), 0.0032, 0.165, brass, vertices=16, rot_euler=(math.radians(90.0), 0.0, math.radians(4.0)))
    add_box("TT_Headshell", (gx - 0.010, gy + 0.010, gz + 0.145), (0.015, 0.009, 0.028), mats["metal_dark"], rot_z_deg=4, bevel=0.002)
    add_box("Audio_Speaker_LED", (ax + 0.118, base_y + 0.043, az + 0.136), (0.018, 0.009, 0.009), mats["audio_led"], rot_z_deg=yaw)

    add_box("Hitbox_Workstation", (0.0, 1.04, desk_z - 0.04), (1.48, 0.72, 0.74), mats["hitbox"], hide_render=True)


def build_jerseys_and_tactical_board(mats, v):
    jz = -2.23
    fstyle = v["frame_style"]
    frame_mat = (
        mats["matte_black"]
        if fstyle == "matte_black"
        else mats["trim_wood"]
        if fstyle == "warm_oak"
        else mats["walnut"]
    )
    frame_depth = 0.056

    jersey_files = [
        "chelsea-home.png",
        "japan-away.png",
        "hong-kong-home.png",
        "sturm-graz-home.png",
    ]
    slot_coords = [
        (-1.64, 1.98, jz),
        (1.64, 1.98, jz),
        (-1.64, 1.24, jz),
        (1.64, 1.24, jz),
    ]

    # Soft recessed shadow-box frames with ZERO glowing white LED neon strips
    for idx, (sx, sy, sz) in enumerate(slot_coords, start=1):
        frame = add_box(f"Jersey_Frame_{idx:02d}", (sx, sy, sz), (0.54, 0.66, frame_depth), frame_mat, bevel=0.005)
        jmat = make_image_surface_material(
            f"Mat_Jersey_Art_{idx:02d}",
            os.path.join(JERSEYS_DIR, jersey_files[idx - 1]),
            roughness=0.52,
            emission_strength=0.02,
        )
        add_plane(f"Jersey_Canvas_{idx:02d}", (sx, sy, sz + frame_depth / 2 + 0.002), 0.45, 0.57, "+Z", jmat)

    for lx in (-1.64, 1.64):
        add_box(f"Jersey_PictureLight_{lx:.2f}", (lx, 2.39, jz + 0.10), (0.34, 0.022, 0.036), mats["brass"], bevel=0.003)

    # Slightly smaller, naturally placed Tabletop Tactical Board on front-left desk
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


def build_organic_book_stacks(mats):
    """2 lived-in hardcover stacks using cloth PBR spines & varied natural dimensions."""
    desk_y = 0.76
    desk_z = -1.45
    desk_surface_y = desk_y + 0.024

    spine_colors = [
        (0.32, 0.11, 0.10),  # Crimson buckram
        (0.10, 0.18, 0.27),  # Navy cloth
        (0.14, 0.23, 0.17),  # Forest linen
        (0.36, 0.24, 0.14),  # Saddle tan
        (0.16, 0.15, 0.14),  # Charcoal cloth
        (0.42, 0.31, 0.18),  # Ochre cloth
        (0.24, 0.13, 0.16),  # Burgundy
        (0.13, 0.20, 0.22),  # Slate teal
    ]
    spine_mats = [make_cloth_material(f"Mat_DeskSpine_{idx}", c) for idx, c in enumerate(spine_colors)]

    # Subtle organic book size variations so stacks never look like cloned boxes
    dims = [
        (0.158, 0.027, 0.218),
        (0.166, 0.032, 0.226),
        (0.162, 0.029, 0.222),
        (0.170, 0.034, 0.232),
        (0.156, 0.026, 0.216),
        (0.165, 0.031, 0.225),
        (0.160, 0.028, 0.220),
        (0.168, 0.033, 0.230),
    ]

    stacks = [
        {"cx": 0.74, "cz": desk_z + 0.21, "base_yaw": -10.0, "yaws": [3.5, -4.0, 2.0, -2.5]},
        {"cx": 1.01, "cz": desk_z + 0.17, "base_yaw": -17.0, "yaws": [-2.5, 4.5, -2.0, 3.0]},
    ]

    # Precompute vertical Y offsets per stack bottom-to-top
    stack_heights = [0.0, 0.0]
    ordered_indices = [3, 2, 1, 0, 7, 6, 5, 4]
    y_centers = [0.0] * 8
    for i in ordered_indices:
        s_idx = i // 4
        bh = dims[i][1]
        y_centers[i] = desk_surface_y + stack_heights[s_idx] + bh / 2.0
        stack_heights[s_idx] += bh

    for i in range(8):
        s_idx = i // 4
        st = stacks[s_idx]
        b_w, b_h, b_d = dims[i]
        yaw = st["base_yaw"] + st["yaws"][i % 4]
        bx = st["cx"] + (0.005 if (i % 2 == 0) else -0.006)
        bz = st["cz"] + (0.006 if (i % 3 == 0) else -0.004)
        by = y_centers[i]

        book_body = add_box(f"Book_Item_{i + 1:02d}", (bx, by, bz), (b_w, b_h, b_d), spine_mats[i], rot_z_deg=yaw, bevel=0.0025)
        bpy.context.view_layer.update()

        rad = math.radians(yaw)
        pages = add_box(
            f"Book_Pages_{i + 1:02d}",
            (bx + math.cos(rad) * 0.005, by - 0.002, bz - math.sin(rad) * 0.005),
            (b_w - 0.008, b_h - 0.007, b_d - 0.008),
            mats["paper_cream"],
            rot_z_deg=yaw,
        )
        pages.parent = book_body
        pages.matrix_parent_inverse = book_body.matrix_world.inverted()

        cover_path = os.path.join(BOOKS_DIR, f"book_item_{i + 1:02d}.png")
        cmat = make_image_surface_material(f"Mat_Book_Cover_{i + 1:02d}", cover_path, roughness=0.48, emission_strength=0.02)
        cover_plane = add_plane(
            f"Book_Cover_{i + 1:02d}",
            (bx, by + b_h / 2.0 + 0.0010, bz),
            b_w - 0.006,
            b_d - 0.006,
            "+Y",
            cmat,
            yaw_deg=yaw,
        )
        cover_plane.parent = book_body
        cover_plane.matrix_parent_inverse = book_body.matrix_world.inverted()


def build_chiaroscuro_lighting(v):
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

    # 1. Dominant Warm Golden Banker's Lamp Key Light (2600K)
    add_light("Light_BankersLamp_Spot", "SPOT", (-0.84, 1.07, -1.60), v["lamp_spot_energy"], (1.0, 0.66, 0.26), spot_deg=102.0, spot_blend=0.65, target_three=(-0.56, 0.78, -1.26))
    add_light("Light_BankersLamp_Fill", "POINT", (-0.86, 1.03, -1.56), v["lamp_fill_energy"], (1.0, 0.68, 0.30))
    # Subtle warm lamp bounce illuminating the left wall, potted plant, and curtain folds
    add_light("Light_Lamp_WallBounce", "POINT", (-0.98, 1.18, -1.45), 14.0, (1.0, 0.68, 0.32))

    # 2. Ultra-low warm room ambient (replaces the old 88W flat overhead flood!)
    add_light("Light_Overhead_Soft", "AREA", (0.0, 2.78, -0.35), v["overhead_energy"], (1.0, 0.76, 0.48), size=2.2, target_three=(0.0, 0.4, -0.8))

    # 3. Cool Night Matchday Stadium Spill through the window (rim light across desk & curtains)
    add_light("Light_Stadium_Spill", "AREA", (0.0, 1.82, -2.14), v["stadium_spill_energy"], (0.56, 0.76, 1.0), size=2.1, target_three=(0.0, 0.80, -0.20))

    # 4. Restrained soft warm grazing picture lights over left & right jersey columns
    je = v["jersey_spot_energy"]
    add_light("Light_Jerseys_L", "SPOT", (-1.64, 2.35, -1.90), je, (1.0, 0.80, 0.52), spot_deg=60.0, spot_blend=0.65, target_three=(-1.64, 1.56, -2.23))
    add_light("Light_Jerseys_R", "SPOT", (1.64, 2.35, -1.90), je, (1.0, 0.80, 0.52), spot_deg=60.0, spot_blend=0.65, target_three=(1.64, 1.56, -2.23))

    # 5. Gentle soft accent grazing right-desk book stacks & turntable
    add_light("Light_RightDesk_Accent", "SPOT", (0.92, 1.72, -0.92), 18.0, (1.0, 0.78, 0.50), spot_deg=56.0, spot_blend=0.65, target_three=(0.88, 0.84, -1.28))


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--samples", type=int, default=32)
    args = parser.parse_args(argv)

    os.makedirs(OUT_DIR, exist_ok=True)

    for v in VARIATIONS:
        clear_scene()
        mats = build_variant_materials(v)
        build_natural_shell(mats, v)
        build_natural_workstation(mats)
        build_jerseys_and_tactical_board(mats, v)
        build_organic_book_stacks(mats)
        build_chiaroscuro_lighting(v)

        configure_cycles(samples=args.samples, width=1280, height=800)
        bpy.context.scene.view_settings.exposure = v["exposure"]
        cam = configure_camera("Cam_Overview", config.DESKTOP_OVERVIEW_START)
        bpy.context.scene.camera = cam

        out_path = os.path.join(OUT_DIR, f"{v['id']}.png")
        bpy.context.scene.render.filepath = out_path
        print(f"[Natural Redesign] Rendering {v['id']} ({args.samples} samples) -> {out_path}")
        bpy.ops.render.render(write_still=True)

    print("All 4 Natural Redesign renders complete:", OUT_DIR)


if __name__ == "__main__":
    main()
