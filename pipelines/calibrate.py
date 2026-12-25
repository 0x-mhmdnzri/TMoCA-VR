"""Camera intrinsics from checkerboard photos (step K of reports/SFM/FIELD_CAPTURE_PLAN.md), for sfm.py --calibration.

python pipelines/calibrate.py <dir> <out.json> [--board=9x6] [--square=0.025]
python pipelines/calibrate.py --compare first.json last.json
python pipelines/calibrate.py --selftest

<dir> holds the checkerboard photos of one device and lens. --board counts inner corners (columns x rows). The square
size only matters for the board poses, not for the intrinsics. The output gives the OPENCV model
(fx, fy, cx, cy, k1, k2, p1, p2) in the orientation the photos are seen upright, the RMS reprojection error, the
photos used and the camera key that sfm.py folder mode uses to match it. --compare reports the change in focal length
between two calibrations (acceptance in the plan: below 0.5 %). --selftest renders synthetic boards with a known
camera and checks that the calibration recovers it."""
import json, sys
from pathlib import Path
import numpy as np
import cv2


def corners(path, board):
    from PIL import Image, ImageOps
    im = np.asarray(ImageOps.exif_transpose(Image.open(path)).convert('L'))
    ok, c = cv2.findChessboardCornersSB(im, board, flags=cv2.CALIB_CB_NORMALIZE_IMAGE | cv2.CALIB_CB_EXHAUSTIVE | cv2.CALIB_CB_ACCURACY)
    return im.shape[::-1], (c if ok else None)


def calibrate(views, size, board, square):
    obj = np.zeros((board[0] * board[1], 3), np.float32)
    obj[:, :2] = np.mgrid[0:board[0], 0:board[1]].T.reshape(-1, 2) * square
    rms, K, dist, _, _ = cv2.calibrateCamera([obj] * len(views), views, size, None, None,
                                             flags=cv2.CALIB_FIX_K3, criteria=(cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 200, 1e-10))
    d = dist.ravel()
    return float(rms), [float(K[0, 0]), float(K[1, 1]), float(K[0, 2]), float(K[1, 2]), float(d[0]), float(d[1]), float(d[2]), float(d[3])]


def main(src, out, board=(9, 6), square=.025):
    import sfm
    src = Path(src)
    files = sorted(p for p in src.rglob('*') if p.suffix.lower() in ('.jpg', '.jpeg', '.png'))
    views, used, rejected, size = [], [], [], None
    for p in files:
        s, c = corners(p, board)
        if c is None or (size and s != size):
            rejected.append(p.relative_to(src).as_posix()); continue
        size = s; views.append(c); used.append(p.relative_to(src).as_posix())
    if len(views) < 8:
        sys.exit(f'only {len(views)} usable checkerboard photos (need 8 or more); rejected: {rejected}')
    rms, params = calibrate(views, size, board, square)
    ex = sfm.exif_camera(Path(src) / used[0])
    result = dict(generated_by='pipelines/calibrate.py', opencv=cv2.__version__, model='OPENCV', width=size[0], height=size[1],
                  params=[round(v, 6) for v in params], rms_px=round(rms, 4), board=f'{board[0]}x{board[1]}', square_m=square,
                  photos_used=used, photos_rejected=rejected,
                  camera_key=f"{ex['model']}|{ex['focal_mm']}|{ex['width']}x{ex['height']}", exif=ex)
    Path(out).write_text(json.dumps(result, indent=1, ensure_ascii=False), encoding='utf-8')
    print(f'{len(used)} photos, rms {rms:.3f} px, fx {params[0]:.1f} fy {params[1]:.1f}, rejected {len(rejected)}')


def compare(a, b):
    A, B = (json.loads(Path(p).read_text(encoding='utf-8')) for p in (a, b))
    change = abs(B['params'][0] / A['params'][0] - 1)
    print(f"focal {A['params'][0]:.1f} -> {B['params'][0]:.1f} px, change {100 * change:.3f} % ({'pass' if change < .005 else 'FAIL'}, limit 0.5 %)")
    return change


def selftest(n=16, seed=3):
    """Render a board seen by a known camera from n poses (exact pinhole homographies), add distortion, calibrate."""
    rng = np.random.default_rng(seed)
    board, sq, ppm = (9, 6), .025, 4000
    W, H = 2000, 1500
    K = np.array([[1650., 0, 1012], [0, 1650., 744], [0, 0, 1]]); dist = np.array([-.08, .03, 0, 0, 0])
    tex = np.full((int((board[1] + 3) * sq * ppm), int((board[0] + 3) * sq * ppm)), 255, np.uint8)
    for r in range(board[1] + 1):
        for c in range(board[0] + 1):
            if (r + c) % 2 == 0:
                y, x = int((r + 1) * sq * ppm), int((c + 1) * sq * ppm); tex[y:y + int(sq * ppm), x:x + int(sq * ppm)] = 0
    # texture pixel -> board metres, with the first inner corner at the origin
    S = np.array([[1 / ppm, 0, -2 * sq], [0, 1 / ppm, -2 * sq], [0, 0, 1]])
    views, images = [], []
    while len(views) < n:
        rvec = rng.uniform(-.5, .5, 3); R = cv2.Rodrigues(rvec)[0]
        t = np.array([rng.uniform(-.12, .04), rng.uniform(-.1, .02), rng.uniform(.45, .8)])
        Hm = K @ np.column_stack([R[:, 0], R[:, 1], t]) @ S
        ideal = cv2.warpPerspective(tex, Hm, (W, H), borderValue=128)
        # distort: for every distorted pixel find the ideal pixel it shows
        u, v = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
        pts = cv2.undistortPoints(np.stack([u.ravel(), v.ravel()], 1)[:, None], K, dist, P=K).reshape(H, W, 2)
        img = cv2.remap(ideal, pts[..., 0], pts[..., 1], cv2.INTER_LINEAR, borderValue=128)
        ok, c = cv2.findChessboardCornersSB(img, board, flags=cv2.CALIB_CB_NORMALIZE_IMAGE | cv2.CALIB_CB_ACCURACY)
        if ok:
            views.append(c); images.append(img)
    rms, p = calibrate(views, (W, H), board, sq)
    err = dict(fx=p[0] / K[0, 0] - 1, fy=p[1] / K[1, 1] - 1, cx_px=p[2] - K[0, 2], cy_px=p[3] - K[1, 2], k1=p[4] - dist[0], k2=p[5] - dist[1])
    print(f'selftest: {n} synthetic views, rms {rms:.3f} px;', {k: round(v, 5) for k, v in err.items()})
    ok = abs(err['fx']) < .005 and abs(err['fy']) < .005 and abs(err['cx_px']) < 5 and abs(err['cy_px']) < 5 and abs(err['k1']) < .02
    # The same views through the file path: write them as PNG, calibrate the folder, compare with the direct result.
    import tempfile
    with tempfile.TemporaryDirectory() as d:
        for i, img in enumerate(images):
            cv2.imwrite(f'{d}/board-{i:02d}.png', img)
        main(d, f'{d}/calib.json', board, sq)
        F = json.loads(Path(f'{d}/calib.json').read_text(encoding='utf-8'))
        same = abs(F['params'][0] / p[0] - 1) < 1e-4 and len(F['photos_used']) == n
        print('file path:', len(F['photos_used']), 'photos, fx', F['params'][0], 'same as direct' if same else 'DIFFERENT')
    ok = ok and same
    print('selftest', 'pass' if ok else 'FAIL')
    return ok


if __name__ == '__main__':
    sys.path.insert(0, str(Path(__file__).parent))
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    f = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--') and '=' in x)
    if '--selftest' in sys.argv:
        sys.exit(0 if selftest() else 1)
    elif '--compare' in sys.argv:
        compare(*a)
    else:
        main(a[0], a[1], tuple(int(v) for v in f.get('board', '9x6').split('x')), float(f.get('square', .025)))
