"""Compare full-resolution native captures without importing reference imagery."""
from pathlib import Path
import json
import cv2
import numpy as np
root=Path('reports/BEFORE_AFTER_COMPARISONS')
measure={}
for tag in ['baseline-4k','integrated-4k','ridge-4k']:
    folder=root/tag
    data=json.loads((folder/'frames.json').read_text())
    row={'renderer':data.pop('renderer'),'frameMedianMs':{s:round(m['medianMs'],1) for s,m in data.items()}}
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
Path('reports/depth-comparison.json').write_text(json.dumps(measure,indent=1)+'\n')
