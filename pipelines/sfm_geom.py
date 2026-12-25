"""Shared geometry for the SfM pipelines: camera projection matrices from a COLMAP reconstruction and
multi-view triangulation (linear DLT, then Gauss-Newton on reprojection error).

Lens distortion is removed from the observations before triangulation, so cameras with radial terms
(SIMPLE_RADIAL, OPENCV) give the same result as pinhole ones."""
import numpy as np


def projector(rec, image):
    """3x4 matrix K [R|t] of a posed image (pinhole part only; see undistort())."""
    cam = rec.cameras[image.camera_id]
    return cam.calibration_matrix() @ image.cam_from_world().matrix()


def undistort(rec, image, xy):
    """Pixel position with the camera's lens distortion removed, in the pinhole image of the same camera."""
    cam = rec.cameras[image.camera_id]
    if cam.model.name in ('SIMPLE_PINHOLE', 'PINHOLE'):
        return np.array(xy, float)
    ray = cam.cam_from_img(np.array(xy, float))
    return (cam.calibration_matrix() @ np.append(ray, 1))[:2]


def triangulate(views):
    """views: list of (P, uv). Returns the 3D point and the reprojection residual of each view in pixels."""
    A = []
    for P, (u, v) in views:
        A += [u * P[2] - P[0], v * P[2] - P[1]]
    X = np.linalg.svd(np.array(A))[2][-1]; X = X[:3] / X[3]
    for _ in range(20):
        J, r = [], []
        for P, uv in views:
            h = P @ np.append(X, 1); p = h[:2] / h[2]; r += list(p - uv)
            for k in range(2):
                J.append((P[k, :3] * h[2] - P[2, :3] * h[k]) / h[2] ** 2)
        X = X - np.linalg.lstsq(np.array(J), np.array(r), rcond=None)[0]
    res = []
    for P, uv in views:
        h = P @ np.append(X, 1); res.append(float(np.hypot(*(h[:2] / h[2] - uv))))
    return X, res
