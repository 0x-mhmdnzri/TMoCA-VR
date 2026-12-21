"""Procedural roughness only. No photographic inputs."""
import cv2,numpy as np
rng=np.random.default_rng(128)
n=1024
def field(w,h):
    return cv2.resize(rng.standard_normal((h,w)),(n,n),interpolation=cv2.INTER_CUBIC)
y,x=np.mgrid[:n,:n]
for name,value in {
    'wood':.79+.08*field(12,512)+.06*np.sin(y*.35+field(7,8)),
    'steel':.74+.12*field(7,n)+.04*field(n,n),
    'frame':.85+.055*field(40,26)+.06*field(n,n),
    'zinc':.78+.1*field(19,5)+.07*field(60,12)-.17*np.exp(-np.minimum(x%256,256-x%256)/7)
}.items():
    assert cv2.imwrite('public/'+name+'-finish.webp',np.uint8(255*np.clip(value,0,1)),[cv2.IMWRITE_WEBP_QUALITY,90])
