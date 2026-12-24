"""Recover the cameras of the reference photographs with COLMAP (pycolmap, CPU SIFT, incremental mapping).

python pipelines/sfm.py exterior|atrium

The photographs are read from ../TMoCA (index.csv) and never altered or used as textures. Working files (database,
reconstruction, image links) go to masters/sfm/<group>/, which git ignores. Only a summary without image content is
written to reports/SFM/<group>.json: which photos registered, their solved focal length, pose, track counts and
reprojection error. Units are COLMAP's arbitrary scale until a known length is applied (see scale())."""
import csv, json, os, shutil, sys, time
from pathlib import Path
import numpy as np
import pycolmap

ROOT = Path(__file__).resolve().parent.parent
PHOTOS = ROOT.parent / 'TMoCA'
# The atrium alone gave only five verified pairs; the light scoops and passages look into it from other sides.
GROUPS = {'exterior': ['نما و محوطه', 'ورودی و سردر'], 'atrium': ['سرسرا و رمپ مرکزی', 'نورگیرها و راه‌های ارتباطی']}


def select(group):
    rows = [r for r in csv.DictReader(open(PHOTOS / 'index.csv', encoding='utf-8-sig')) if r['فضا'] in GROUPS[group]]
    # Small previews carry too few features and duplicate a full image elsewhere.
    return [r for r in rows if r['نوع'] == 'تصویر']


def signature(path):
    from PIL import Image
    a = np.asarray(Image.open(path).convert('L').resize((32, 32)), float)
    return (a - a.mean()) / (a.std() + 1e-9)


def distinct(rows, limit=.95):
    """Drop near-duplicate photos (re-crops or re-uploads of one shot). Two copies of one view have no baseline,
    and the solver then runs the focal length away. The larger copy is kept."""
    from PIL import Image
    keep, sigs, dropped = [], [], []
    for r in sorted(rows, key=lambda r: -int(r['عرض']) * int(r['ارتفاع'])):
        s = signature(PHOTOS / r['مسیر'])
        twin = next((k for k, t in zip(keep, sigs) if float((s * t).mean()) > limit), None)
        if twin is None:
            keep.append(r); sigs.append(s)
        else:
            dropped.append([f"TMoCA-{int(r['شناسه']):04d}", f"TMoCA-{int(twin['شناسه']):04d}"])
    return keep, dropped


def run(group):
    rows, duplicates = distinct(select(group))
    work = ROOT / 'masters' / 'sfm' / group
    if work.exists():
        shutil.rmtree(work)
    images = work / 'images'; images.mkdir(parents=True)
    # ASCII names (the photo id) so COLMAP and the report never depend on Persian file names.
    names = {}
    for r in rows:
        src = PHOTOS / r['مسیر']; dst = images / f"TMoCA-{int(r['شناسه']):04d}{src.suffix.lower()}"
        try:
            os.link(src, dst)
        except OSError:
            shutil.copy2(src, dst)
        names[dst.name] = r
    db = work / 'database.db'; t0 = time.time()
    ex = pycolmap.FeatureExtractionOptions(); ex.sift.max_num_features = 16384; ex.max_image_size = 3200
    # Every photo comes from a different camera, lens and crop: one camera model per image, focal length free.
    # Small web images do not constrain lens distortion; a free radial term ran away in the first attempt.
    reader = pycolmap.ImageReaderOptions(); reader.camera_model = 'SIMPLE_PINHOLE'
    pycolmap.extract_features(db, images, camera_mode=pycolmap.CameraMode.PER_IMAGE, reader_options=reader, extraction_options=ex, device=pycolmap.Device.cpu)
    t1 = time.time()
    m = pycolmap.FeatureMatchingOptions(); m.guided_matching = True
    pycolmap.match_exhaustive(db, matching_options=m, device=pycolmap.Device.cpu)
    t2 = time.time()
    opts = pycolmap.IncrementalPipelineOptions(); opts.min_model_size = 3
    # Reject cameras whose focal length leaves 0.3 to 4 times the image size (about 14 to 118 degrees across).
    opts.mapper.min_focal_length_ratio = .3; opts.mapper.max_focal_length_ratio = 4
    # Few, unordered web photos: start a model from 50 inliers and an 8 degree angle, add a photo from 15 inliers.
    opts.mapper.init_min_num_inliers = 50; opts.mapper.init_min_tri_angle = 8; opts.mapper.abs_pose_min_num_inliers = 15
    models = pycolmap.incremental_mapping(db, images, work / 'sparse', options=opts)
    t3 = time.time()
    database = pycolmap.Database.open(db) if hasattr(pycolmap.Database, 'open') else pycolmap.Database(str(db))
    pairs = verified(database)
    out = dict(group=group, generated_by='pipelines/sfm.py', colmap=pycolmap.__version__, device='cpu',
               photos=len(rows), near_duplicates_dropped=duplicates, seconds=dict(features=round(t1 - t0), matching=round(t2 - t1), mapping=round(t3 - t2)),
               verified_pairs=pairs, models=[])
    for k, rec in sorted(models.items(), key=lambda kv: -kv[1].num_reg_images()):
        rec.write(work / 'sparse' / str(k))
        cams = []
        for img in rec.images.values():
            if not img.has_pose:
                continue
            cam = rec.cameras[img.camera_id]; w = cam.world_from_cam if hasattr(cam, 'world_from_cam') else None
            centre = img.projection_center().tolist(); look = (img.cam_from_world().rotation.matrix().T @ np.array([0, 0, 1.0])).tolist()
            f = cam.params[0]
            cams.append(dict(photo=img.name, source=names[img.name]['صفحه منبع'], width=cam.width, height=cam.height,
                             focal_px=round(float(f), 1), hfov_deg=round(float(np.degrees(2 * np.arctan(cam.width / 2 / f))), 1),
                             radial=round(float(cam.params[3]), 4) if len(cam.params) > 3 else None,
                             centre=[round(v, 4) for v in centre], forward=[round(v, 4) for v in look],
                             observations=int(img.num_points3D),
                             plausible=bool(.3 <= f / max(cam.width, cam.height) <= 4)))
        errs = [p.error for p in rec.points3D.values()]
        out['models'].append(dict(registered=rec.num_reg_images(), plausible=sum(c['plausible'] for c in cams), points=rec.num_points3D(),
                                  mean_reprojection_px=round(float(np.mean(errs)), 3) if errs else None,
                                  mean_track_length=round(float(np.mean([p.track.length() for p in rec.points3D.values()])), 2) if errs else None,
                                  cameras=sorted(cams, key=lambda c: c['photo'])))
    registered = {c['photo'] for mo in out['models'] for c in mo['cameras']}
    out['unregistered'] = sorted(set(names) - registered)
    rep = ROOT / 'reports' / 'SFM'; rep.mkdir(exist_ok=True)
    (rep / f'{group}.json').write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding='utf-8')
    print(group, len(rows), 'photos;', [(mo['registered'], mo['points'], mo['mean_reprojection_px']) for mo in out['models']], 'unregistered', len(out['unregistered']), out['seconds'])


def verified(database):
    """Image pairs that passed two-view geometric verification, with their inlier counts."""
    try:
        ids, geoms = database.read_two_view_geometries()
        names = {i.image_id: i.name for i in database.read_all_images()}
        out = []
        for pid, g in zip(ids, geoms):
            a, b = pycolmap.pair_id_to_image_pair(pid)
            if len(g.inlier_matches) >= 15:
                out.append([names[a], names[b], len(g.inlier_matches)])
        return sorted(out, key=lambda x: -x[2])
    except Exception as e:
        return f'not read: {e}'


if __name__ == '__main__':
    run(sys.argv[1] if len(sys.argv) > 1 else 'exterior')
