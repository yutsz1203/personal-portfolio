"""
Gate B (Desk Props & Stadium Window Vista) builder built on the approved
Gate A layout:
  - Var 1: Classic Symmetry · Warm Amber Library (2.95m, full dark-oak panels,
    coffered ceiling beams, 3-bay oak mullioned window, centered symmetry)
  - NO desk chair
  - 4 framed jerseys flanking BOTH sides of the front window (2x1 left, 2x1 right)
  - Career Board moved to the left wall (x = -2.63, facing +X)

Renders 4 genuinely distinct variations of:
  - Workstation monitor mounts, desk riser, and tactile analyst props
  - Green banker's lamp & vintage turntable/speaker silhouettes
  - Night-matchday stadium vista (Stamford Bridge vs. Kai Tak Stadium) & rain density
"""

import math
import os
import bpy
from mathutils import Vector

import config  # noqa: E402
from render_variations import (  # noqa: E402
    REPO_ROOT,
    add_box,
    add_cylinder,
    add_plane,
    aim_object_at,
    build_bookshelf,
    build_recessed_panel_strip,
    clear_scene,
    configure_camera,
    configure_cycles,
    make_floor_material,
    make_monitor_material,
    make_plaster_material,
    make_simple_material,
    make_stadium_sky_material,
    make_wood_material,
)


GATE_B_VARIATIONS = [
    {
        "id": "var-1",
        "title": "Var 1: Stamford Bridge Classic · Heritage Brass & Vinyl",
        "subtitle": "Two-tier truss + 4×3 floodlight stanchions · Floating arm · Curved emerald lamp · Walnut vinyl deck",
        "stadium": "stamford_classic",
        "desk_style": "floating_arm",
        "lamp_style": "classic_curved",
        "audio_style": "walnut_turntable",
        "rain_density": 0.18,
        "sky_top": (0.010, 0.020, 0.048),
        "sky_horizon": (0.048, 0.095, 0.18),
        "stadium_spill": (72.0, (0.54, 0.74, 1.0)),
        "lamp_energy": 95.0,
    },
    {
        "id": "var-2",
        "title": "Var 2: Kai Tak Modern Bowl · Oak Desk Riser & Mini Monitor",
        "subtitle": "Sweeping curved LED roof ring + harbour glow · Full-width oak riser · Slim twin-rod lamp · Deck + speaker",
        "stadium": "kaitak_modern",
        "desk_style": "oak_riser",
        "lamp_style": "slim_architectural",
        "audio_style": "turntable_plus_speaker",
        "rain_density": 0.42,
        "sky_top": (0.016, 0.016, 0.048),
        "sky_horizon": (0.075, 0.095, 0.21),
        "stadium_spill": (92.0, (0.58, 0.72, 1.0)),
        "lamp_energy": 88.0,
    },
    {
        "id": "var-3",
        "title": "Var 3: Stamford Bridge Rainy Night · Hi-Fi Stack & Cockpit",
        "subtitle": "Steep wet bowl + floodlight haze cones + heavy rain · 22° wrap monitors · Antique bronze lamp · Hi-fi receiver deck",
        "stadium": "stamford_rain",
        "desk_style": "wide_cockpit",
        "lamp_style": "antique_bronze",
        "audio_style": "hifi_receiver_stack",
        "rain_density": 0.75,
        "sky_top": (0.008, 0.016, 0.036),
        "sky_horizon": (0.055, 0.110, 0.19),
        "stadium_spill": (105.0, (0.48, 0.74, 1.0)),
        "lamp_energy": 108.0,
    },
    {
        "id": "var-4",
        "title": "Var 4: Kai Tak Kick-Off Twilight · Elevated Center & Acrylic Deck",
        "subtitle": "Twin-ring bowl + warm hospitality tier + center circle · Elevated center shelf · Polished brass lamp · Dust-cover deck",
        "stadium": "kaitak_kickoff",
        "desk_style": "elevated_center",
        "lamp_style": "polished_curved",
        "audio_style": "acrylic_cover_deck",
        "rain_density": 0.25,
        "sky_top": (0.012, 0.022, 0.054),
        "sky_horizon": (0.068, 0.125, 0.23),
        "stadium_spill": (86.0, (0.56, 0.78, 1.0)),
        "lamp_energy": 92.0,
    },
]


def make_rain_glass_material(name, rain_density=0.25):
    """Translucent window glass with subtle diagonal rain streaks."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mix = nt.nodes.new("ShaderNodeMixShader")
    transp = nt.nodes.new("ShaderNodeBsdfTransparent")
    gloss = nt.nodes.new("ShaderNodeBsdfPrincipled")
    gloss.inputs["Base Color"].default_value = (0.72, 0.84, 0.96, 1.0)
    gloss.inputs["Roughness"].default_value = 0.08
    gloss.inputs["Emission Color"].default_value = (0.58, 0.74, 0.94, 1.0)
    gloss.inputs["Emission Strength"].default_value = 0.25 * rain_density

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Rotation"].default_value = (0.0, 0.0, math.radians(-14.0))
    mapping.inputs["Scale"].default_value = (42.0, 4.5, 1.0)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 2.6
    noise.inputs["Detail"].default_value = 4.0

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = max(0.50, 0.78 - 0.22 * rain_density)
    ramp.color_ramp.elements[0].color = (0.05, 0.05, 0.05, 1.0)
    ramp.color_ramp.elements[1].position = 0.96
    ramp.color_ramp.elements[1].color = (min(0.42, 0.14 + 0.28 * rain_density), 1.0, 1.0, 1.0)

    nt.links.new(tc.outputs["UV"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], mix.inputs["Fac"])
    nt.links.new(transp.outputs["BSDF"], mix.inputs[1])
    nt.links.new(gloss.outputs["BSDF"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return mat


def build_gate_b_materials(var_spec):
    return {
        # Finer, softer dark-oak veneer grain (refined from Gate A Var 1)
        "oak_dark": make_wood_material("Mat_Oak_Dark", (0.036, 0.021, 0.012), (0.056, 0.033, 0.018), roughness=0.44, scale=(1.0, 12.0, 1.0), bump=0.03),
        "oak_panel": make_wood_material("Mat_Oak_Panel", (0.050, 0.030, 0.016), (0.078, 0.047, 0.026), roughness=0.48, scale=(1.0, 11.0, 1.0), bump=0.03),
        "oak_trim": make_wood_material("Mat_Oak_Trim", (0.028, 0.016, 0.009), (0.046, 0.026, 0.014), roughness=0.40, scale=(1.0, 10.0, 1.0), bump=0.025),
        "oak_desk": make_wood_material("Mat_Oak_Desk", (0.060, 0.036, 0.019), (0.102, 0.062, 0.034), roughness=0.32, scale=(1.2, 8.0, 1.2), bump=0.03),
        "walnut": make_wood_material("Mat_Walnut", (0.048, 0.024, 0.012), (0.088, 0.046, 0.022), roughness=0.34, scale=(2.0, 9.0, 2.0), bump=0.03),
        "floor_wood": make_floor_material("Mat_Floor_Wood"),
        "ceiling": make_plaster_material("Mat_Ceiling", (0.028, 0.025, 0.023), roughness=0.90),
        "rug": make_plaster_material("Mat_Rug", (0.085, 0.045, 0.035), roughness=0.94, bump_strength=0.14),
        "rug_border": make_plaster_material("Mat_Rug_Border", (0.038, 0.026, 0.020), roughness=0.92, bump_strength=0.10),
        "metal_dark": make_simple_material("Mat_Metal_Dark", (0.028, 0.029, 0.034), roughness=0.28, metallic=0.84),
        "aluminum": make_simple_material("Mat_Aluminum", (0.62, 0.64, 0.66), roughness=0.22, metallic=0.92),
        "vinyl_black": make_simple_material("Mat_Vinyl", (0.012, 0.012, 0.014), roughness=0.16, metallic=0.15, coat=0.6),
        "vinyl_label": make_simple_material("Mat_Vinyl_Label", (0.72, 0.34, 0.18), roughness=0.45),
        "brass": make_simple_material("Mat_Brass", (0.70, 0.52, 0.22), roughness=0.22, metallic=0.92),
        "bronze": make_simple_material("Mat_Bronze", (0.28, 0.20, 0.12), roughness=0.32, metallic=0.88),
        "leather": make_plaster_material("Mat_Leather", (0.048, 0.026, 0.017), roughness=0.42, bump_strength=0.05),
        "ceramic_mug": make_simple_material("Mat_Ceramic", (0.12, 0.11, 0.10), roughness=0.22, coat=0.5),
        "paper_cream": make_simple_material("Mat_Paper", (0.74, 0.70, 0.62), roughness=0.78),
        "acrylic": make_simple_material("Mat_Acrylic", (0.14, 0.15, 0.17), roughness=0.06, alpha=0.26, coat=0.8),
        "lamp_emerald": make_simple_material(
            "Mat_Lamp_Emerald",
            (0.025, 0.24, 0.12),
            roughness=0.12,
            emission=(0.06, 0.48, 0.24),
            emission_strength=2.8,
            coat=0.85,
        ),
        "lamp_bulb": make_simple_material(
            "Mat_Lamp_Bulb",
            (1.0, 0.88, 0.62),
            roughness=0.1,
            emission=(1.0, 0.78, 0.42),
            emission_strength=6.5,
        ),
        "lamp_glow": make_simple_material(
            "Mat_Lamp_Glow",
            (1.0, 0.72, 0.34),
            roughness=0.9,
            emission=(1.0, 0.72, 0.32),
            emission_strength=0.28,
            alpha=0.10,
        ),
        "screen_left": make_monitor_material("Mat_Screen_Left", (0.016, 0.032, 0.046), (0.07, 0.24, 0.32), strength=1.15),
        "screen_center": make_monitor_material("Mat_Screen_Center", (0.022, 0.020, 0.024), (0.28, 0.16, 0.10), strength=1.05),
        "screen_right": make_monitor_material("Mat_Screen_Right", (0.014, 0.040, 0.026), (0.07, 0.30, 0.16), strength=1.15),
        "stadium_sky": make_stadium_sky_material("Mat_Stadium_Plate", var_spec["sky_top"], var_spec["sky_horizon"]),
        "stadium_stand": make_simple_material("Mat_Stadium_Stand", (0.016, 0.022, 0.034), roughness=0.72),
        "stadium_truss": make_simple_material("Mat_Stadium_Truss", (0.14, 0.16, 0.20), roughness=0.45, metallic=0.65),
        "stadium_tier_cool": make_simple_material(
            "Mat_Stadium_Tier_Cool",
            (0.10, 0.16, 0.24),
            roughness=0.45,
            emission=(0.24, 0.38, 0.62),
            emission_strength=1.25,
        ),
        "stadium_tier_warm": make_simple_material(
            "Mat_Stadium_Tier_Warm",
            (0.28, 0.20, 0.12),
            roughness=0.45,
            emission=(0.85, 0.56, 0.26),
            emission_strength=1.40,
        ),
        "stadium_pitch": make_simple_material(
            "Mat_Stadium_Pitch",
            (0.03, 0.24, 0.09),
            roughness=0.5,
            emission=(0.08, 0.44, 0.16),
            emission_strength=1.55,
        ),
        "pitch_line": make_simple_material(
            "Mat_Pitch_Line",
            (0.92, 0.96, 0.92),
            roughness=0.3,
            emission=(0.88, 0.95, 0.88),
            emission_strength=2.2,
        ),
        "floodlight": make_simple_material(
            "Mat_Floodlight",
            (0.94, 0.97, 1.0),
            roughness=0.1,
            emission=(0.90, 0.95, 1.0),
            emission_strength=18.0,
        ),
        "floodlight_cone": make_simple_material(
            "Mat_Floodlight_Cone",
            (0.70, 0.84, 1.0),
            roughness=0.9,
            emission=(0.65, 0.82, 1.0),
            emission_strength=0.45,
            alpha=0.14,
        ),
        "glass": make_rain_glass_material("Mat_Window_Glass", var_spec["rain_density"]),
        "audio_led": make_simple_material(
            "Mat_Audio_LED",
            (0.96, 0.48, 0.22),
            roughness=0.2,
            emission=(1.0, 0.50, 0.22),
            emission_strength=3.8,
        ),
        "tuner_dial": make_simple_material(
            "Mat_Tuner_Dial",
            (0.92, 0.64, 0.28),
            roughness=0.25,
            emission=(0.96, 0.62, 0.24),
            emission_strength=2.2,
        ),
        "speaker_grille": make_plaster_material("Mat_Speaker_Grille", (0.055, 0.048, 0.042), roughness=0.92, bump_strength=0.16),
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
# Approved Var 1 Room Shell + Front-Flanking Jerseys + Left-Wall Career Board
# ---------------------------------------------------------------------------
def build_approved_var1_shell(mats):
    w, d, h = config.ROOM_WIDTH, config.ROOM_DEPTH, 2.95
    z_back = -d / 2.0
    win_w = 2.46
    win_y_bot, win_y_top = 0.82, 2.58
    win_h = win_y_top - win_y_bot
    win_y_mid = (win_y_bot + win_y_top) / 2.0
    side_w = (w - win_w) / 2.0

    # Floor & Study Rug
    add_box("Room_Floor", (0.0, -0.05, 0.0), (w + 0.3, 0.1, d + 0.3), mats["floor_wood"])
    add_box("Study_Rug_Border", (0.0, 0.006, -0.45), (3.40, 0.012, 2.65), mats["rug_border"], bevel=0.003)
    add_box("Study_Rug", (0.0, 0.011, -0.45), (3.08, 0.012, 2.34), mats["rug"], bevel=0.003)
    add_box("Room_Ceiling", (0.0, h + 0.05, 0.0), (w + 0.3, 0.1, d + 0.3), mats["ceiling"])

    # Walls
    add_box("Wall_Left", (-w / 2 - 0.05, h / 2, 0.0), (0.1, h, d + 0.2), mats["oak_panel"])
    add_box("Wall_Right", (w / 2 + 0.05, h / 2, 0.0), (0.1, h, d + 0.2), mats["oak_panel"])
    add_box("Wall_Front", (0.0, h / 2, d / 2 + 0.05), (w + 0.2, h, 0.1), mats["oak_panel"])
    add_box("Wall_Back_Left", (-w / 2 + side_w / 2, h / 2, z_back - 0.05), (side_w, h, 0.1), mats["oak_panel"])
    add_box("Wall_Back_Right", (w / 2 - side_w / 2, h / 2, z_back - 0.05), (side_w, h, 0.1), mats["oak_panel"])
    add_box("Wall_Back_Bottom", (0.0, win_y_bot / 2, z_back - 0.05), (win_w, win_y_bot, 0.1), mats["oak_panel"])
    add_box("Wall_Back_Top", (0.0, win_y_top + (h - win_y_top) / 2, z_back - 0.05), (win_w, h - win_y_top, 0.1), mats["oak_panel"])

    # Baseboards, Crown, Chair Rails & Recessed Oak Paneling (Var 1 Classic Symmetry)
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
    build_recessed_panel_strip("Panel_Back_L_Lo", "Z", z_back, -w / 2 + 0.06, -win_w / 2 - 0.08, 0.14, 0.86, 2, mats, +1)
    build_recessed_panel_strip("Panel_Back_R_Lo", "Z", z_back, win_w / 2 + 0.08, w / 2 - 0.06, 0.14, 0.86, 2, mats, +1)

    for bz in (-1.55, -0.35, 0.85):
        add_box(f"Ceiling_Beam_{bz:.2f}", (0.0, h - 0.07, bz), (w, 0.14, 0.16), mats["oak_trim"], bevel=0.006)
    for bx in (-1.35, 1.35):
        add_box(f"Ceiling_CrossBeam_{bx:.2f}", (bx, h - 0.06, -0.35), (0.14, 0.12, d), mats["oak_trim"], bevel=0.006)

    # Classic 3-Bay Oak Window Frame & Mullions
    add_box("Window_Sill", (0.0, win_y_bot, z_back + 0.06), (win_w + 0.18, 0.065, 0.17), mats["oak_trim"], bevel=0.006)
    add_box("Window_Header", (0.0, win_y_top + 0.03, z_back + 0.04), (win_w + 0.18, 0.08, 0.12), mats["oak_trim"], bevel=0.006)
    bay_w = win_w / 3.0
    for i in range(4):
        mx = -win_w / 2 + i * bay_w
        mw = 0.065 if (i == 0 or i == 3) else 0.048
        add_box(f"Window_Mullion_{i}", (mx, win_y_mid, z_back + 0.01), (mw, win_h, 0.09), mats["oak_trim"], bevel=0.004)
    add_box("Window_Transom", (0.0, win_y_top - 0.34, z_back + 0.01), (win_w, 0.036, 0.07), mats["oak_trim"], bevel=0.003)

    add_plane("Window_Glass", (0.0, win_y_mid, z_back - 0.02), win_w, win_h, "+Z", mats["glass"])
    add_plane("Window_Stadium_Plate", (0.0, win_y_mid + 0.05, z_back - 1.10), win_w + 2.0, win_h + 1.4, "+Z", mats["stadium_sky"])


def build_front_jerseys_and_left_career(mats):
    # 1. Symmetrical Front-Wall Jerseys flanking BOTH sides of the window (z = -2.23)
    jz = -2.23
    slot_coords = [
        (-1.98, 2.00, jz),  # 01 Chelsea FC (Left Top)
        (1.98, 2.00, jz),   # 02 Japan (Right Top)
        (-1.98, 1.24, jz),  # 03 Hong Kong (Left Bottom)
        (1.98, 1.24, jz),   # 04 SK Sturm Graz (Right Bottom)
        (-1.98, 0.56, jz),  # 05 Expandable (hidden)
        (1.98, 0.56, jz),   # 06 Expandable (hidden)
    ]
    canvas_mats = [
        mats["jersey_chelsea"],
        mats["jersey_japan"],
        mats["jersey_hk"],
        mats["jersey_sturm"],
        mats["jersey_empty"],
        mats["jersey_empty"],
    ]
    for idx, (sx, sy, sz) in enumerate(slot_coords, start=1):
        slot_empty = bpy.data.objects.new(f"Jersey_Slot_{idx:02d}", None)
        bpy.context.collection.objects.link(slot_empty)
        slot_empty.location = config.three_to_blender((sx, sy, sz))

        frame = add_box(f"Jersey_Frame_{idx:02d}", (sx, sy, sz), (0.56, 0.66, 0.055), mats["oak_trim"], bevel=0.005)
        frame.parent = slot_empty
        frame.matrix_parent_inverse = slot_empty.matrix_world.inverted()

        canvas = add_plane(f"Jersey_Canvas_{idx:02d}", (sx, sy, sz + 0.032), 0.46, 0.56, "+Z", canvas_mats[idx - 1])
        canvas.parent = slot_empty
        canvas.matrix_parent_inverse = slot_empty.matrix_world.inverted()

        if idx > 4:
            frame.hide_render = True
            canvas.hide_render = True

    # Symmetrical Brass Picture Lights over Left & Right Jersey Columns
    for lx in (-1.98, 1.98):
        add_box(f"Jersey_PictureLight_{lx:.2f}", (lx, 2.42, jz + 0.11), (0.38, 0.028, 0.042), mats["brass"], bevel=0.003)

    # Joined single Hitbox_Jerseys covering both left & right front flanks
    hb_l = add_box("Hitbox_Jerseys", (-1.98, 1.62, jz + 0.08), (0.76, 1.56, 0.24), mats["hitbox"], hide_render=True)
    hb_r = add_box("Hitbox_Jerseys_R", (1.98, 1.62, jz + 0.08), (0.76, 1.56, 0.24), mats["hitbox"], hide_render=True)
    bpy.ops.object.select_all(action="DESELECT")
    hb_l.select_set(True)
    hb_r.select_set(True)
    bpy.context.view_layer.objects.active = hb_l
    bpy.ops.object.join()

    # 2. Career Board moved to the LEFT wall (x = -2.63, facing +X)
    cx, cy, cz = -2.63, 1.58, -0.65
    add_box("Career_Board_Frame", (cx, cy, cz), (0.055, 1.24, 1.08), mats["oak_trim"], bevel=0.006)
    add_box("Career_Board_Backing", (cx + 0.024, cy, cz), (0.02, 1.14, 0.98), mats["board_bg"])
    add_box("Career_PictureLight", (cx + 0.11, cy + 0.68, cz), (0.042, 0.028, 0.42), mats["brass"], bevel=0.004)
    cards = [
        (cz - 0.22, cy + 0.28, 0.36, 0.25),
        (cz + 0.22, cy + 0.26, 0.36, 0.28),
        (cz - 0.18, cy - 0.06, 0.40, 0.26),
        (cz + 0.22, cy - 0.12, 0.34, 0.24),
        (cz, cy - 0.40, 0.68, 0.16),
    ]
    for idx, (pz, py, pw, ph) in enumerate(cards, start=1):
        add_box(f"Career_Card_{idx:02d}", (cx + 0.039, py, pz), (0.008, ph, pw), mats["board_card"], bevel=0.001)

    add_box("Hitbox_Career", (cx + 0.08, cy, cz), (0.24, 1.36, 1.22), mats["hitbox"], hide_render=True)


# ---------------------------------------------------------------------------
# Gate B Stadium Vistas (Stamford Bridge vs Kai Tak Stadium)
# ---------------------------------------------------------------------------
def build_stadium_vista(mats, style):
    st_z = -2.30 - 0.96  # Behind window glass, in front of sky plate (-3.40)

    # Glowing emerald pitch base
    add_box("Stadium_Pitch_Glow", (0.0, 0.94, st_z + 0.06), (3.40, 0.34, 0.04), mats["stadium_pitch"])
    # Crisp white pitch markings
    add_box("Stadium_Touchline", (0.0, 1.02, st_z + 0.085), (3.10, 0.014, 0.01), mats["pitch_line"])
    add_box("Stadium_Halfway", (0.0, 0.92, st_z + 0.085), (0.016, 0.22, 0.01), mats["pitch_line"])

    if style == "stamford_classic":
        # Steep two-tier Stamford Bridge stands + white steel cantilever truss + 4x3 floodlight stanchions
        add_box("SB_Lower_Tier", (0.0, 1.26, st_z + 0.08), (3.30, 0.34, 0.06), mats["stadium_stand"])
        add_box("SB_Tier_Fascia", (0.0, 1.43, st_z + 0.11), (3.10, 0.042, 0.02), mats["stadium_tier_cool"])
        add_box("SB_Upper_Tier_L", (-0.98, 1.70, st_z + 0.09), (1.30, 0.48, 0.06), mats["stadium_stand"])
        add_box("SB_Upper_Tier_R", (0.98, 1.70, st_z + 0.09), (1.30, 0.48, 0.06), mats["stadium_stand"])
        add_box("SB_Upper_Tier_Mid", (0.0, 1.62, st_z + 0.07), (1.10, 0.32, 0.05), mats["stadium_stand"])
        # Cantilever steel roof truss + ribs
        add_box("SB_Roof_Main", (0.0, 1.98, st_z + 0.12), (3.20, 0.055, 0.08), mats["stadium_truss"])
        for rx in (-1.2, -0.8, -0.4, 0.0, 0.4, 0.8, 1.2):
            add_box(f"SB_Truss_Rib_{rx:.1f}", (rx, 1.92, st_z + 0.12), (0.022, 0.12, 0.04), mats["stadium_truss"])
        # High corner floodlight stanchions with 4x3 glowing lamp grid
        for side, fx in (("L", -0.92), ("R", 0.92)):
            add_box(f"SB_Pylon_{side}", (fx, 2.02, st_z + 0.13), (0.048, 0.62, 0.048), mats["metal_dark"])
            add_box(f"SB_Bank_Frame_{side}", (fx, 2.26, st_z + 0.14), (0.42, 0.16, 0.03), mats["metal_dark"])
            for c in range(4):
                for r in range(2):
                    lx = fx - 0.135 + c * 0.09
                    ly = 2.22 + r * 0.07
                    add_box(f"SB_Lamp_{side}_{c}_{r}", (lx, ly, st_z + 0.16), (0.062, 0.042, 0.015), mats["floodlight"])

    elif style == "kaitak_modern":
        # Sweeping curved Kai Tak Stadium bowl + continuous LED inner roof ring
        add_box("KT_Lower_Bowl", (0.0, 1.24, st_z + 0.08), (3.40, 0.32, 0.06), mats["stadium_stand"])
        add_box("KT_Mid_Ribbon", (0.0, 1.40, st_z + 0.11), (3.20, 0.035, 0.02), mats["stadium_tier_cool"])
        add_box("KT_Upper_Bowl", (0.0, 1.62, st_z + 0.08), (3.40, 0.40, 0.06), mats["stadium_stand"])
        # Arched sweeping roof segments
        n_seg = 9
        for i in range(n_seg):
            t = -1.0 + 2.0 * (i / (n_seg - 1))
            ax = t * 1.45
            ay = 2.16 - 0.24 * (t * t)
            slope_deg = -math.degrees(math.atan(0.48 * t / 1.45))
            add_box(f"KT_Roof_Seg_{i}", (ax, ay, st_z + 0.12), (0.42, 0.09, 0.09), mats["stadium_truss"], rot_z_deg=slope_deg)
            add_box(f"KT_LED_Seg_{i}", (ax, ay - 0.055, st_z + 0.15), (0.38, 0.024, 0.02), mats["floodlight"], rot_z_deg=slope_deg)

    elif style == "stamford_rain":
        # Closer monumental wet Stamford Bridge + warm concourse + angled floodlight haze cones
        add_box("SBR_Lower_Tier", (0.0, 1.30, st_z + 0.08), (3.30, 0.40, 0.06), mats["stadium_stand"])
        add_box("SBR_Concourse_Warm", (0.0, 1.50, st_z + 0.11), (3.10, 0.055, 0.02), mats["stadium_tier_warm"])
        add_box("SBR_Upper_Tier", (0.0, 1.78, st_z + 0.09), (3.30, 0.48, 0.06), mats["stadium_stand"])
        add_box("SBR_Roof_Canopy", (0.0, 2.06, st_z + 0.12), (3.30, 0.075, 0.08), mats["metal_dark"])
        for side, fx in (("L", -0.84), ("R", 0.84)):
            add_box(f"SBR_Bank_{side}", (fx, 2.22, st_z + 0.15), (0.46, 0.12, 0.025), mats["floodlight"])
            # Soft angled atmospheric light cone
            cone_yaw = 14.0 if side == "L" else -14.0
            add_plane(f"SBR_Haze_{side}", (fx * 0.72, 1.62, st_z + 0.18), 0.72, 1.15, "+Z", mats["floodlight_cone"], yaw_deg=cone_yaw)

    elif style == "kaitak_kickoff":
        # Kai Tak Kick-Off: sweeping twin-ring bowl + warm hospitality strip + center-circle pitch markings
        add_box("KTK_Lower_Bowl", (0.0, 1.24, st_z + 0.08), (3.40, 0.30, 0.06), mats["stadium_stand"])
        add_box("KTK_Hosp_Warm", (0.0, 1.40, st_z + 0.11), (3.10, 0.042, 0.02), mats["stadium_tier_warm"])
        add_box("KTK_Upper_Bowl", (0.0, 1.66, st_z + 0.09), (3.40, 0.44, 0.06), mats["stadium_stand"])
        # Twin sweeping roof arc with continuous cool floodlight strip
        n_seg = 9
        for i in range(n_seg):
            t = -1.0 + 2.0 * (i / (n_seg - 1))
            ax = t * 1.48
            ay = 2.24 - 0.20 * (t * t)
            slope_deg = -math.degrees(math.atan(0.40 * t / 1.48))
            add_box(f"KTK_Roof_{i}", (ax, ay, st_z + 0.12), (0.42, 0.075, 0.08), mats["stadium_truss"], rot_z_deg=slope_deg)
            add_box(f"KTK_LED_{i}", (ax, ay - 0.052, st_z + 0.15), (0.36, 0.026, 0.02), mats["floodlight"], rot_z_deg=slope_deg)
        # Pitch center-circle arc detail
        for a in range(-3, 4):
            ang = a * 0.28
            add_box(f"KTK_Circle_{a}", (math.sin(ang) * 0.28, 0.90 + math.cos(ang) * 0.08, st_z + 0.085), (0.08, 0.012, 0.01), mats["pitch_line"])


# ---------------------------------------------------------------------------
# Gate B High-Craft Workstation, Banker's Lamp & Turntable Props
# ---------------------------------------------------------------------------
def build_bankers_lamp(mats, style, desk_y, desk_z):
    lx, lz = -0.94, desk_z - 0.04
    metal = mats["bronze"] if style == "antique_bronze" else mats["brass"]

    if style in ("classic_curved", "antique_bronze", "polished_curved"):
        # Stepped turned brass/bronze base + curved yoke + half-cylinder emerald hood + inner bulb
        add_cylinder("Lamp_Base_Lo", (lx, desk_y + 0.036, lz), 0.088, 0.018, metal, vertices=36)
        add_cylinder("Lamp_Base_Hi", (lx, desk_y + 0.050, lz), 0.062, 0.016, metal, vertices=36)
        add_cylinder("Lamp_Stem", (lx, desk_y + 0.20, lz), 0.011, 0.29, metal, vertices=24)
        # Horizontal curved emerald glass shade (cylinder rotated along X)
        shade_y = desk_y + 0.355
        add_cylinder(
            "Lamp_Shade",
            (lx, shade_y, lz + 0.025),
            0.062,
            0.24,
            mats["lamp_emerald"],
            vertices=28,
            rot_euler=(0.0, math.radians(90.0), math.radians(14.0)),
        )
        # Brass end-caps & pull chain
        add_cylinder("Lamp_Cap_L", (lx - 0.12, shade_y, lz + 0.054), 0.018, 0.012, metal, rot_euler=(0.0, math.radians(90.0), math.radians(14.0)))
        add_cylinder("Lamp_Cap_R", (lx + 0.12, shade_y, lz - 0.004), 0.018, 0.012, metal, rot_euler=(0.0, math.radians(90.0), math.radians(14.0)))
        add_cylinder("Lamp_PullChain", (lx + 0.05, shade_y - 0.085, lz + 0.04), 0.003, 0.11, metal, vertices=12)
        add_cylinder("Lamp_Bulb", (lx, shade_y - 0.032, lz + 0.025), 0.020, 0.09, mats["lamp_bulb"], rot_euler=(0.0, math.radians(90.0), math.radians(14.0)))
    else:
        # Slim architectural twin-rod brass + wide emerald hood
        add_box("Lamp_Base", (lx, desk_y + 0.038, lz), (0.17, 0.022, 0.11), metal, rot_z_deg=12, bevel=0.004)
        add_cylinder("Lamp_Stem_L", (lx - 0.04, desk_y + 0.21, lz - 0.01), 0.007, 0.32, metal)
        add_cylinder("Lamp_Stem_R", (lx + 0.04, desk_y + 0.21, lz - 0.03), 0.007, 0.32, metal)
        add_box("Lamp_Shade", (lx, desk_y + 0.375, lz + 0.02), (0.30, 0.052, 0.10), mats["lamp_emerald"], rot_z_deg=12, bevel=0.016)
        add_box("Lamp_Bulb", (lx, desk_y + 0.348, lz + 0.02), (0.24, 0.014, 0.05), mats["lamp_bulb"], rot_z_deg=12)

    add_plane("Lamp_Glow_Pool", (lx + 0.05, desk_y + 0.031, lz + 0.08), 0.56, 0.48, "+Y", mats["lamp_glow"])
    add_box("Lamp_Hitbox", (lx, desk_y + 0.22, lz), (0.34, 0.44, 0.28), mats["hitbox"], hide_render=True)


def build_audio_prop(mats, style, desk_y, desk_z):
    ax, az = 0.94, desk_z + 0.02
    base_y = desk_y + 0.030

    if style == "hifi_receiver_stack":
        # Retro walnut hi-fi receiver underneath + backlit amber tuner dial
        add_box("Audio_Receiver_Body", (ax, base_y + 0.055, az), (0.38, 0.10, 0.30), mats["walnut"], rot_z_deg=-10, bevel=0.005)
        add_box("Audio_Tuner_Dial", (ax - 0.03, base_y + 0.062, az + 0.148), (0.20, 0.036, 0.012), mats["tuner_dial"], rot_z_deg=-10)
        add_cylinder("Audio_Knob_1", (ax + 0.12, base_y + 0.055, az + 0.148), 0.016, 0.018, mats["aluminum"], rot_euler=(math.radians(90.0), 0.0, math.radians(-10.0)))
        deck_y = base_y + 0.110
    else:
        deck_y = base_y

    # Walnut turntable plinth + aluminum platter + black vinyl LP + clay label + tonearm
    add_box("Audio_Turntable_Body", (ax, deck_y + 0.036, az), (0.36, 0.068, 0.29), mats["walnut"], rot_z_deg=-10, bevel=0.005)
    platter_y = deck_y + 0.076
    add_cylinder("Audio_Turntable_Platter", (ax - 0.035, platter_y, az), 0.118, 0.012, mats["aluminum"], vertices=40)
    add_cylinder("Audio_Vinyl_LP", (ax - 0.035, platter_y + 0.008, az), 0.112, 0.004, mats["vinyl_black"], vertices=40)
    add_cylinder("Audio_Vinyl_Label", (ax - 0.035, platter_y + 0.011, az), 0.038, 0.002, mats["vinyl_label"], vertices=32)
    add_cylinder("Audio_Spindle", (ax - 0.035, platter_y + 0.018, az), 0.004, 0.016, mats["aluminum"])

    # Tonearm assembly
    add_cylinder("Audio_Tonearm_Base", (ax + 0.115, deck_y + 0.082, az - 0.075), 0.022, 0.022, mats["brass"])
    add_box("Audio_Tonearm_Rod", (ax + 0.095, deck_y + 0.096, az + 0.005), (0.008, 0.008, 0.18), mats["brass"], rot_z_deg=12)

    # Glowing amber power LED
    add_box("Audio_Speaker_LED", (ax + 0.12, deck_y + 0.042, az + 0.146), (0.022, 0.012, 0.012), mats["audio_led"], rot_z_deg=-10)

    if style == "turntable_plus_speaker":
        # Compact angled bookshelf speaker tucked just behind-right
        sx, sz = ax + 0.10, az - 0.23
        add_box("Audio_MiniSpeaker_Body", (sx, base_y + 0.11, sz), (0.15, 0.22, 0.15), mats["walnut"], rot_z_deg=-22, bevel=0.005)
        add_box("Audio_MiniSpeaker_Grille", (sx - 0.02, base_y + 0.11, sz + 0.072), (0.12, 0.18, 0.012), mats["speaker_grille"], rot_z_deg=-22)
    elif style == "acrylic_cover_deck":
        # Smoked acrylic dust cover propped slightly open at rear
        add_box("Audio_DustCover", (ax, deck_y + 0.135, az - 0.07), (0.35, 0.008, 0.27), mats["acrylic"], rot_z_deg=-10)

    add_box("Audio_Speaker_Hitbox", (ax, desk_y + 0.15, az), (0.44, 0.30, 0.38), mats["hitbox"], hide_render=True)


def build_gate_b_workstation(mats, var_spec):
    desk_z = -1.45
    desk_y = 0.76
    dstyle = var_spec["desk_style"]

    # Desk tabletop + beveled apron + paneled pedestals + brass drawer pulls (NO CHAIR!)
    add_box("Desk_Top", (0.0, desk_y, desk_z), (2.34, 0.055, 0.88), mats["oak_desk"], bevel=0.008)
    add_box("Desk_Apron", (0.0, desk_y - 0.055, desk_z - 0.28), (1.92, 0.07, 0.05), mats["oak_dark"])
    add_box("Desk_Pedestal_L", (-0.92, desk_y / 2 - 0.02, desk_z), (0.42, desk_y - 0.04, 0.76), mats["oak_dark"], bevel=0.006)
    add_box("Desk_Pedestal_R", (0.92, desk_y / 2 - 0.02, desk_z), (0.42, desk_y - 0.04, 0.76), mats["oak_dark"], bevel=0.006)
    for px in (-0.92, 0.92):
        for dy in (0.20, 0.42, 0.60):
            add_box(f"Desk_Drawer_{px:.2f}_{dy:.2f}", (px, dy, desk_z + 0.385), (0.36, 0.16, 0.018), mats["oak_panel"], bevel=0.004)
            add_box(f"Desk_Pull_{px:.2f}_{dy:.2f}", (px, dy, desk_z + 0.402), (0.09, 0.014, 0.016), mats["brass"], bevel=0.002)

    # Optional Oak Desk Shelf Riser
    riser_h = 0.0
    if dstyle == "oak_riser":
        riser_h = 0.095
        add_box("Desk_Riser_Top", (0.0, desk_y + 0.115, desk_z - 0.20), (1.42, 0.024, 0.24), mats["oak_desk"], bevel=0.004)
        for rx in (-0.62, 0.62):
            add_box(f"Desk_Riser_Leg_{rx:.2f}", (rx, desk_y + 0.068, desk_z - 0.20), (0.022, 0.082, 0.21), mats["brass"])
    elif dstyle == "elevated_center":
        riser_h = 0.075
        add_box("Desk_CenterShelf", (0.0, desk_y + 0.098, desk_z - 0.22), (0.66, 0.022, 0.22), mats["oak_desk"], bevel=0.004)
        for rx in (-0.28, 0.28):
            add_box(f"Desk_CShelf_Leg_{rx:.2f}", (rx, desk_y + 0.060, desk_z - 0.22), (0.020, 0.064, 0.19), mats["metal_dark"])

    # Leather Desk Mat, Mechanical Keyboard, Wireless Mouse, Ceramic Mug & Notebook
    add_box("Desk_Mat", (0.0, desk_y + 0.030, desk_z + 0.16), (0.90, 0.006, 0.36), mats["leather"], bevel=0.002)
    add_box("Desk_Keyboard", (0.0, desk_y + 0.042, desk_z + 0.16), (0.36, 0.018, 0.13), mats["metal_dark"], bevel=0.004)
    add_box("Desk_Keycaps", (0.0, desk_y + 0.053, desk_z + 0.16), (0.34, 0.008, 0.11), mats["oak_trim"], bevel=0.002)
    add_box("Desk_Mouse", (0.27, desk_y + 0.040, desk_z + 0.18), (0.065, 0.024, 0.11), mats["metal_dark"], bevel=0.008)

    # Ceramic coffee mug on coaster (left-front) + leather notebook & brass pen (right-front)
    add_cylinder("Desk_Coaster", (-0.54, desk_y + 0.031, desk_z + 0.22), 0.052, 0.005, mats["leather"])
    add_cylinder("Desk_Mug", (-0.54, desk_y + 0.078, desk_z + 0.22), 0.038, 0.092, mats["ceramic_mug"], vertices=28)
    add_box("Desk_Notebook", (0.56, desk_y + 0.038, desk_z + 0.22), (0.16, 0.016, 0.22), mats["leather"], rot_z_deg=-12, bevel=0.003)
    add_box("Desk_Notebook_Pages", (0.56, desk_y + 0.038, desk_z + 0.22), (0.15, 0.012, 0.21), mats["paper_cream"], rot_z_deg=-12)
    add_cylinder("Desk_Pen", (0.58, desk_y + 0.052, desk_z + 0.22), 0.005, 0.15, mats["brass"], rot_euler=(math.radians(90.0), 0.0, math.radians(-22.0)))

    # Triple Monitors (Screen_Left, Screen_Center, Screen_Right)
    wing_yaw = 22.0 if dstyle == "wide_cockpit" else (15.0 if dstyle == "oak_riser" else 18.0)
    mon_y = desk_y + 0.35 + (0.04 if dstyle == "oak_riser" else 0.0)
    center_extra_y = 0.045 if dstyle == "elevated_center" else 0.02
    center_w, center_h = (0.62, 0.36) if dstyle == "elevated_center" else (0.58, 0.34)
    monitors = [
        ("Screen_Left", (-0.57, mon_y, desk_z - 0.13), 0.48, 0.29, wing_yaw, mats["screen_left"]),
        ("Screen_Center", (0.0, mon_y + center_extra_y, desk_z - 0.22), center_w, center_h, 0.0, mats["screen_center"]),
        ("Screen_Right", (0.57, mon_y, desk_z - 0.13), 0.48, 0.29, -wing_yaw, mats["screen_right"]),
    ]
    for screen_name, pos, w_m, h_m, yaw, screen_mat in monitors:
        bezel_name = screen_name.replace("Screen_", "Monitor_Bezel_")
        add_box(bezel_name, pos, (w_m + 0.028, h_m + 0.028, 0.024), mats["metal_dark"], rot_z_deg=yaw, bevel=0.004)
        stand_name = screen_name.replace("Screen_", "Monitor_Stand_")
        stand_bot = desk_y + (riser_h if (dstyle == "oak_riser" or (dstyle == "elevated_center" and screen_name == "Screen_Center")) else 0.025)
        stand_h = max(0.12, (pos[1] - h_m / 2) - stand_bot + 0.08)
        add_box(stand_name, (pos[0], stand_bot + stand_h / 2, pos[2] - 0.02), (0.038, stand_h, 0.032), mats["metal_dark"], rot_z_deg=yaw, bevel=0.003)
        rad = math.radians(yaw)
        add_plane(
            screen_name,
            (pos[0] + math.sin(rad) * 0.015, pos[1], pos[2] + math.cos(rad) * 0.015),
            w_m,
            h_m,
            "+Z",
            screen_mat,
            yaw_deg=yaw,
        )

    build_bankers_lamp(mats, var_spec["lamp_style"], desk_y, desk_z)
    build_audio_prop(mats, var_spec["audio_style"], desk_y, desk_z)
    add_box("Hitbox_Workstation", (0.0, 1.04, desk_z), (2.36, 1.12, 0.96), mats["hitbox"], hide_render=True)


def build_gate_b_lighting(var_spec):
    world = bpy.data.worlds.new("Study_World")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.008, 0.012, 0.022, 1.0)
    bg.inputs["Strength"].default_value = 0.16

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

    # Warm Banker's Lamp pool
    add_light("Light_BankersLamp_Spot", "SPOT", (-0.92, 1.08, -1.46), var_spec["lamp_energy"], (1.0, 0.70, 0.30), spot_deg=92.0, spot_blend=0.55, target_three=(-0.72, 0.76, -1.36))
    add_light("Light_BankersLamp_Fill", "POINT", (-0.90, 1.02, -1.42), var_spec["lamp_energy"] * 0.22, (1.0, 0.70, 0.30))
    # Var 1 Warm Amber Overhead Key
    add_light("Light_Overhead_Warm", "AREA", (0.0, 2.80, -0.35), 86.0, (1.0, 0.77, 0.49), size=1.9, target_three=(0.0, 0.4, -0.8))
    # Stadium Floodlight Spill through Window
    spill_e, spill_c = var_spec["stadium_spill"]
    add_light("Light_Stadium_Spill", "AREA", (0.0, 1.82, -2.14), spill_e, spill_c, size=2.2, target_three=(0.0, 0.82, -0.25))
    # Symmetrical Picture Lights on Left & Right Front Jersey Columns
    add_light("Light_Jerseys_L", "SPOT", (-1.98, 2.40, -1.80), 40.0, (1.0, 0.82, 0.56), spot_deg=65.0, spot_blend=0.55, target_three=(-1.98, 1.56, -2.23))
    add_light("Light_Jerseys_R", "SPOT", (1.98, 2.40, -1.80), 40.0, (1.0, 0.82, 0.56), spot_deg=65.0, spot_blend=0.55, target_three=(1.98, 1.56, -2.23))
    # Left-Wall Career Board & Right-Wall Bookshelf Accents
    add_light("Light_Career_Left", "SPOT", (-1.95, 2.42, -0.65), 36.0, (1.0, 0.84, 0.60), spot_deg=62.0, spot_blend=0.55, target_three=(-2.62, 1.55, -0.65))
    add_light("Light_Bookshelf_Accent", "SPOT", (1.72, 2.45, -0.85), 38.0, (1.0, 0.80, 0.54), spot_deg=68.0, spot_blend=0.55, target_three=(2.48, 1.35, -0.85))


def render_gate_b(samples=24):
    out_dir = os.path.join(REPO_ROOT, "docs", "previews", "gate-b-desk-stadium")
    os.makedirs(out_dir, exist_ok=True)

    # Slightly closer hero angle so desk props + stadium vista + flanking jerseys read crisply
    cam_desk_hero = {
        "position": (0.0, 1.48, 1.72),
        "target": (0.0, 1.24, -1.45),
        "fov": 45.0,
    }
    cam_var1_overview = {
        "position": (0.0, 1.56, 2.08),
        "target": (0.0, 1.22, -1.40),
        "fov": 46.0,
    }

    for idx, var_spec in enumerate(GATE_B_VARIATIONS):
        clear_scene()
        mats = build_gate_b_materials(var_spec)
        build_approved_var1_shell(mats)
        build_stadium_vista(mats, var_spec["stadium"])
        build_gate_b_workstation(mats, var_spec)
        build_front_jerseys_and_left_career(mats)
        build_bookshelf(mats)
        build_gate_b_lighting(var_spec)

        configure_cycles(samples=samples, width=960, height=600)
        cam = configure_camera("Cam_GateB", cam_desk_hero)
        bpy.context.scene.camera = cam
        out_png = os.path.join(out_dir, f"{var_spec['id']}.png")
        bpy.context.scene.render.filepath = out_png
        print(f"[Gate B] Rendering {var_spec['id']} -> {out_png} (device={bpy.context.scene.cycles.device})")
        bpy.ops.render.render(write_still=True)

        # Also render one full Var 1 overview check on var-1 to confirm chair-free symmetry + flanking jerseys
        if idx == 0:
            cam_ov = configure_camera("Cam_Overview_Check", cam_var1_overview)
            bpy.context.scene.camera = cam_ov
            out_ov = os.path.join(out_dir, "var-1-overview.png")
            bpy.context.scene.render.filepath = out_ov
            print(f"[Gate B] Rendering Var 1 updated overview check -> {out_ov}")
            bpy.ops.render.render(write_still=True)

    print("Gate B renders complete:", out_dir)
