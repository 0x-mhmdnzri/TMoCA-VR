"""Recover the cameras of the reference photographs with COLMAP (pycolmap, CPU SIFT, incremental mapping).

python pipelines/sfm.py exterior|atrium
python pipelines/sfm.py folder <dir> <name> [--calibration=calib.json] [--model=SIMPLE_RADIAL] [--trust-exif]

Dataset mode reads the photographs from ../TMoCA (index.csv). Folder mode reads every JPEG or PNG under <dir>, for
example a field capture (reports/SFM/FIELD_CAPTURE_PLAN.md) or newly found Commons files. An optional
<dir>/sources.json maps file names to {page, author, license} so that credit stays with each photo.

Folder mode differs from dataset mode in three ways:
- EXIF orientation is applied to a working copy, so phone photos stored on their side are seen upright.
- Photos share one camera per device, lens and image size (EXIF Model, FocalLength, size). Its focal length starts
  from the 35 mm equivalent in EXIF when present (f_px = f35 * image diagonal / 43.27 mm) and is refined.
- With --calibration (output of pipelines/calibrate.py) the matching camera takes the checkerboard intrinsics and
  the solver keeps them fixed. This removes the focal-length ambiguity that left the scoop depth undetermined.
- --trust-exif keeps every camera at its EXIF 35 mm focal length (distortion zero) and leaves out photos without
  one. It is meant for unaltered phone photos when no checkerboard was shot.
A camera whose solved focal length ends more than 25 % from its starting value is marked not plausible.

Source photographs are never altered or used as textures. Working files (copies, database, reconstruction) go to
masters/sfm/<name>/, which git ignores. Only a summary without image content is written to reports/SFM/<name>.json:
which photos registered, their camera, solved focal length, pose, track counts and reprojection error. Units are
COLMAP's arbitrary scale until a measured length is applied (pipelines/sfm_scale.py)."""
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


def fresh(name):
    work = ROOT / 'masters' / 'sfm' / name
    if work.exists():
        shutil.rmtree(work)
    images = work / 'images'; images.mkdir(parents=True)
    return work, images


def run(group):
    rows, duplicates = distinct(select(group))
    work, images = fresh(group)
    # ASCII names (the photo id) so COLMAP and the report never depend on Persian file names.
    names = {}
    for r in rows:
        src = PHOTOS / r['مسیر']; dst = images / f"TMoCA-{int(r['شناسه']):04d}{src.suffix.lower()}"
        try:
            os.link(src, dst)
        except OSError:
            shutil.copy2(src, dst)
        names[dst.name] = dict(source=r['صفحه منبع'])
    # Every photo comes from a different camera, lens and crop: one camera model per image, focal length free.
    # Small web images do not constrain lens distortion; a free radial term ran away in the first attempt.
    reconstruct(group, work, images, names, pycolmap.CameraMode.PER_IMAGE, 'SIMPLE_PINHOLE', dict(near_duplicates_dropped=duplicates))


def exif_camera(path):
    """Device, lens and focal-length prior of a photo from its EXIF, with the size after orientation is applied."""
    from PIL import Image
    im = Image.open(path); e = im.getexif(); x = e.get_ifd(0x8769)
    w, h = im.size
    if e.get(274) in (5, 6, 7, 8):
        w, h = h, w
    f, f35 = x.get(37386), x.get(41989)
    model = str(e.get(272) or 'unknown').strip().strip('\x00')
    prior = float(f35) * np.hypot(w, h) / 43.27 if f35 else None
    return dict(model=model, focal_mm=float(f) if f else None, focal35_mm=int(f35) if f35 else None, width=w, height=h,
                prior_focal_px=round(prior, 1) if prior else None)


def folder(src, name, calibration=None, model='SIMPLE_RADIAL', trust_exif=False):
    from PIL import Image, ImageOps
    src = Path(src)
    files = sorted(p for p in src.rglob('*') if p.suffix.lower() in ('.jpg', '.jpeg', '.png') and p.is_file())
    sources = json.loads((src / 'sources.json').read_text(encoding='utf-8')) if (src / 'sources.json').exists() else {}
    work, images = fresh(name)
    calib = json.loads(Path(calibration).read_text(encoding='utf-8')) if calibration else None
    names, cams, skipped = {}, {}, []
    for i, p in enumerate(files, 1):
        ex = exif_camera(p)
        if trust_exif and not ex['prior_focal_px']:
            skipped.append(p.relative_to(src).as_posix()); continue
        key = f"{ex['model']}|{ex['focal_mm']}|{ex['width']}x{ex['height']}"
        cam = cams.setdefault(key, f'cam{len(cams) + 1:02d}')
        # One sub-folder per camera: COLMAP's PER_FOLDER mode then shares the intrinsics inside it.
        dst = images / cam / f'F{i:04d}.jpg'; dst.parent.mkdir(exist_ok=True)
        im = Image.open(p)
        if p.suffix.lower() in ('.jpg', '.jpeg') and im.getexif().get(274, 1) == 1:
            try:
                os.link(p, dst)
            except OSError:
                shutil.copy2(p, dst)
        else:
            ImageOps.exif_transpose(im).convert('RGB').save(dst, quality=95)
        rel = str(p.relative_to(src)).replace('\\', '/')
        names[f'{cam}/{dst.name}'] = dict(file=rel, camera=cam, camera_key=key, exif=ex, **({'source': sources[rel]} if rel in sources else {}))
    extra = dict(input=str(src.name), cameras={v: k for k, v in cams.items()}, calibration=None, trust_exif=trust_exif,
                 skipped_without_exif_focal=skipped)
    fixed = trust_exif

    def priors(database):
        nonlocal fixed
        folder_of = {i.camera_id: i.name.split('/')[0] for i in database.read_all_images()}
        for c in database.read_all_cameras():
            meta = next(m for m in names.values() if m['camera'] == folder_of[c.camera_id])
            if calib and (calib['width'], calib['height']) == (c.width, c.height) and calib.get('camera_key') in (None, meta['camera_key']):
                new = pycolmap.Camera.create_from_model_name(c.camera_id, calib['model'], float(calib['params'][0]), c.width, c.height)
                new.params = calib['params']; new.has_prior_focal_length = True
                database.update_camera(new); fixed = True
                extra['calibration'] = dict(file=Path(calibration).name, camera=meta['camera'], model=calib['model'], rms_px=calib.get('rms_px'))
            elif meta['exif']['prior_focal_px']:
                c.params = [meta['exif']['prior_focal_px'], *list(c.params)[1:]]; c.has_prior_focal_length = True
                database.update_camera(c)
        # Starting focal length of each camera: calibration, the EXIF 35 mm equivalent, COLMAP's own EXIF reading
        # (focal length and its sensor table), or none (COLMAP then starts at 1.2 x the image size).
        for c in database.read_all_cameras():
            for m in names.values():
                if m['camera'] == folder_of[c.camera_id]:
                    m['start_focal_px'] = round(float(c.params[0]), 1) if c.has_prior_focal_length else None
    # Guided matching crashed pycolmap 4.2.1 (Windows, CPU) on full-size photos in two runs; plain matching did not.
    reconstruct(name, work, images, names, pycolmap.CameraMode.PER_FOLDER, model, extra, priors, lambda: fixed, guided=False)


def reconstruct(group, work, images, names, mode, model, extra, priors=None, fixed=lambda: False, guided=True):
    db = work / 'database.db'; t0 = time.time()
    ex = pycolmap.FeatureExtractionOptions(); ex.sift.max_num_features = 16384; ex.max_image_size = 3200
    reader = pycolmap.ImageReaderOptions(); reader.camera_model = model
    pycolmap.extract_features(db, images, camera_mode=mode, reader_options=reader, extraction_options=ex, device=pycolmap.Device.cpu)
    if priors:
        database = pycolmap.Database.open(db)
        priors(database); database.close()
    t1 = time.time()
    m = pycolmap.FeatureMatchingOptions(); m.guided_matching = guided
    pycolmap.match_exhaustive(db, matching_options=m, device=pycolmap.Device.cpu)
    t2 = time.time()
    opts = pycolmap.IncrementalPipelineOptions(); opts.min_model_size = 3
    # Reject cameras whose focal length leaves 0.3 to 4 times the image size (about 14 to 118 degrees across).
    opts.mapper.min_focal_length_ratio = .3; opts.mapper.max_focal_length_ratio = 4
    # Few, unordered web photos: start a model from 50 inliers and an 8 degree angle, add a photo from 15 inliers.
    opts.mapper.init_min_num_inliers = 50; opts.mapper.init_min_tri_angle = 8; opts.mapper.abs_pose_min_num_inliers = 15
    if fixed():
        # Checkerboard intrinsics are better than anything the scene can give: keep them.
        opts.ba_refine_focal_length = False; opts.ba_refine_extra_params = False; opts.ba_refine_principal_point = False
        opts.mapper.abs_pose_refine_focal_length = False; opts.mapper.abs_pose_refine_extra_params = False
    models = pycolmap.incremental_mapping(db, images, work / 'sparse', options=opts)
    t3 = time.time()
    database = pycolmap.Database.open(db) if hasattr(pycolmap.Database, 'open') else pycolmap.Database(str(db))
    pairs = verified(database)
    out = dict(group=group, generated_by='pipelines/sfm.py', colmap=pycolmap.__version__, device='cpu', camera_model=model,
               intrinsics_fixed=fixed(), photos=len(names), **extra, seconds=dict(features=round(t1 - t0), matching=round(t2 - t1), mapping=round(t3 - t2)),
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
            meta = names[img.name]; prior = meta.get('start_focal_px')
            cams.append(dict(photo=img.name, **{k: meta[k] for k in ('file', 'camera', 'source') if k in meta},
                             prior_focal_px=prior, focal_vs_prior=round(float(f) / prior - 1, 4) if prior else None,
                             width=cam.width, height=cam.height,
                             focal_px=round(float(f), 1), hfov_deg=round(float(np.degrees(2 * np.arctan(cam.width / 2 / f))), 1),
                             radial=round(float(cam.params[3]), 4) if cam.model.name == 'SIMPLE_RADIAL' else None,
                             centre=[round(v, 4) for v in centre], forward=[round(v, 4) for v in look],
                             observations=int(img.num_points3D),
                             plausible=bool(.3 <= f / max(cam.width, cam.height) <= 4 and (prior is None or abs(f / prior - 1) <= .25))))
        errs = [p.error for p in rec.points3D.values()]
        out['models'].append(dict(registered=rec.num_reg_images(), plausible=sum(c['plausible'] for c in cams), points=rec.num_points3D(),
                                  mean_reprojection_px=round(float(np.mean(errs)), 3) if errs else None,
                                  mean_track_length=round(float(np.mean([p.track.length() for p in rec.points3D.values()])), 2) if errs else None,
                                  cameras=sorted(cams, key=lambda c: c['photo'])))
    registered = {c['photo'] for mo in out['models'] for c in mo['cameras']}
    out['unregistered'] = sorted(set(names) - registered)
    rep = ROOT / 'reports' / 'SFM'; rep.mkdir(exist_ok=True)
    (rep / f'{group}.json').write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding='utf-8')
    print(group, len(names), 'photos;', [(mo['registered'], mo['points'], mo['mean_reprojection_px']) for mo in out['models']], 'unregistered', len(out['unregistered']), out['seconds'])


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
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    flags = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
    if args and args[0] == 'folder':
        folder(args[1], args[2], flags.get('calibration'), flags.get('model', 'SIMPLE_RADIAL'), '--trust-exif' in sys.argv)
    else:
        run(args[0] if args else 'exterior')
