import {integrate,table} from './atmosphere'
self.onmessage=({data:[id,el,aod]}:MessageEvent<[string,number,number]>)=>{const r=integrate(el,aod);self.postMessage({id,...r,table:table.slice()})}
