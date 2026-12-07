"""Bake the campaign station models. Run with Blender in background mode."""

import argparse
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector


def rgba(code):
    """Convert a Bahrain sRGB swatch to Blender's linear working space."""
    def linear(channel):
        return channel / 12.92 if channel <= 0.04045 else ((channel + 0.055) / 1.055) ** 2.4

    return tuple(linear(int(code[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)


def create_materials():
    colors = {
        "sand": ("c7b28f", .84), "paper": ("f3e5bf", .72), "cream": ("fff3d2", .53),
        "wood": ("b98255", .58), "red": ("ad5147", .34), "bright_red": ("d54835", .35),
        "blue": ("526e86", .39), "dark_blue": ("31506c", .41), "green": ("788c66", .47),
        "gold": ("e1aa54", .25), "asphalt": ("62615e", .87), "rubber": ("2c2d2b", .82),
        "glass": ("354f60", .20), "steel": ("aeb8bf", .29), "skin": ("e4ad76", .64),
    }
    for name, (color, roughness) in colors.items():
        material = bpy.data.materials.new(name)
        material.diffuse_color = rgba(color)
        material.use_nodes = True
        nodes = material.node_tree.nodes
        shader = nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = material.diffuse_color
        shader.inputs["Roughness"].default_value = roughness
        shader.inputs["Metallic"].default_value = {"gold": .62, "steel": .48}.get(name, 0)
        if name in {"wood", "asphalt", "sand"}:
            texture = nodes.new("ShaderNodeTexNoise")
            texture.inputs["Scale"].default_value = 110 if name != "wood" else 36
            coordinate = nodes.new("ShaderNodeTexCoord")
            material.node_tree.links.new(coordinate.outputs["Object"], texture.inputs["Vector"])
            bump = nodes.new("ShaderNodeBump")
            bump.inputs["Strength"].default_value = .18 if name == "asphalt" else .13
            bump.inputs["Distance"].default_value = .028
            material.node_tree.links.new(texture.outputs["Fac"], bump.inputs["Height"])
            material.node_tree.links.new(bump.outputs["Normal"], shader.inputs["Normal"])


def finish(obj, material, bevel=0):
    obj.data.materials.append(bpy.data.materials[material])
    if bevel:
        rounding = obj.modifiers.new("Rounded toy edges", "BEVEL")
        rounding.width = bevel
        rounding.segments = 3
        obj.modifiers.new("Weighted corner normals", "WEIGHTED_NORMAL")
    return obj


def box(location, dimensions, material, bevel=.035, angle=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.rotation_euler.z = angle
    return finish(obj, material, bevel)


def cylinder(location, radius, depth, material, axis="z", radius_top=None):
    if radius_top is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=radius, depth=depth, location=location)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=radius, radius2=radius_top,
                                        depth=depth, location=location)
    obj = bpy.context.object
    if axis == "y":
        obj.rotation_euler.x = math.pi / 2
    for polygon in obj.data.polygons:
        polygon.use_smooth = len(polygon.vertices) == 4
    return finish(obj, material, min(.018, radius / 5))


def ball(location, scales, material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=1, location=location)
    obj = bpy.context.object
    obj.scale = scales
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    return finish(obj, material)


def mesh(name, vertices, faces, material, thickness=0):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    if thickness:
        solid = obj.modifiers.new("Material thickness", "SOLIDIFY")
        solid.thickness = thickness
    return finish(obj, material)


def pavement(x=0, y=0, size=(5.95, 3.40)):
    box((x, y, .06), (*size, .12), "asphalt", .13)


def plinth(lip):
    box((0, 0, -.38), (6.75, 4.36, .44), "wood", .17)
    box((0, 0, -.187), (6.73, 4.34, .15), lip, .065)
    box((0, 0, -.086), (6.60, 4.23, .17), "sand", .11)


def car(x, y, z=.12, color="bright_red", angle=0, scale=1):
    """An exposed-wheel single seater with a tapered painted body and wings."""
    cosine, sine = math.cos(angle), math.sin(angle)

    def at(a, b, c):
        return (x + (a * cosine - b * sine) * scale, y + (a * sine + b * cosine) * scale, z + c * scale)

    def piece(a, b, c, dims, material, bevel=.03):
        return box(at(a, b, c), tuple(v * scale for v in dims), material, bevel * scale, angle)

    sections = [(-.98, .28, .30), (-.62, .38, .52), (-.13, .33, .39), (.53, .16, .28), (.98, .105, .21)]
    verts = [at(a, b, c) for a, width, top in sections for b, c in
             [(-width, .13), (width, .13), (width * .84, top), (-width * .84, top)]]
    faces = [(3, 2, 1, 0), (16, 17, 18, 19)]
    for i in range(len(sections) - 1):
        for j in range(4):
            k = i * 4
            faces.append((k + j, k + (j + 1) % 4, k + (j + 1) % 4 + 4, k + j + 4))
    hull = mesh("Tapered shell", verts, faces, color)
    rounding = hull.modifiers.new("Moulded shell", "BEVEL")
    rounding.width, rounding.segments = .034 * scale, 3
    hull.modifiers.new("Weighted corner normals", "WEIGHTED_NORMAL")
    piece(.41, 0, .286, (.55, .077, .012), "cream", .006)
    piece(-.65, 0, .53, (.30, .105, .021), "cream", .008)
    piece(-.20, 0, .415, (.36, .30, .045), "rubber")
    ball(at(-.22, 0, .491), tuple(v * scale for v in (.108, .108, .109)), "cream")
    piece(.88, 0, .13, (.29, 1.00, .057), color)
    piece(.93, 0, .17, (.20, .79, .027), "cream", .01)
    piece(-.84, 0, .45, (.12, .43, .22), color)
    piece(-1.0, 0, .58, (.27, .97, .060), color)
    for sign in (-1, 1):
        piece(-1.0, sign * .47, .55, (.29, .045, .15), color)
    for axle, radius in ((-.69, .245), (.61, .184)):
        piece(axle, 0, radius, (.10, 1.03, .08), "steel", .015)
        for side in (-1, 1):
            wheel = cylinder(at(axle, side * .47, radius), radius * scale, .216 * scale, "rubber", "y")
            hub = cylinder(at(axle, side * .585, radius), radius * .55 * scale, .019 * scale, "steel", "y")
            wheel.rotation_euler.z = hub.rotation_euler.z = angle


def tires(x, y, count=3):
    for i in range(count):
        bpy.ops.mesh.primitive_torus_add(major_segments=24, minor_segments=10, location=(x, y, .10 + i * .125),
                                         major_radius=.162, minor_radius=.053)
        finish(bpy.context.object, "rubber")


def cone(x, y):
    box((x, y, .146), (.295, .295, .054), "bright_red", .027)
    cylinder((x, y, .271), .124, .205, "bright_red", radius_top=.035)
    cylinder((x, y, .291), .082, .041, "cream", radius_top=.067)


def peg(x, y, suit="blue", skin="skin"):
    for side in (-1, 1):
        box((x + side * .10, y, .237), (.16, .218, .24), "dark_blue", .034)
        box((x + side * .215, y, .45), (.113, .146, .239), suit, .042)
    box((x, y, .44), (.34, .265, .27), suit, .048)
    box((x, y, .566), (.25, .020, .032), "cream", .009)
    ball((x, y, .675), (.129, .129, .133), skin)
    cylinder((x, y, .763), .137, .045, suit)
    box((x, y - .102, .753), (.22, .143, .024), suit, .016)


def checker(x, y, z, rows, cols, size, vertical=False):
    for row in range(rows):
        for col in range(cols):
            material = "rubber" if (col + row) % 2 else "cream"
            if vertical:
                loc = (x + col * size, y, z - row * size)
                dims = (size + .001, .028, size + .001)
            else:
                loc = (x + col * size, y + row * size, z)
                dims = (size + .001, size + .001, .021)
            box(loc, dims, material, 0)


def flag(x, y, height=1.35):
    cylinder((x, y, height / 2), .029, height, "steel")
    checker(x + .17, y, height - .04, 3, 4, .14, vertical=True)


def arch():
    for x in (-1.84, 1.84):
        box((x, -.12, .145), (.52, .48, .15), "cream", .07)
        box((x, -.12, .77), (.16, .16, 1.42), "cream")
    box((0, -.12, 1.54), (4.11, .26, .33), "red", .067)
    checker(-1.66, -.265, 1.58, 2, 4, .11, vertical=True)
    checker(1.33, -.265, 1.58, 2, 4, .11, vertical=True)
    box((0, -.285, 1.54), (1.42, .14, .25), "rubber", .035)
    for x, color in zip((-.43, 0, .43), ("bright_red", "gold", "green")):
        ball((x, -.369, 1.541), (.091, .043, .091), color)


def oval():
    pavement()
    # The curbs follow a low oval around a small painted interior.
    cylinder((0, .20, .14), 1.17, .06, "green").scale = (1.78, .65, 1)
    for i in range(28):
        t = i * math.tau / 28
        x, y = 2.10 * math.cos(t), .19 + .785 * math.sin(t)
        heading = math.atan2(.785 * math.cos(t), -2.10 * math.sin(t))
        box((x, y, .167), (.246, .112, .042), ("red", "cream")[i % 2], .012, heading)
    for side in (-1, 1):
        for i in range(5):
            box((.52 * i - 1.02, side * 1.49, .128), (.29, .042, .015), "cream", 0)


def race():
    plinth("red")
    oval()
    arch()
    checker(-.31, -1.45, .137, 4, 5, .15)
    car(.04, -1.18, color="bright_red", scale=.73)
    car(.81, 1.24, color="blue", angle=math.pi, scale=.63)
    flag(-2.70, .83)
    tires(2.83, .67)
    tires(2.85, 1.23, 2)


def workshop():
    plinth("red")
    pavement(0, -.14, (5.85, 3.60))
    box((-.18, 1.57, .81), (4.34, .25, 1.58), "wood", .065)
    box((-2.18, .63, .80), (.24, 1.92, 1.56), "cream", .045)
    box((1.83, 1.02, .80), (.22, 1.15, 1.55), "cream", .045)
    box((-.19, .99, 1.65), (4.70, 1.74, .23), "red", .085)
    box((-.19, .07, 1.59), (4.67, .24, .24), "cream", .03)
    for x in (-2.19, 1.83):
        box((x, -.20, .77), (.18, .19, 1.43), "cream", .028)
    for x in (-1.19, 1.13):
        box((x, -1.05, .388), (.13, .89, .42), "blue", .026)
        box((x, -1.05, .608), (1.39, .87, .105), "steel", .032)
    box((-.03, -1.05, .626), (3.15, .95, .09), "blue", .047)
    car(-.11, -1.07, .682, "gold", scale=.89)
    tires(2.66, .64, 4)
    for i in range(3):
        box((1.23, .88, .257 + i * .119), (.72, .40, .112), "red")
        box((1.23, .666, .287 + i * .119), (.38, .028, .028), "steel", .008)
    peg(-2.64, -.83, "blue")


def training():
    plinth("blue")
    pavement(0, -.12, (5.94, 3.58))
    for x, y in ((-2.20, -.72), (-1.28, .34), (-.43, -.32), (.49, .45), (1.44, -.25), (2.31, .75)):
        cone(x, y)
    for i in range(10):
        box((i * .52 - 2.35, -1.56, .131), (.34, .09, .018), "cream", 0)
        box((i * .52 - 2.28, 1.30, .145), (.52, .165, .06), ("blue", "cream")[i % 2], .022)
    car(.48, -.87, color="blue", angle=-.23, scale=.84)
    box((-1.37, 1.48, .62), (2.03, .10, .36), "cream", .036)
    for x in (-2.22, -.51):
        box((x, 1.48, .38), (.092, .087, .54), "steel")
    checker(-2.04, 1.415, .68, 2, 4, .11, vertical=True)
    tires(2.69, -1.04, 2)


def canopy(x, y, z, width, depth, color, arch_height=.28):
    vertices = []
    for i in range(17):
        t = i / 16
        lift = math.sin(math.pi * t) * arch_height
        for j in (0, 1):
            vertices.append((x + (t - .5) * width, y + (j - .5) * depth, z + lift))
    return mesh("Curved canvas canopy", vertices,
                [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(16)], color, .034)


def recruitment():
    plinth("blue")
    box((-.68, .47, .101), (4.34, 2.79, .20), "paper", .08)
    box((-1.41, .99, .73), (2.52, 1.31, 1.43), "blue", .075)
    box((-1.41, .30, .84), (1.8, .09, .62), "glass", .036)
    for x in (-2.24, -1.40, -.55):
        box((x, .235, .85), (.087, .06, .67), "cream", .015)
    box((-1.41, .22, .47), (2.05, .13, .10), "wood")
    box((-1.41, .97, 1.48), (2.82, 1.59, .15), "cream", .056)
    for x in (.12, 2.52):
        for y in (.16, 1.62):
            cylinder((x, y, .80), .045, 1.52, "wood")
    canopy(1.32, .91, 1.55, 2.66, 1.66, "cream")
    box((1.28, .95, .46), (1.60, .51, .12), "wood", .04)
    for x in (.61, 1.93):
        box((x, .97, .24), (.106, .12, .40), "blue")
    for x, y, suit in ((.33, -.55, "blue"), (1.39, -.54, "red"), (2.41, -.50, "green")):
        peg(x, y, suit)
    flag(-2.78, -1.21)


def truck(x, y, trailer, cab, long=False):
    length = 2.58 if long else 1.87
    box((x, y, .31), (length + .96, 1.15, .24), "rubber")
    box((x - .35, y, .82), (length, 1.21, 1.04), trailer, .107)
    box((x - .35, y, 1.365), (length - .09, 1.14, .101), "cream", .064)
    front = x + length / 2
    box((front, y, .66), (.80, 1.19, .88), cab, .13)
    box((front + .397, y, .85), (.056, .93, .32), "glass", .017)
    box((front, y - .604, .85), (.44, .03, .285), "glass", .035)
    box((front + .39, y, .358), (.13, 1.16, .112), "steel")
    for side in (-1, 1):
        ball((front + .42, y + side * .384, .53), (.045, .088, .061), "cream")
        for axle in (x - length / 2 + .12, front):
            cylinder((axle, y + side * .585, .292), .242, .188, "rubber", "y")
            cylinder((axle, y + side * .684, .292), .136, .020, "steel", "y")


def crate(x, y, z=.29):
    box((x, y, z), (.54, .50, .342), "wood", .056)
    for offset in (-.175, .175):
        box((x + offset, y, z + .18), (.056, .49, .032), "cream", .009)


def deal():
    plinth("wood")
    pavement(0, 0, (5.92, 3.42))
    truck(.11, .54, "red", "cream", long=True)
    box((-.32, -.092, .83), (1.82, .08, .68), "wood", .043)
    box((-.32, -.48, .505), (1.99, .87, .089), "cream", .046)
    for x in (-.99, -.46, .10):
        box((x, -.34, .61), (.34, .29, .16), "blue", .035)
    crate(-1.82, -1.08)
    crate(-1.10, -1.31)
    crate(-1.10, -1.31, .63)
    tires(1.64, -1.18, 2)
    box((2.58, -.72, .42), (.39, .41, .62), "gold", .065)


def service():
    plinth("green")
    pavement(0, 0, (5.90, 3.47))
    truck(-.57, .72, "cream", "blue")
    box((-.83, .088, .87), (.18, .038, .55), "bright_red", .022)
    box((-.83, .086, .87), (.54, .041, .17), "bright_red", .022)
    peg(-1.84, -.83, "blue")
    peg(1.83, -.56, "green")
    for i in range(3):
        box((-.93, -1.02, .251 + i * .125), (.68, .44, .119), "bright_red")
        box((-.93, -1.252, .264 + i * .125), (.34, .039, .035), "cream", .010)
    car(1.01, -1.40, angle=.09, color="green", scale=.63)
    crate(2.30, .15)
    tires(-2.44, .00)


def trophy(x, y):
    # Lathed brass bowl and two deliberately chunky toy handles.
    profile = [(0, 0), (.33, 0), (.33, .09), (.13, .105), (.11, .42),
               (.24, .48), (.37, .63), (.48, .82), (.50, .92), (.44, .92),
               (.41, .81), (.32, .65), (.20, .52), (0, .50)]
    vertices = [(x + r * math.cos(i * math.tau / 32), y + r * math.sin(i * math.tau / 32), .93 + z)
                for r, z in profile for i in range(32)]
    faces = [(row * 32 + i, row * 32 + (i + 1) % 32, (row + 1) * 32 + (i + 1) % 32, (row + 1) * 32 + i)
             for row in range(len(profile) - 1) for i in range(32)]
    cup = mesh("Turned trophy", vertices, faces, "gold")
    for polygon in cup.data.polygons:
        polygon.use_smooth = True
    for side in (-1, 1):
        bpy.ops.mesh.primitive_torus_add(major_segments=24, minor_segments=8, location=(x + side * .46, y, 1.65),
                                         major_radius=.185, minor_radius=.043, rotation=(math.pi / 2, 0, 0))
        finish(bpy.context.object, "gold")


def finale():
    plinth("gold")
    pavement(0, 0, (5.95, 3.55))
    box((0, 1.17, .26), (5.55, 1.50, .40), "blue", .085)
    for i in range(3):
        box((0, 1.28 + i * .21, .46 + i * .16), (5.24, 1.13 - i * .25, .18), "wood", .038)
        for col in range(10):
            x = col * .51 - 2.30
            suit = ("red", "paper", "dark_blue", "green")[(col * 5 + i) % 4]
            box((x, .91 + i * .34, .60 + i * .15), (.41, .18, .20), suit, .034)
            if (col + i) % 3:
                ball((x, .94 + i * .34, .738 + i * .15), (.097, .097, .097), "skin")
    for x in (-2.56, -.85, .85, 2.56):
        for y in (.63, 1.90):
            cylinder((x, y, .99), .041, 1.87, "wood")
    for x in (-1.72, 0, 1.72):
        canopy(x, 1.27, 1.99, 1.76, 1.50, "cream", .22)
    for x, height, color in ((-1.10, .60, "paper"), (0, .91, "cream"), (1.10, .46, "blue")):
        box((x, -.84, height / 2), (1.03, 1.03, height), color, .076)
    trophy(0, -.84)
    flag(-2.42, -.14, 1.61)
    flag(2.03, -.14, 1.61)
    checker(-.80, -1.63, .133, 2, 9, .18)


MOTIFS = {scene.__name__: scene for scene in (race, workshop, training, recruitment, deal, service, finale)}


def point_at(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def light(name, location, energy, size, color):
    data = bpy.data.lights.new(name, "AREA")
    data.energy, data.shape, data.size, data.color = energy, "DISK", size, color
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    point_at(obj, (0, 0, 0))


def configure(scene, size, samples):
    world = bpy.data.worlds.new("Bright daylight")
    world.use_nodes = True
    world.node_tree.nodes.get("Background").inputs[0].default_value = (.78, .85, 1, 1)
    world.node_tree.nodes.get("Background").inputs[1].default_value = .42
    scene.world = world
    light("Warm key", (-3.5, -4.5, 8.5), 940, 5.0, (1.0, .88, .73))
    light("Window fill", (5, -1, 5), 310, 5.5, (.80, .89, 1.0))
    light("Soft rim", (-3, 5, 6), 520, 4.5, (1.0, .91, .78))
    camera = bpy.data.objects.new("Shared orthographic camera", bpy.data.cameras.new("Toy table"))
    bpy.context.collection.objects.link(camera)
    camera.location = (7.2, -11.8, 10.1)
    point_at(camera, (.0, .0, .41))
    camera.data.type, camera.data.ortho_scale = "ORTHO", 8.8
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 5
    scene.render.resolution_x, scene.render.resolution_y = size, round(size * .715)
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 90
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = .45


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path("assets/campaign/stations"))
    parser.add_argument("--size", type=int, default=576)
    parser.add_argument("--samples", type=int, default=72)
    parser.add_argument("motif", choices=MOTIFS, nargs="*")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    args.out.mkdir(parents=True, exist_ok=True)
    for name in args.motif or MOTIFS:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        create_materials()
        scene = bpy.context.scene
        configure(scene, args.size, args.samples)
        MOTIFS[name]()
        scene.render.filepath = str((args.out / f"{name}.webp").resolve())
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
