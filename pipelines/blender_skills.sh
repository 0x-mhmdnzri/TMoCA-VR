#!/usr/bin/env bash
# Runs the installed Blender agent skills (../.agents/skills) on project data and keeps every JSON result.
# Working .blend files and exports go to masters/blender (gitignored); results go to reports/BLENDER_SKILL_RUNS.
# Needs BLENDER_EXE (Blender 5.3.1 was used) and masters/blender/tochal-dem.png from the DEM crop step.
set -u
cd "$(dirname "$0")/.."
S=../.agents/skills
R=$S/blender-core/scripts/run_in_blender.py
W=$(pwd)/masters/blender
O=reports/BLENDER_SKILL_RUNS
STUDY=reports/OFFLINE_REFERENCE_RENDERS/TMoCA-study.blend
RELIEF=$(python -c "import json;m=json.load(open('masters/blender/tochal-dem.json'));print(m['max_m']-m['min_m'])")
run(){ # name, then runner arguments
  local name=$1; shift
  echo "== $name"
  timeout 3600 python "$R" "$@" > "$O/$name.raw" 2>&1
  echo "exit=$?"
  python - "$O/$name.raw" "$O/$name.json" <<'EOF'
import json,sys
t=open(sys.argv[1],encoding='utf-8',errors='replace').read()
i=t.find('{"ok"')
if i<0: i=t.rfind('\n{')+1
try: j=json.loads(t[i:t.rindex('}')+1])
except Exception as e: j={'ok':False,'parse_error':str(e),'tail':t[-1500:]}
json.dump(j,open(sys.argv[2],'w'),indent=1)
print({k:j[k] for k in ('ok','pass','error','errors','warnings') if k in j})
EOF
  rm -f "$O/$name.raw"
}
# blender-environment-kits: measured heightmap, physically scaled (30 m cells, real relief), not noise.
run terrain --empty $S/blender-environment-kits/scripts/terrain.py -- --heightmap "$W/tochal-dem.png" --size 15360 --res 513 --height "$RELIEF" --material --save "$W/tochal.blend"
# blender-asset-qa and blender-game-optimization on the result.
run terrain_qa --blend "$W/tochal.blend" $S/blender-asset-qa/scripts/qa_check.py -- --objects Terrain --profile render
run terrain_stats --blend "$W/tochal.blend" $S/blender-game-optimization/scripts/mesh_stats.py -- --objects Terrain --budget web
run terrain_review --blend "$W/tochal.blend" $S/blender-asset-qa/scripts/review_shots.py -- --objects Terrain --mode solid --res 512 --out "$(pwd)/$O/terrain-review.png"
# blender-camera-framing: a south-to-north view like the one from the city.
run terrain_camera --blend "$W/tochal.blend" $S/blender-camera-framing/scripts/camera_frame.py -- --objects Terrain --create TochalView --lens 50 --azimuth 0 --elevation 6 --activate --save "$W/tochal-cam.blend"
# blender-rendering: Cycles reference of the measured terrain.
run terrain_render --blend "$W/tochal-cam.blend" $S/blender-rendering/scripts/render_batch.py -- --engine CYCLES --preset preview --samples 32 --res 1280 720 --percent 100 --frames 1 --out "$(pwd)/reports/BLENDER_REFERENCE_RENDERS/tochal-dem-cycles.png"
# blender-texture-baking: ambient occlusion of the terrain surface itself.
run terrain_bake --blend "$W/tochal.blend" $S/blender-texture-baking/scripts/bake_maps.py -- --low Terrain --maps ao --res 1024 --samples 16 --out "$W/tochal_maps"
# blender-export-pipelines: web GLB and an independent re-import.
run terrain_export --blend "$W/tochal.blend" $S/blender-export-pipelines/scripts/export_asset.py -- --preset gltf --objects Terrain --out "$W/export/tochal.glb"
run terrain_check --blend "$W/tochal.blend" $S/blender-export-pipelines/scripts/check_export.py -- --file "$W/export/tochal.glb" --source-objects Terrain --require uv
# blender-pbr-materials and blender-lighting-lookdev on study meshes.
run study_material --blend $STUDY $S/blender-pbr-materials/scripts/build_pbr_material.py -- --name M_Concrete_Lookdev --preset concrete --objects stone --save "$W/study-material.blend"
run study_turntable --blend "$W/study-material.blend" $S/blender-lighting-lookdev/scripts/turntable.py -- --objects stone --rig studio --frames 1 --lens 50 --save "$W/study-lookdev.blend"
run study_lookdev_render --blend "$W/study-lookdev.blend" $S/blender-rendering/scripts/render_batch.py -- --engine CYCLES --preset preview --samples 32 --res 960 540 --percent 100 --frames 1 --out "$(pwd)/reports/BLENDER_REFERENCE_RENDERS/stone-lookdev.png"
echo done
