import bpy,sys,math
from mathutils import Vector
from pathlib import Path
src,out=map(Path,sys.argv[-2:])
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES';s.cycles.samples=48;s.cycles.use_denoising=False
s.render.resolution_x=1100;s.render.resolution_y=650;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('Studio');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.56,.60,.69,1)
for w,x in [(90,-1.16),(140,1.02)]:
 bpy.ops.import_scene.gltf(filepath=str(src/f'Lit-{w}-LOD0.glb'))
 for o in bpy.context.selected_objects:
  if not o.parent:o.location.x+=x
bpy.ops.mesh.primitive_plane_add(size=200)
m=bpy.data.materials.new('Stone');m.diffuse_color=(.54,.48,.41,1);bpy.context.object.data.materials.append(m)
for x,y,z,p in [(-3,-2,4,360),(2,3,3,240)]:
 bpy.ops.object.light_add(type='AREA',location=(x,y,z));o=bpy.context.object;o.data.energy=p;o.data.size=3;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(2.65,-6,3.35));s.camera=bpy.context.object
s.camera.rotation_euler=(Vector((.12,0,.4))-s.camera.location).to_track_quat('-Z','Y').to_euler();s.camera.data.type='ORTHO';s.camera.data.ortho_scale=5.15
s.render.filepath=str(out.resolve());bpy.ops.render.render(write_still=True)
