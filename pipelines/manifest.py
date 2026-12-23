"""Write reports/REFERENCE_IMAGE_MANIFEST.json: one record per reference photograph the project knows about.
Sources: ../TMoCA/index.csv (museum, 17 themed folders) with licences from ../TMoCA-Dataset/original/**.json sidecars
(matched by source page), references/geography/metadata/photos.json and commons.json (mountains).
Every image is reference only: texture suitability is always false (AGENT.md). Fields the source does not state stay null."""
import csv, json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TMOCA, DATASET = ROOT.parent / 'TMoCA', ROOT.parent / 'TMoCA-Dataset' / 'original'
sidecars = {}
if DATASET.exists():
    for f in DATASET.rglob('*.json'):
        try:
            j = json.loads(f.read_text(encoding='utf-8'))
            sidecars[j['source']['pageUrl']] = j
        except Exception:
            pass
GEOMETRY = {'نما و محوطه': 'facade massing, openings', 'ورودی و سردر': 'entrance proportions', 'سرسرا و رمپ مرکزی': 'ramp curvature, atrium',
            'نورگیرها و راه‌های ارتباطی': 'scoop and skylight profiles', 'حوض روغن و پای رمپ': 'oil pool, ramp foot', 'پلان و نقشه': 'plan dimensions'}
records = []
if (TMOCA / 'index.csv').exists():
    for row in csv.DictReader(open(TMOCA / 'index.csv', encoding='utf-8-sig')):
        side = sidecars.get(row['صفحه منبع'], {}).get('source', {})
        records.append(dict(
            id=f"TMoCA-{int(row['شناسه']):04d}", set='museum', source_url=row['صفحه منبع'], original=row['فایل آنلاین'],
            author=side.get('author'), license=side.get('license'), local=f"../TMoCA/{row['مسیر']}", sha256=row['SHA256'],
            location=row['فضا'], level=row['تراز'], size=[int(row['عرض']), int(row['ارتفاع'])], camera_angle=None,
            material_category=None, lighting=None,
            geometry_suitability=GEOMETRY.get(row['فضا'], 'context only'), texture_suitability=False,
            confidence='folder classification from ../TMoCA; licence ' + ('from dataset sidecar' if side else 'not found in sidecars')))
for name in ('photos.json', 'commons.json'):
    p = ROOT / 'references/geography/metadata' / name
    if not p.exists():
        continue
    for r in json.loads(p.read_text(encoding='utf-8')):
        records.append(dict(
            id=r.get('title', r['source'].rsplit('/', 1)[-1]), set='mountains', source_url=r['source'], original=r.get('original'),
            author=r.get('author'), license=r.get('license'), local=r.get('local'), sha256=r.get('sha256'),
            location=r.get('location') or ('camera %.5f N %.5f E' % (r['camera_lat'], r['camera_lon']) if r.get('camera_lat') is not None else None),
            level='outside', size=[r['width'], r['height']] if r.get('width') else None,
            camera_angle=r.get('orientation') or (f"camera {r['bearing_museum_to_camera_deg']} deg from the museum, {r['distance_from_museum_km']} km" if r.get('distance_from_museum_km') else None),
            material_category='mountain terrain', lighting=r.get('lighting'), season=r.get('season'), snow=r.get('snow'), mountain=r.get('mountain'),
            geometry_suitability='ridge silhouette check against the DEM' if r.get('suitability') == 'distant-views' else 'landform reading',
            texture_suitability=False, confidence=r.get('confidence')))
out = dict(generated_by='pipelines/manifest.py', count=len(records),
           by_set={s: sum(1 for r in records if r['set'] == s) for s in sorted({r['set'] for r in records})},
           with_licence=sum(1 for r in records if r['license']), rule='Reference only. Never projected, cropped or baked into a texture.',
           records=records)
(ROOT / 'reports/REFERENCE_IMAGE_MANIFEST.json').write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding='utf-8')
print({k: out[k] for k in ('count', 'by_set', 'with_licence')})
