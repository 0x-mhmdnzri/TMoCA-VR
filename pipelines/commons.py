"""Collect freely licensed reference photographs of Tehran's mountains from Wikimedia Commons.

Reference only: images are never used as textures and stay out of git (references/geography/**/*.jpg).
Labels come from Commons metadata, EXIF, the date and the solar position. Nothing here is a visual
judgement of the image, so snow and visibility are only set when the title or description says so.
Run: python pipelines/commons.py [max_images]   (needs ephem)
"""
import json, math, re, sys, time, hashlib, html, urllib.parse, urllib.request, urllib.error, datetime as dt
from pathlib import Path
from zoneinfo import ZoneInfo
import ephem

root = Path('references/geography')
site = json.loads(Path('reports/TEHRAN_GEOGRAPHIC_CONFIGURATION.json').read_text())
API = 'https://commons.wikimedia.org/w/api.php'
UA = {'User-Agent': 'TMoCA-reference-collector/1.0 (research script)'}
TEHRAN = ZoneInfo('Asia/Tehran')
QUERIES = ['Tochal Tehran', 'Tehran skyline mountains', 'Alborz mountains Tehran', 'Tehran Alborz snow',
           'Tehran north mountains view', 'Tochal summit', 'Tehran Laleh Park', 'Darband Tehran mountain',
           'Tehran Milad Tower Alborz', 'Tehran clean air mountains', 'Kolakchal', 'Tehran panorama north']
CATEGORIES = ['Category:Tochal', 'Category:Skylines of Tehran', 'Category:Alborz mountains in Tehran Province']
FREE = re.compile(r'^(cc[ -]by(-sa)?[ -]?\d|cc0|public domain|pd)', re.I)
MOUNTAIN = re.compile(r'tochal|alborz|elburz|mountain|kolakchal|darband|darakeh|summit|peak|توچال|البرز|کوه', re.I)


def call(**params):
    params.update(format='json', formatversion=2)
    url = API + '?' + urllib.parse.urlencode(params)
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                data = json.load(r)
            if 'error' not in data:
                return data
        except Exception:
            pass
        time.sleep(5 * 2 ** attempt)
    raise RuntimeError('Commons API failed: ' + url)


def text(meta, key):
    value = meta.get(key, {}).get('value', '')
    return html.unescape(re.sub(r'<[^>]+>', '', str(value))).strip()


def bearing(lat1, lon1, lat2, lon2):
    p1, p2, dl = map(math.radians, (lat1, lat2, lon2 - lon1))
    y = math.sin(dl) * math.cos(p2)
    x = math.cos(p1) * math.sin(p2) - math.sin(p1) * math.cos(p2) * math.cos(dl)
    return (math.degrees(math.atan2(y, x)) + 360) % 360


def distance_km(lat1, lon1, lat2, lon2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lon2 - lon1) / 2) ** 2
    return 12742 * math.asin(math.sqrt(a))


def lighting(when, lat, lon):
    """Sun elevation at the capture time. EXIF times are assumed to be Tehran local time."""
    obs = ephem.Observer()
    obs.lat, obs.lon, obs.date = str(lat), str(lon), when.astimezone(dt.timezone.utc).replace(tzinfo=None)
    sun = ephem.Sun(obs)
    el, morning = math.degrees(sun.alt), math.degrees(sun.az) < 180
    if el < -6: return el, 'nighttime'
    if el < 15: return el, 'sunrise' if morning else 'sunset'   # twilight and golden hour
    return el, 'midday'


def season(day):
    return ['winter', 'spring', 'summer', 'autumn'][day.month % 12 // 3]


def candidates():
    seen = {}
    jobs = [('search', q) for q in QUERIES] + [('category', c) for c in CATEGORIES]
    for kind, q in jobs:
        try:
            if kind == 'search':
                hits = call(action='query', list='search', srnamespace=6, srlimit=50, srsearch=q)['query']['search']
            else:
                hits = call(action='query', list='categorymembers', cmtitle=q, cmtype='file', cmlimit=200)['query']['categorymembers']
        except RuntimeError as e:
            print('skipped', q, e, flush=True)
            continue
        for hit in hits:
            if re.search(r'\.(jpe?g)$', hit['title'], re.I):
                seen.setdefault(hit['title'], q)
        time.sleep(3)
    return seen


def info(titles):
    out = {}
    for i in range(0, len(titles), 40):
        data = call(action='query', prop='imageinfo', titles='|'.join(titles[i:i + 40]),
                    iiprop='url|size|sha1|extmetadata|timestamp', iiurlwidth=3840)
        for page in data['query']['pages']:
            if page.get('imageinfo'):
                out[page['title']] = page['imageinfo'][0]
        time.sleep(1.5)
    return out


def classify(title, query, ii):
    meta = ii.get('extmetadata', {})
    licence = text(meta, 'LicenseShortName')
    if not FREE.match(licence):
        return None
    words = ' '.join([title, text(meta, 'ImageDescription'), text(meta, 'ObjectName'), text(meta, 'Categories')])
    if not MOUNTAIN.search(words):
        return None
    lat, lon = text(meta, 'GPSLatitude'), text(meta, 'GPSLongitude')
    lat, lon = (float(lat), float(lon)) if lat and lon else (None, None)
    raw = text(meta, 'DateTimeOriginal')
    m = re.search(r'(\d{4})[-:](\d\d)[-:](\d\d)(?:[ T](\d\d):(\d\d))?', raw)
    taken, time_source = None, None
    if m and 1990 < int(m[1]) < 2030 and m[2] != '00':
        taken = dt.datetime(int(m[1]), int(m[2]), int(m[3]), int(m[4] or 12), int(m[5] or 0), tzinfo=TEHRAN)
        time_source = 'exif or description' if m[4] else 'date only'
    record = dict(
        title=title, source='https://commons.wikimedia.org/wiki/' + urllib.parse.quote(title.replace(' ', '_')),
        original=ii['url'], width=ii['width'], height=ii['height'], commons_sha1=ii['sha1'],
        author=text(meta, 'Artist') or None, license=licence, license_url=text(meta, 'LicenseUrl') or None,
        credit=text(meta, 'Credit') or None, search_query=query,
        date=taken.date().isoformat() if taken else None, date_source=time_source,
        season=season(taken) if taken else 'unknown',
        camera_lat=lat, camera_lon=lon, mountain=None, time=None, sun_elevation_deg=None, lighting='unknown',
        snow='mentioned' if re.search(r'snow|winter|برف', words, re.I) else 'unclassified',
        visibility='described as clear' if re.search(r'clean|clear|after rain|پاک|صاف', words, re.I) else 'unclassified',
        geology='not assessed', confidence='automatic from Commons metadata; not checked by eye; no calibrated pose')
    for name, pattern in (('Tochal', r'tochal|توچال'), ('Damavand', r'damavand|دماوند'), ('Kolakchal', r'kolakchal'),
                          ('Darband', r'darband'), ('Alborz', r'alborz|elburz|البرز')):
        if re.search(pattern, words, re.I):
            record['mountain'] = name
            break
    if lat is not None:
        km = distance_km(site['latitude'], site['longitude'], lat, lon)
        record.update(distance_from_museum_km=round(km, 2),
                      bearing_museum_to_camera_deg=round(bearing(site['latitude'], site['longitude'], lat, lon), 1))
    if taken and time_source == 'exif or description':
        el, phase = lighting(taken, lat or site['latitude'], lon or site['longitude'])
        record.update(time=taken.strftime('%H:%M'), sun_elevation_deg=round(el, 1), lighting=phase)
    # Folder: camera above the city edge (about 35.80 N) or a summit word means a close mountain view.
    close = (lat is not None and lat > 35.80) or re.search(r'summit|peak|rock|قله', words, re.I)
    city = re.search(r'skyline|city|tower|park|expressway|street|panorama', words, re.I)
    record['suitability'] = 'geological-details' if close and not city else 'distant-views' if city else 'medium-distance'
    return record


def main(limit):
    found = candidates()
    print(len(found), 'candidate files', flush=True)
    meta = info(sorted(found))
    records = []
    for title in sorted(meta):
        r = classify(title, found[title], meta[title])
        if r:
            records.append(r)
    records.sort(key=lambda r: (r['camera_lat'] is None, r['date'] is None, r['title']))
    records = records[:limit]
    (root / 'metadata').mkdir(parents=True, exist_ok=True)
    out = root / 'metadata/commons.json'
    for r in records:
        name = re.sub(r'[^\w.-]+', '_', r['title'][5:])
        path = root / 'mountain-photography' / r['suitability'] / name
        url = r['original'] if r['width'] * r['height'] <= 40e6 else meta[r['title']]['thumburl']
        if not path.exists() and not fetch(url, path):
            r.update(local=None, downloaded=None, sha256=None, download_error='rate limited or unavailable')
        else:
            r.update(local=str(path.as_posix()), downloaded=url, sha256=hashlib.sha256(path.read_bytes()).hexdigest())
        out.write_text(json.dumps(records, indent=1, ensure_ascii=False), encoding='utf-8')
    print(len(records), 'records written,', sum(1 for r in records if r.get('local')), 'images local')


def fetch(url, path):
    """Download politely: back off on 429 and honour Retry-After. Returns False if it never succeeds."""
    path.parent.mkdir(parents=True, exist_ok=True)
    for attempt in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180) as resp:
                path.write_bytes(resp.read())
            time.sleep(4)
            return True
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503):
                return False
            time.sleep(int(e.headers.get('Retry-After') or 0) or 15 * 2 ** attempt)
        except Exception:
            time.sleep(10)
    return False


if __name__ == '__main__':
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 60)
