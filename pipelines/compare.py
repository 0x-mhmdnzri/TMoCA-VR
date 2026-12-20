from pathlib import Path
from PIL import Image,ImageOps,ImageDraw
import json,numpy as np
root=Path('reports/BEFORE_AFTER_COMPARISONS')
bench={'method':'Benchmark before final 320 m culling and low-angle haze pass. Chrome SwiftShader, 800x500 viewport, mean of three explicit draws with gl.finish per view. Ratios vary. No headset or hardware GPU timings.'}
for stage in ['before','previous','after']:
 bench[stage]=json.loads((root/stage/'stats.json').read_text())
views=list(bench['before'])
sheet=Image.new('RGB',(960,len(views)*300))
for i,k in enumerate(views):
 for j,stage in enumerate(['previous','after']):
  im=Image.open(root/stage/(k+'.jpg'))
  sheet.paste(ImageOps.fit(im,(480,300)),(j*480,i*300))
  ImageDraw.Draw(sheet).text((j*480+10,i*300+10),k+'  /  '+stage,stroke_width=2,stroke_fill='black',font_size=16)
sheet.save(root/'pairs.jpg',quality=91)
for s,views in list(bench.items())[1:]:
 for k,row in views.items():
  im=Image.open(root/s/(k+'.jpg'))
  row.update(width=im.width,height=im.height,brightPercent=round(float((np.asarray(im).min(axis=2)>245).mean()*100),3))
trace=json.loads((root/'after/walk.json').read_text())
bench['walk']={'frames':len(trace),'begin':trace[0],'end':trace[-1],'fields':['x','y','z','exposure']}
(root.parent/'local-revision/PERFORMANCE_BENCHMARKS.json').write_text(json.dumps(bench,indent=2)+'\n')
for k in ['entry','1','5','court']:
 print(k,[(round(bench[s][k]['ms']),bench[s][k]['width'],bench[s][k]['brightPercent']) for s in ['previous','after']])
