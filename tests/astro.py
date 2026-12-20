"""Compare src/astro.ts with PyEphem (VSOP87 and ELP series by E. C. Downey) and with Python's copy of the IANA zone data.
Writes reports/astronomy-check.json. Needs: pip install ephem tzdata"""
import ephem,json,math,subprocess,random,datetime as dt
from zoneinfo import ZoneInfo
cfg=json.load(open('reports/TEHRAN_GEOGRAPHIC_CONFIGURATION.json'));random.seed(3);deg=180/math.pi;utc=dt.timezone.utc
def seen(pressure=0):
    o=ephem.Observer();o.lat,o.lon,o.elevation=str(cfg['latitude']),str(cfg['longitude']),cfg['altitude_m'];o.pressure=pressure;return o
times=[dt.datetime(2020,1,1,tzinfo=utc)+dt.timedelta(minutes=random.randrange(60*24*365*11)) for _ in range(600)]
days=[(2026,m,21) for m in range(1,13)]+[(2026,12,20),(2024,2,29)]
bright=[(ephem.star(n),n) for n in ('Sirius','Vega','Polaris','Arcturus','Capella','Fomalhaut')]
pos=[];when=ephem.Date('2026/7/1')
for s,_ in bright:s.compute(when,epoch=when);pos.append([s.a_ra*deg,s.a_dec*deg])
local=[dt.datetime(y,m,15,12,tzinfo=utc) for y in (1977,1978,1991,2005,2007,2010,2021,2022,2023,2026) for m in (1,6,10)]
ms=lambda t:int(t.timestamp()*1000)
r=json.loads(subprocess.run(['node','tests/astro.mjs'],input=json.dumps(dict(times=[ms(t) for t in times],days=days,stars=pos,local=[ms(t) for t in local])),capture_output=True,text=True,check=True).stdout)
apart=lambda a,b:math.degrees(ephem.separation((math.radians(a['az']),math.radians(a['el'])),(b.az,b.alt)))
err=dict(sun=[],moon=[],phase=[]);o=seen(880)
for t,s,m in zip(times,r['sun'],r['moon']):
    o.date=ephem.Date(t.replace(tzinfo=None))
    for k,b,x in (('sun',ephem.Sun(o),s),('moon',ephem.Moon(o),m)):
        if b.alt>math.radians(2):err[k].append(apart(x,b))
    err['phase'].append(abs(ephem.Moon(o).phase/100-m['fraction']))
err['stars']=[];o=seen(0)
for t,row in zip(times[:60],r['stars']):
    if not 2026<=t.year<=2027:continue
    o.date=ephem.Date(t.replace(tzinfo=None))
    for (s,_),x in zip(bright,row):
        s.compute(o)
        if s.alt>.05:err['stars'].append(apart(x,s))
zone=ZoneInfo(cfg['timezone']);line=[]
for d,e in zip(days,r['events']):
    for name,body,h in (('sunrise','Sun','-0:50'),('sunset','Sun','-0:50'),('civilDusk','Sun','-6'),('astronomicalDawn','Sun','-18'),('moonrise','Moon','-0:34'),('moonset','Moon','-0:34')):
        o=seen(0);o.horizon=h;o.date=ephem.Date(dt.datetime(*d,tzinfo=zone).astimezone(utc).replace(tzinfo=None));b=getattr(ephem,body)()
        up=name.endswith('rise') or name.endswith('Dawn');t=(o.next_rising if up else o.next_setting)(b,use_center=body=='Sun').datetime().replace(tzinfo=utc)
        if e[name] is None or t-dt.datetime(*d,tzinfo=zone)>dt.timedelta(days=1):continue
        line.append((abs(e[name]/1000-t.timestamp()),name))
out={k:dict(n=len(v),max_deg=round(max(v),4),mean_deg=round(sum(v)/len(v),4)) for k,v in err.items() if k!='phase'}
out['moon_lit_fraction_max_error']=round(max(err['phase']),4)
out['events_max_seconds']={n:round(max(s for s,k in line if k==n)) for n in sorted({k for _,k in line})}
zones=[a-round(t.astimezone(zone).utcoffset().total_seconds()/60) for a,t in zip(r['offset'],local)];out['zone_offset_mismatches']=sum(z!=0 for z in zones)
out['reference']='PyEphem '+ephem.__version__;json.dump(out,open('reports/astronomy-check.json','w'),indent=1);print(json.dumps(out,indent=1))
assert out['sun']['max_deg']<.05 and out['moon']['max_deg']<.3 and out['stars']['max_deg']<.1 and not out['zone_offset_mismatches']
