# Convert pistachio's CC0 rigged shrike to a self-contained web GLB.
# Run with Blender Python (bpy) installed. Source: OpenGameArt bird_yellow_billed_shrike.zip.
import bpy,sys,os
source=sys.argv[-2]; out=sys.argv[-1]
bpy.ops.wm.open_mainfile(filepath=source,load_ui=False,use_scripts=False)
mesh=bpy.data.objects['Bird_YBShrike'];rig=bpy.data.objects['Bird_YBShrike Rig']
for obj in bpy.context.scene.objects: obj.select_set(False)
mesh.select_set(True);rig.select_set(True);bpy.context.view_layer.objects.active=rig
mat=bpy.data.materials['shrike'];mat.use_nodes=True;nodes=mat.node_tree.nodes;nodes.clear();output=nodes.new('ShaderNodeOutputMaterial');p=nodes.new('ShaderNodeBsdfPrincipled');p.inputs['Roughness'].default_value=.92;mat.node_tree.links.new(p.outputs['BSDF'],output.inputs['Surface'])
t=nodes.new('ShaderNodeTexImage');t.image=bpy.data.images['bird_shrike1_diff'];t.image.filepath=os.path.join(os.path.dirname(source),'textures','bird_shrike1_diff.png');t.image.reload();mat.node_tree.links.new(t.outputs['Color'],p.inputs['Base Color']);mat.node_tree.links.new(t.outputs['Alpha'],p.inputs['Alpha']);mat.surface_render_method='DITHERED'
# Export the selected mesh and its rig only, without lights, camera or bundled scripts.
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_animations=False,export_yup=True,export_apply=False,export_image_format='AUTO')
print('Exported',out)
