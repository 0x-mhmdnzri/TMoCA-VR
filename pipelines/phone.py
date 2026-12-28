"""Reduced texture set for phones and tablets.

Every surface texture in public/ whose longer side exceeds its edge is written again to public/phone/<same path> with that side
reduced to the edge, and its path is listed in src/phone.json. The page serves these copies only on phones (src/device.ts), where
the full set needs more than a mobile browser lets a tab hold (tests/phone_memory.py). Colour maps keep EDGE; normal, roughness
and occlusion maps, whose detail a phone screen shows least, keep DETAIL.

Excluded: the light atlas pages, which are read texel by texel; the HD set; the plan and the reference photographs, which are
interface images and keep their credit; artwork images, which have their own derivative path. A reduced copy is a resampling of
the same source, not new detail; the source's licence applies unchanged (reports/TEXTURE_SOURCE_MAPPING.json).

Usage: python -X utf8 pipelines/phone.py
"""
from PIL import Image
import json, os

EDGE = 1024
DETAIL = 512
DATA = ('-n', '-r', '-ao', '_nor_gl', '_rough')
ROOT = 'public'
SKIP_DIRS = {'hd', 'phone', 'artworks', 'exhibition', 'references'}
SKIP = ('light-', 'plan.', 'ref', 'gallery-light', 'alborz.')
Image.MAX_IMAGE_PIXELS = None

listed = []
for root, dirs, files in os.walk(ROOT):
    dirs[:] = sorted(d for d in dirs if not (root == ROOT and d in SKIP_DIRS))
    for f in sorted(files):
        if not f.lower().endswith(('.jpg', '.jpeg', '.webp', '.png')) or f.startswith(SKIP):
            continue
        src = os.path.join(root, f)
        with Image.open(src) as im:
            w, h = im.size
            edge = DETAIL if os.path.splitext(f)[0].endswith(DATA) else EDGE
            if max(w, h) <= edge:
                continue
            k = edge / max(w, h)
            small = im.convert(im.mode if im.mode in ('RGB', 'RGBA', 'L') else 'RGB').resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
        rel = os.path.relpath(src, ROOT).replace(os.sep, '/')
        dst = os.path.join(ROOT, 'phone', rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        ext = f.lower().rsplit('.', 1)[-1]
        if ext in ('jpg', 'jpeg'):
            small.convert('RGB').save(dst, quality=90, optimize=True)
        elif ext == 'webp':
            small.save(dst, quality=90, method=6)
        else:
            small.save(dst, optimize=True)
        listed.append(rel)
        print(f'{rel}: {w}x{h} -> {small.size[0]}x{small.size[1]}, {os.path.getsize(src)//1024} -> {os.path.getsize(dst)//1024} KB')

json.dump({'edge': EDGE, 'detail': DETAIL, 'files': listed}, open('src/phone.json', 'w'), indent=1)
print(len(listed), 'files listed in src/phone.json')
