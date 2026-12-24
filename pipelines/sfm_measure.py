"""Triangulate hand-marked landmarks with the COLMAP cameras of a group and compare scale-free proportions with the model.

python pipelines/sfm_measure.py exterior   reads reports/SFM/exterior-landmarks.json and masters/sfm/exterior/sparse/0,
writes reports/SFM/exterior-measure.json. Only cameras with a plausible focal length (reports/SFM/<group>.json) are used."""
import json, sys
from itertools import combinations
from pathlib import Path
import numpy as np
import pycolmap

ROOT = Path(__file__).resolve().parent.parent
group = sys.argv[1] if len(sys.argv) > 1 else 'exterior'
marks = json.loads((ROOT / f'reports/SFM/{group}-landmarks.json').read_text(encoding='utf-8'))['points']
summary = json.loads((ROOT / f'reports/SFM/{group}.json').read_text(encoding='utf-8'))
excluded = json.loads((ROOT / f'reports/SFM/{group}-landmarks.json').read_text(encoding='utf-8')).get('exclude', {})
ok = {c['photo'] for c in summary['models'][0]['cameras'] if c['plausible'] and c['photo'] not in excluded}
without = [a.split('=', 1)[1] for a in sys.argv if a.startswith('--without=')]
ok -= set(without)
TAG = '-without-' + without[0][6:10] if without else ''
rec = pycolmap.Reconstruction(str(ROOT / f'masters/sfm/{group}/sparse/0'))
byname = {im.name: im for im in rec.images.values() if im.has_pose}


def projector(name):
    im = byname[name]; cam = rec.cameras[im.camera_id]
    K = cam.calibration_matrix(); Rt = im.cam_from_world().matrix()
    return K @ Rt


def triangulate(obs):
    """Linear DLT over all views, then Gauss-Newton on reprojection error; returns point, per-view residuals (px)."""
    Ps = [(projector(n), np.array(xy, float)) for n, xy in obs.items()]
    A = []
    for P, (u, v) in Ps:
        A += [u * P[2] - P[0], v * P[2] - P[1]]
    X = np.linalg.svd(np.array(A))[2][-1]; X = X[:3] / X[3]
    for _ in range(20):
        J, r = [], []
        for P, uv in Ps:
            h = P @ np.append(X, 1); p = h[:2] / h[2]; r += list(p - uv)
            for k in range(2):
                J.append((P[k, :3] * h[2] - P[2, :3] * h[k]) / h[2] ** 2)
        J, r = np.array(J), np.array(r)
        X = X - np.linalg.lstsq(J, r, rcond=None)[0]
    res = {n: round(float(np.hypot(*((P @ np.append(X, 1))[:2] / (P @ np.append(X, 1))[2] - uv))), 2) for (n, _), (P, uv) in zip(obs.items(), Ps)}
    return X, res


def refine():
    """Bundle adjustment over the plausible cameras with the hand-marked corners as extra tracks.
    The SIFT points crowd the facade, so focal length and distance are weakly separated; corners 17 m behind it
    (the scoop) pin that down. Marks count a third as much as SIFT points (about 3 px against 1 px)."""
    from scipy.optimize import least_squares
    from scipy.sparse import lil_matrix
    from scipy.spatial.transform import Rotation
    names = sorted(n for n in ok if n in byname)
    cams = []
    for n in names:
        im = byname[n]; cam = rec.cameras[im.camera_id]; T = im.cam_from_world()
        cams.append(np.r_[Rotation.from_matrix(T.rotation.matrix()).as_rotvec(), T.translation, cam.params[0]])
    pp = [rec.cameras[byname[n].camera_id].params[1:3] for n in names]
    sift, obs = [], []
    ids = {}
    for pid, p in rec.points3D.items():
        el = [(names.index(byname_by_id[e.image_id]), rec.images[e.image_id].points2D[e.point2D_idx].xy) for e in p.track.elements if byname_by_id.get(e.image_id) in names]
        if len(el) >= 2:
            ids[pid] = len(sift); sift.append(p.xyz)
            obs += [(c, ids[pid], xy, 1.0) for c, xy in el]
    lm = []
    for name, o in marks.items():
        o = {n: xy for n, xy in o.items() if n in names}
        if len(o) < 2:
            continue
        X, _ = triangulate(o); k = len(sift); lm.append(name); sift.append(X)
        obs += [(names.index(n), k, np.array(xy, float), 1 / 3) for n, xy in o.items()]
    C, P = len(names), len(sift)
    x0 = np.r_[np.ravel(cams), np.ravel(sift)]
    ci = np.array([o[0] for o in obs]); pi = np.array([o[1] for o in obs]); uv = np.array([o[2] for o in obs]); w = np.array([o[3] for o in obs])
    # Gauge: the first camera's pose and the largest translation coordinate of the second stay fixed (position, rotation, scale).
    free = np.ones(len(x0), bool); free[:6] = False; free[7 + 3 + int(np.argmax(np.abs(x0[10:13])))] = False
    full = x0.copy()
    def expand(z):
        full[free] = z; return full
    def resid_free(z):
        return resid(expand(z))
    def resid(x):
        c = x[:7 * C].reshape(C, 7); X = x[7 * C:].reshape(P, 3)
        R = Rotation.from_rotvec(c[ci, :3]); q = R.apply(X[pi]) + c[ci, 3:6]
        proj = c[ci, 6:7] * q[:, :2] / q[:, 2:3] + np.array(pp)[ci]
        return ((proj - uv) * w[:, None]).ravel()
    A = lil_matrix((2 * len(obs), len(x0)), dtype=int)
    for k, (c, p_) in enumerate(zip(ci, pi)):
        A[2 * k:2 * k + 2, 7 * c:7 * c + 7] = 1; A[2 * k:2 * k + 2, 7 * C + 3 * p_:7 * C + 3 * p_ + 3] = 1
    before = np.abs(resid(x0)).reshape(-1, 2)
    sol = least_squares(resid_free, x0[free], jac_sparsity=A.tocsc()[:, np.flatnonzero(free)], loss='linear', x_scale='jac', max_nfev=400)
    xs = expand(sol.x).copy()
    after = np.abs(resid(xs)).reshape(-1, 2)
    c = xs[:7 * C].reshape(C, 7); X = xs[7 * C:].reshape(P, 3)
    for n, ci_ in zip(names, c):
        K = np.array([[ci_[6], 0, pp[names.index(n)][0]], [0, ci_[6], pp[names.index(n)][1]], [0, 0, 1]])
        projectors[n] = K @ np.c_[Rotation.from_rotvec(ci_[:3]).as_matrix(), ci_[3:6]]
    focal = {n: dict(before=round(float(cams[i][6]), 1), after=round(float(c[i, 6]), 1), hfov_after=round(float(np.degrees(2 * np.arctan(rec.cameras[byname[n].camera_id].width / 2 / c[i, 6]))), 1)) for i, n in enumerate(names)}
    islm = pi >= len(sift) - len(lm)
    stats = dict(sift_px_median_before=round(float(np.median(np.hypot(*before[~islm].T))), 2), sift_px_median_after=round(float(np.median(np.hypot(*after[~islm].T))), 2), focal=focal, status=sol.message)
    return {name: X[len(sift) - len(lm) + i] for i, name in enumerate(lm)}, stats


byname_by_id = {im.image_id: im.name for im in rec.images.values() if im.has_pose}
projectors = {}
_projector = projector
projector = lambda name: projectors.get(name) if name in projectors else _projector(name)
refined, ba = refine()
pts, residuals, used = {}, {}, {}
for name, obs in marks.items():
    obs = {n: xy for n, xy in obs.items() if n in ok and n in byname}
    if len(obs) < 2:
        continue
    pts[name], residuals[name] = triangulate(obs); used[name] = sorted(obs)

d = lambda a, b: float(np.linalg.norm(pts[a] - pts[b]))
# Vertical from the opening jambs, ground from the opening sill.
up = np.mean([pts['opening_top_left'] - pts['opening_bottom_left'], pts['opening_top_right'] - pts['opening_bottom_right']], axis=0); up /= np.linalg.norm(up)
sill = (pts['opening_bottom_left'] + pts['opening_bottom_right']) / 2
height = lambda p: float((pts[p] - sill) @ up)
across = pts['opening_top_right'] - pts['opening_top_left']; across -= (across @ up) * up; across /= np.linalg.norm(across)
out_dir = np.cross(up, across)  # horizontal, normal to the facade
facade = np.mean([pts[k] for k in ['opening_top_left', 'opening_top_right', 'front_top_left', 'front_top_right']], axis=0)
scoop = (pts['scoop_top_left'] + pts['scoop_top_right']) / 2
m = dict(front_width=d('front_top_left', 'front_top_right'),
         opening_width=(d('opening_top_left', 'opening_top_right') + d('opening_bottom_left', 'opening_bottom_right')) / 2,
         opening_height=(height('opening_top_left') + height('opening_top_right')) / 2,
         front_height=(height('front_top_left') + height('front_top_right')) / 2,
         scoop_width=d('scoop_top_left', 'scoop_top_right'),
         scoop_top=(height('scoop_top_left') + height('scoop_top_right')) / 2,
         scoop_depth=abs(float((facade - scoop) @ out_dir)))
model = dict(front_width=11.8, opening_width=6.2, opening_height=3.1, front_height=4.3, scoop_width=4.6, scoop_top=12.56, scoop_depth=16.74)
scale = model['front_width'] / m['front_width']
rows = {k: dict(sfm_units=round(v, 4), metres_if_front_is_11_8=round(v * scale, 2), model=model[k], ratio_to_model=round(v * scale / model[k], 3)) for k, v in m.items()}
# Proportions that need no scale at all.
props = {f'{a}/{b}': dict(photos=round(m[a] / m[b], 3), model=round(model[a] / model[b], 3)) for a, b in
         [('opening_width', 'front_width'), ('opening_height', 'opening_width'), ('front_height', 'front_width'), ('scoop_width', 'opening_width'), ('scoop_top', 'opening_width'), ('scoop_depth', 'opening_width')]}
square = float(np.degrees(np.arccos(abs(across @ (pts['front_top_right'] - pts['front_top_left']) / d('front_top_left', 'front_top_right')))))
out = dict(group=group, cameras=sorted(ok), excluded=excluded, bundle_adjustment=ba, landmarks=used, reprojection_px=residuals,
           max_reprojection_px=max(max(r.values()) for r in residuals.values()),
           checks=dict(front_edge_angle_to_opening_deg=round(square, 2)), measures=rows, proportions=props,
           note='Distances come from COLMAP cameras and hand-marked corners. Metres assume the 11.8 m front width, which itself is inferred; proportions need no scale.')
(ROOT / f'reports/SFM/{group}-measure{TAG}.json').write_text(json.dumps(out, indent=1), encoding='utf-8')
print(json.dumps(dict(ba={k:v for k,v in ba.items() if k!='focal'},focal=ba['focal'],max_px=out['max_reprojection_px'], check=out['checks'], props=props, metres={k: (v['metres_if_front_is_11_8'], v['model']) for k, v in rows.items()}), indent=1))
