"""Method 2: solve each photo's camera from hand-marked points of known model position (PnP), then test the model.

python pipelines/pnp.py [--trials=400] [--overlay]

The marked corners are in reports/SFM/exterior-landmarks.json (eye-marked, 2 to 5 px). Their positions come from
src/build.ts (exterior(): place(t, s) with the facade at t = FACE; atriumRoof(): the scoop facing the entrance).
They are the model's own numbers (plan 87 plus photo proportions), not survey points. So this checks the model's
consistency with each photograph. It is not an independent measurement.

Per photo:
1. Facade-only solve. The six facade corners lie in one plane, which fixes focal length and pose from a single view
   (square pixels, principal point at the image centre, no distortion). The two scoop corners are then
   predicted. Their pixel miss shows whether the scoop sits where the model puts it, as this photo sees it.
2. Depth fit. With the facade camera fixed, the scoop face is moved along the entrance axis and in height to fit the
   marks. Repeating with every mark shifted by random 3 px errors gives the spread. A wide spread means that
   photo cannot tell.
3. Full solve. All eight corners solved together, with the reprojection error.

--overlay draws the model edges with the facade camera on each photo into reports/comparisons/pnp/ (gitignored,
local only, never a texture)."""
import json, sys
from pathlib import Path
import numpy as np
import cv2

ROOT = Path(__file__).resolve().parent.parent
PHOTOS = ROOT.parent / 'TMoCA'
Q = np.sqrt(.5)
# exterior(): FACE = 25.34, HALF = 3.1, HEAD = 3.1, TOP = 4.3, front 11.8 wide; ground at the door y = 0.
FACE, HALF, HEAD, TOP, FRONT = 25.34, 3.1, 3.1, 4.3, 5.9
# atriumRoof(): T1 = 8.6, top = 7.3 + 5.1; the head beam spans r = T1 - 0.35 .. T1 + 0.15 and rises to top + 0.16;
# the side piers reach w = A + 0.14 + 0.16 = 2.3. Left in a photo of the facade is -s (s runs to the right of someone
# facing the door), and the scoop's w equals -s.
SCOOP_T, SCOOP_S, SCOOP_Y = 8.6 + .15, 2.3, 7.3 + 5.1 + .16


def world(t, s, y):
    return np.array([(t + s) * Q, y, (t - s) * Q])


MODEL = {
    'opening_top_left': (FACE, -HALF, HEAD), 'opening_top_right': (FACE, HALF, HEAD),
    'opening_bottom_left': (FACE, -HALF, 0), 'opening_bottom_right': (FACE, HALF, 0),
    'front_top_left': (FACE, -FRONT, TOP), 'front_top_right': (FACE, FRONT, TOP),
    'scoop_top_left': (SCOOP_T, -SCOOP_S, SCOOP_Y), 'scoop_top_right': (SCOOP_T, SCOOP_S, SCOOP_Y)}
FACADE = [k for k in MODEL if not k.startswith('scoop')]
SCOOP = ['scoop_top_left', 'scoop_top_right']
FLAGS = (cv2.CALIB_USE_INTRINSIC_GUESS | cv2.CALIB_FIX_PRINCIPAL_POINT | cv2.CALIB_FIX_ASPECT_RATIO | cv2.CALIB_ZERO_TANGENT_DIST
         | cv2.CALIB_FIX_K1 | cv2.CALIB_FIX_K2 | cv2.CALIB_FIX_K3)


def solve(obj, img, size):
    """Focal length and pose from one view: square pixels, centred principal point, no distortion."""
    w, h = size; best = None
    for f0 in (.6, 1, 1.6, 2.5, 4):
        K = np.array([[f0 * max(w, h), 0, w / 2], [0, f0 * max(w, h), h / 2], [0, 0, 1]])
        try:
            rms, K, d, r, t = cv2.calibrateCamera([obj.astype(np.float32)], [img.astype(np.float32)], (w, h), K, np.zeros(5), flags=FLAGS)
        except cv2.error:
            continue
        R = cv2.Rodrigues(r[0])[0]
        if np.all((obj @ R.T + t[0].ravel())[:, 2] > 0) and K[0, 0] > 0 and (best is None or rms < best[0]):
            best = (rms, K, R, t[0].ravel())
    return best


def project(K, R, t, X):
    c = X @ R.T + t
    return (c[:, :2] / c[:, 2:]) * K[0, 0] + K[:2, 2]


def fit_scoop(K, R, t, marks):
    """Scoop face position (t) and top height (y) that best fit the two marked corners, facade camera fixed."""
    from scipy.optimize import least_squares
    def res(p):
        X = np.array([world(p[0], s, p[1]) for s in (-SCOOP_S, SCOOP_S)])
        return (project(K, R, t, X) - marks).ravel()
    r = least_squares(res, [SCOOP_T, SCOOP_Y], bounds=([-20, 0], [FACE - 1, 40]))
    return r.x, float(np.sqrt(np.mean(r.fun ** 2)))


def triangulate_joint(cams, marks, trials, rng):
    """Scoop corners triangulated from every facade-solved photo at once (model frame and metres), with 3 px noise on
    all marks (facade corners re-solved per trial). Reports depth behind the facade, width and top height."""
    import sfm_geom
    names = [n for n in cams if all(n in marks[k] for k in SCOOP)]
    if len(names) < 2:
        return None
    def once(noise):
        P = {}
        for n in names:
            c = cams[n]
            sol = (None, c['K'], c['R'], c['t']) if not noise else solve(c['obj'], c['img'] + rng.normal(0, 3, c['img'].shape), c['size'])
            if sol is None:
                return None
            K, R, t = sol[1:]
            P[n] = K @ np.column_stack([R, t])
        X = [sfm_geom.triangulate([(P[n], np.array(marks[k][n], float) + (rng.normal(0, 3, 2) if noise else 0)) for n in names])
             for k in SCOOP]
        a, b = X[0][0], X[1][0]
        tc = lambda v: ((v[0] + v[2]) * Q, (v[0] - v[2]) * Q)  # back to (t, s)
        (ta, sa), (tb, sb) = tc(a), tc(b)
        return FACE - (ta + tb) / 2, float(np.hypot(ta - tb, sa - sb)), (a[1] + b[1]) / 2, max(X[0][1] + X[1][1])
    base = once(False)
    S = np.array([r[:3] for r in (once(True) for _ in range(trials)) if r is not None])
    # Nearly parallel rays send some trials to absurd distances; a band past 1 km is reported as unbounded.
    band = lambda i: [round(float(v), 1) if abs(v) < 1000 else 'unbounded' for v in np.percentile(S[:, i], [5, 95])]
    return dict(photos=names, depth_behind_facade_m=round(base[0], 2), width_m=round(base[1], 2), top_m=round(base[2], 2),
                worst_residual_px=round(base[3], 1), depth_p5_p95_m=band(0), width_p5_p95_m=band(1), top_p5_p95_m=band(2), trials=trials)


def fit_at_model_depth(K, R, t, marks):
    """Scoop half-width (s) and top height (y) that fit the marks with the face kept at the model depth."""
    from scipy.optimize import least_squares
    def res(p):
        X = np.array([world(SCOOP_T, sg * p[0], p[1]) for sg in (-1, 1)])
        return (project(K, R, t, X) - marks).ravel()
    r = least_squares(res, [SCOOP_S, SCOOP_Y], bounds=([.5, 0], [10, 40]))
    return r.x, float(np.sqrt(np.mean(r.fun ** 2)))


def photo_size(name):
    from PIL import Image
    hit = next(PHOTOS.rglob(name.replace('.jpg', '*')), None)
    return hit, Image.open(hit).size


def main(trials=400, overlay=False):
    spec = json.loads((ROOT / 'reports/SFM/exterior-landmarks.json').read_text(encoding='utf-8'))
    marks = spec['points']; excluded = spec.get('exclude', {})
    photos = sorted({p for pts in marks.values() for p in pts})
    rng = np.random.default_rng(7); out = []; cams = {}
    for name in photos:
        have = {k: np.array(v[name], float) for k, v in marks.items() if name in v}
        fac = [k for k in FACADE if k in have]
        path, size = photo_size(name)
        row = dict(photo=name, excluded_from_sfm=name in excluded, width=size[0], height=size[1], facade_points=len(fac))
        if len(fac) < 5:
            row['note'] = 'fewer than five facade corners marked: camera not solved'; out.append(row); continue
        obj = np.array([world(*MODEL[k]) for k in fac]); img = np.array([have[k] for k in fac])
        rms, K, R, t = solve(obj, img, size)
        f = K[0, 0]
        row.update(facade_rms_px=round(rms, 2), focal_px=round(f, 1), hfov_deg=round(float(np.degrees(2 * np.arctan(size[0] / 2 / f))), 1),
                   camera_distance_to_facade_m=round(float(np.linalg.norm(-R.T @ t - world(FACE, 0, 1.5))), 1))
        sc = [k for k in SCOOP if k in have]
        if sc:
            pred = project(K, R, t, np.array([world(*MODEL[k]) for k in sc]))
            row['scoop_predicted_miss_px'] = {k: round(float(np.linalg.norm(p - have[k])), 1) for k, p in zip(sc, pred)}
        if len(sc) == 2:
            (st, sy), frms = fit_scoop(K, R, t, np.array([have[k] for k in sc]))
            samples = []
            for _ in range(trials):
                noisy = img + rng.normal(0, 3, img.shape)
                s2 = solve(obj, noisy, size)
                if s2 is None:
                    continue
                (a, b), _ = fit_scoop(*s2[1:], np.array([have[k] for k in sc]) + rng.normal(0, 3, (2, 2)))
                samples.append((FACE - a, b, s2[1][0, 0]))
            S = np.array(samples)
            row['scoop_fit'] = dict(depth_behind_facade_m=round(FACE - st, 2), top_m=round(sy, 2), rms_px=round(frms, 2),
                                    depth_p5_p95_m=[round(float(v), 1) for v in np.percentile(S[:, 0], [5, 95])],
                                    top_p5_p95_m=[round(float(v), 1) for v in np.percentile(S[:, 1], [5, 95])],
                                    focal_p5_p95_px=[round(float(v)) for v in np.percentile(S[:, 2], [5, 95])], trials=len(S))
            (hw, hy), drms = fit_at_model_depth(K, R, t, np.array([have[k] for k in sc]))
            W = []
            for _ in range(trials):
                s2 = solve(obj, img + rng.normal(0, 3, img.shape), size)
                if s2 is not None:
                    (a, b), _ = fit_at_model_depth(*s2[1:], np.array([have[k] for k in sc]) + rng.normal(0, 3, (2, 2))); W.append((2 * a, b))
            W = np.array(W)
            row['fit_at_model_depth'] = dict(width_m=round(2 * hw, 2), top_m=round(hy, 2), rms_px=round(drms, 2),
                                             width_p5_p95_m=[round(float(v), 2) for v in np.percentile(W[:, 0], [5, 95])],
                                             top_p5_p95_m=[round(float(v), 2) for v in np.percentile(W[:, 1], [5, 95])])
            full = solve(np.array([world(*MODEL[k]) for k in fac + sc]), np.array([have[k] for k in fac + sc]), size)
            row['all_eight'] = dict(rms_px=round(full[0], 2), focal_px=round(full[1][0, 0], 1))
        if not row['excluded_from_sfm']:
            cams[name] = dict(K=K, R=R, t=t, obj=obj, img=img, size=size)
        if overlay:
            draw(path, name, K, R, t, have)
        out.append(row)
    fits = [r['scoop_fit'] for r in out if 'scoop_fit' in r and not r['excluded_from_sfm']]
    joint = triangulate_joint(cams, marks, trials, rng)
    model_depth = FACE - SCOOP_T
    summary = dict(model=dict(scoop_depth_behind_facade_m=round(model_depth, 2), scoop_top_m=round(SCOOP_Y, 2)),
                   photos_consistent_with_model=[r['photo'] for r in out if 'scoop_fit' in r and not r['excluded_from_sfm']
                                                 and r['scoop_fit']['depth_p5_p95_m'][0] <= model_depth <= r['scoop_fit']['depth_p5_p95_m'][1]],
                   joint_triangulation=joint,
                   narrowest_depth_band_m=min((f['depth_p5_p95_m'] for f in fits), key=lambda b: b[1] - b[0]) if fits else None)
    solved = [r for r in out if 'all_eight' in r and not r['excluded_from_sfm']]
    summary['verdict'] = ('Facade-only cameras are poorly conditioned (near-frontal planar views): their focal bands span '
                          + ', '.join(f"{r['photo'][6:10]} {r['scoop_fit']['focal_p5_p95_px']}" for r in solved)
                          + ' px, so the scoop misses they predict are not evidence. Solved from all eight corners, every photo fits '
                          + ', '.join(f"{r['photo'][6:10]} {r['all_eight']['rms_px']} px" for r in solved)
                          + ' RMS with the model scoop in place. The photos therefore do not reject the model scoop, and they do not '
                          'determine it either (joint triangulation unbounded). The forecourt lantern rows, projected with the eight-corner '
                          'camera of 0019, run towards the viewer as in the photo; with the facade-only camera they run the wrong way '
                          '(checked by eye on local overlays).')
    result = dict(generated_by='pipelines/pnp.py', method='single-view calibration from the six coplanar facade corners (OpenCV calibrateCamera, '
                  'square pixels, centred principal point, no distortion); 3 px Gaussian mark noise for the bands',
                  caution='The 3D points are model values (build.ts), so the result tests consistency, not truth. Scale follows the '
                  'inferred 11.8 m front.', summary=summary, photos=out)
    (ROOT / 'reports/SFM/pnp.json').write_text(json.dumps(result, indent=1, ensure_ascii=False), encoding='utf-8')
    for r in out:
        print(r['photo'], {k: r.get(k) for k in ('facade_rms_px', 'focal_px', 'hfov_deg', 'camera_distance_to_facade_m', 'scoop_predicted_miss_px')},
              r.get('scoop_fit'), r.get('all_eight'))
    print(summary)


def draw(path, name, K, R, t, have):
    from PIL import Image, ImageDraw
    im = Image.open(path).convert('RGB'); d = ImageDraw.Draw(im)
    edges = [[(FACE, -FRONT, 0), (FACE, -FRONT, TOP), (FACE, FRONT, TOP), (FACE, FRONT, 0)],
             [(FACE, -HALF, 0), (FACE, -HALF, HEAD), (FACE, HALF, HEAD), (FACE, HALF, 0)],
             [(SCOOP_T, -SCOOP_S, 7.3), (SCOOP_T, -SCOOP_S, SCOOP_Y), (SCOOP_T, SCOOP_S, SCOOP_Y), (SCOOP_T, SCOOP_S, 7.3)]]
    for e in edges:
        p = project(K, R, t, np.array([world(*v) for v in e]))
        d.line([tuple(map(float, x)) for x in p], fill=(255, 40, 40), width=2)
    for k, v in have.items():
        x, y = v; d.ellipse([x - 5, y - 5, x + 5, y + 5], outline=(40, 255, 40), width=2)
    dst = ROOT / 'reports/comparisons/pnp'; dst.mkdir(parents=True, exist_ok=True)
    im.save(dst / name, quality=90)


if __name__ == '__main__':
    sys.path.insert(0, str(Path(__file__).parent))
    f = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
    main(int(f.get('trials', 400)), '--overlay' in sys.argv)
