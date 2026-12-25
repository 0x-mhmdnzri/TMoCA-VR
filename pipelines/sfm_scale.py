"""Metric scale for a COLMAP reconstruction from tape or laser lengths (M1 to M9 of reports/SFM/FIELD_CAPTURE_PLAN.md).

python pipelines/sfm_scale.py <name> <lengths.json> [--out=reports/SFM/<name>-scale.json]

lengths.json:
  {"points": {"<point>": {"<photo>": [x, y], ...}, ...},        pixel marks, as in <group>-landmarks.json
   "points_file": "exterior-landmarks.json",                    or reuse a landmark file in reports/SFM
   "exclude": {"<photo>": "reason"},
   "lengths": [{"code": "M2", "from": "<point>", "to": "<point>", "metres": 6.21, "kind": "measured"}, ...]}

Photos are named as in reports/SFM/<name>.json (e.g. "cam01/F0007.jpg"), or by their original file name in folder
mode. Each end point is triangulated from every registered photo that marks it (at least two, lens distortion
removed). Every length then gives a scale factor. With two or more measured lengths, each one is also predicted from
the scale of the others. The plan accepts the scale when every prediction is within 1 %.

kind "measured" means a tape or laser reading on site. kind "model" uses a dimension of build.ts. It only tests
the code path or checks consistency, and it never counts towards acceptance."""
import json, sys
from pathlib import Path
import numpy as np
import pycolmap
import sfm_geom

ROOT = Path(__file__).resolve().parent.parent


def load(name, spec):
    summary = json.loads((ROOT / f'reports/SFM/{name}.json').read_text(encoding='utf-8'))
    rec = pycolmap.Reconstruction(str(ROOT / f'masters/sfm/{name}/sparse/0'))
    points = dict(spec.get('points', {}))
    exclude = dict(spec.get('exclude', {}))
    if spec.get('points_file'):
        extra = json.loads((ROOT / 'reports/SFM' / spec['points_file']).read_text(encoding='utf-8'))
        points = {**extra['points'], **points}; exclude = {**extra.get('exclude', {}), **exclude}
    cams = summary['models'][0]['cameras']
    alias = {c.get('file', c['photo']): c['photo'] for c in cams}
    usable = {c['photo'] for c in cams if c['plausible']} - {alias.get(p, p) for p in exclude}
    byname = {im.name: im for im in rec.images.values() if im.has_pose}
    return rec, byname, points, usable, alias, exclude


def locate(rec, byname, marks, usable, alias):
    views, used = [], []
    for photo, xy in marks.items():
        photo = alias.get(photo, photo)
        if photo in usable and photo in byname:
            im = byname[photo]
            views.append((sfm_geom.projector(rec, im), sfm_geom.undistort(rec, im, xy))); used.append(photo)
    if len(views) < 2:
        return None, used, []
    X, res = sfm_geom.triangulate(views)
    return X, used, res


def run(name, spec_path, out=None):
    spec = json.loads(Path(spec_path).read_text(encoding='utf-8'))
    rec, byname, points, usable, alias, exclude = load(name, spec)
    where = {}
    for p in {e for L in spec['lengths'] for e in (L['from'], L['to'])}:
        X, used, res = locate(rec, byname, points.get(p, {}), usable, alias)
        where[p] = dict(xyz=X, photos=used, residual_px=[round(r, 2) for r in res])
    rows = []
    for L in spec['lengths']:
        a, b = where[L['from']], where[L['to']]
        if a['xyz'] is None or b['xyz'] is None:
            rows.append(dict(**L, model_units=None, scale=None, note='an end point is seen in fewer than two usable photos')); continue
        d = float(np.linalg.norm(a['xyz'] - b['xyz']))
        rows.append(dict(**L, model_units=round(d, 5), scale=L['metres'] / d,
                         worst_residual_px=max(a['residual_px'] + b['residual_px'])))
    ok = [r for r in rows if r['scale']]
    for r in ok:
        others = [o['scale'] for o in ok if o is not r and o['kind'] == r['kind']]
        if others:
            s = float(np.mean(others)); r['predicted_from_others_m'] = round(r['model_units'] * s, 4)
            r['prediction_error'] = round(r['predicted_from_others_m'] / r['metres'] - 1, 4)
    measured = [r for r in ok if r['kind'] == 'measured']
    accepted = len(measured) >= 2 and all(abs(r.get('prediction_error', 1)) < .01 for r in measured)
    scale = float(np.mean([r['scale'] for r in measured])) if measured else None
    for r in rows:
        if r.get('scale'):
            r['scale'] = round(r['scale'], 6)
    result = dict(generated_by='pipelines/sfm_scale.py', reconstruction=name, lengths_file=Path(spec_path).name,
                  photos_used=sorted(usable), photos_excluded=exclude,
                  points={k: dict(photos=v['photos'], residual_px=v['residual_px']) for k, v in where.items()},
                  lengths=rows, measured_lengths=len(measured),
                  metres_per_unit=round(scale, 6) if scale else None, accepted=accepted,
                  rule='accepted only when at least two kind=measured lengths each predict the other within 1 %; '
                       'kind=model lengths come from build.ts and never count')
    target = Path(out) if out else ROOT / f'reports/SFM/{name}-scale.json'
    target.write_text(json.dumps(result, indent=1, ensure_ascii=False), encoding='utf-8')
    for r in rows:
        print(r['code'], r['kind'], r['metres'], 'm ->', r.get('model_units'), 'units, scale', r.get('scale'),
              'predicted', r.get('predicted_from_others_m'), 'error', r.get('prediction_error'))
    print('measured lengths', len(measured), '| accepted' if accepted else '| not accepted', '| written', target.name)
    return result


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    f = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--') and '=' in x)
    run(a[0], a[1], f.get('out'))
