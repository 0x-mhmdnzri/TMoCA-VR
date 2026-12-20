"""public/stars.json from the Yale Bright Star Catalogue, 5th ed. (Hoffleit & Warren 1991), V <= 5.6, moved to equinox 2026.5.
Usage: python pipelines/stars.py bsc5-short.json   (JSON edition: github.com/brettonw/YaleBrightStarCatalog)"""
import json,math,re,sys
T=.265;z1,z2,th=[math.radians(v/3600*T) for v in (2306.2181,2306.2181,2004.3109)]   # rigorous rotation, first order terms
out=[]
for s in json.load(open(sys.argv[1],encoding='utf8')):
    if float(s.get('V',9))>5.6:continue
    h,m,q=[float(x) for x in re.findall(r'[\d.]+',s['RA'])];d=[float(x) for x in re.findall(r'[\d.]+',s['Dec'])]
    a=math.radians(15*(h+m/60+q/3600));e=math.radians(d[0]+d[1]/60+d[2]/3600)*(-1 if s['Dec'].startswith('-') else 1)
    A=math.cos(e)*math.sin(a+z1);B=math.cos(th)*math.cos(e)*math.cos(a+z1)-math.sin(th)*math.sin(e);C=math.sin(th)*math.cos(e)*math.cos(a+z1)+math.cos(th)*math.sin(e)
    out+=[round(math.degrees(math.atan2(A,B)+z2)%360,3),round(math.degrees(math.asin(C)),3),float(s['V']),int(s.get('K',6500) or 6500)]
json.dump(out,open('public/stars.json','w'),separators=(',',':'));print(len(out)//4,'stars')
