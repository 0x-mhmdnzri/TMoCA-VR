"""Compare full-resolution native captures without importing reference imagery."""
from pathlib import Path
import json,sys
import cv2
import numpy as np
root=Path('reports/BEFORE_AFTER_COMPARISONS')
measure={}
for tag in sys.argv[1:] or ['baseline-4k','integrated-4k','ridge-4k']:
    folder=root/tag
    data=json.loads((folder/'frames.json').read_text())
    profile=data.pop('profile',None)
    row={'renderer':data.pop('renderer'),'frameMedianMs':{s:round(m['medianMs'],1) for s,m in data.items()}}
    if profile:
        row['profile']=profile
        assert all(v['buffer']==[3840,2160] for v in data.values())
    for stop in data:
        im=cv2.imread(str(folder/(stop+'.png')),0)
        assert im.shape==(2160,3840)
        row[stop]={'lumaMean':round(float(im.mean()),2),'clippedFraction':round(float((im>=254).mean()),5)}
        if stop=='alborz':
            band=im[810:1050,400:3440]
            row[stop]['ridgeBandStdDev']=round(float(band.std()),2)
            row[stop]['ridgeBandMeanAbsSobelX']=round(float(np.abs(cv2.Sobel(band,cv2.CV_32F,1,0)).mean()),2)
    measure[tag]=row
    print(tag,row['alborz'])
output=Path('reports/realism-comparison.json' if sys.argv[1:] else 'reports/depth-comparison.json')
output.write_text(json.dumps(measure,indent=1)+'\n')
