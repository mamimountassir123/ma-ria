/** Builds a self-contained Leaflet page. Tiles: OpenStreetMap (free, attribution required; for heavy
 * production traffic switch to a provider with a free tier, e.g. MapTiler/Stadia — see docs). */
export interface MapItem {
  lat: number; lon: number;
  kind: 'arrow' | 'value' | 'marker';
  deg?: number | null; // arrow rotation (direction the arrow POINTS to)
  label?: string;
  color?: string;
  popup?: string;
  /** Interactive maps only: clicking the marker sends {type:'marker', id} to the app. */
  id?: string;
  /** Labelled items: border colour (e.g. risk level) of the pill. */
  ring?: string;
}

/** Messages sent by an interactive map to the app. */
export type MapEvent =
  | { type: 'bounds'; minLat: number; minLon: number; maxLat: number; maxLon: number; zoom: number }
  | { type: 'click'; lat: number; lon: number }
  | { type: 'marker'; id: string };

/** Messages sent by the app to an interactive map. */
export type MapCommand =
  | { type: 'items'; items: MapItem[] }
  | { type: 'pick'; lat: number; lon: number }
  | { type: 'center'; lat: number; lon: number; zoom?: number };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const clean = (items: MapItem[]) => items.map((i) => ({ ...i, label: i.label ? esc(i.label) : '', popup: i.popup ? esc(i.popup) : '', id: i.id ? esc(i.id) : '' }));

/** Escapes user text before it reaches the map's innerHTML. */
export function mapCommand(c: MapCommand): string {
  return JSON.stringify(c.type === 'items' ? { ...c, items: clean(c.items) } : c);
}

/** Parses a message coming from the map (ignores anything malformed). */
export function parseMapEvent(raw: unknown): MapEvent | null {
  try {
    const d = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const num = (...v: unknown[]) => v.every((x) => typeof x === 'number' && Number.isFinite(x));
    if (d?.type === 'bounds' && num(d.minLat, d.minLon, d.maxLat, d.maxLon, d.zoom)) return d as MapEvent;
    if (d?.type === 'click' && num(d.lat, d.lon)) return d as MapEvent;
    if (d?.type === 'marker' && typeof d.id === 'string' && d.id.length <= 100) return d as MapEvent;
  } catch { /* ignore */ }
  return null;
}

export function buildMapHtml(
  items: MapItem[], center: { lat: number; lon: number }, zoom = 6, rtl = false, unavailableText = 'Carte indisponible.',
  opts: { interactive?: boolean } = {},
): string {
  const data = JSON.stringify(clean(items));
  return `<!DOCTYPE html><html dir="${rtl ? 'rtl' : 'ltr'}"><head><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin=""/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
<style>html,body,#m{height:100%;margin:0;font-family:system-ui,sans-serif}
.a{width:30px;height:30px;display:flex;align-items:center;justify-content:center}
.w{position:absolute;left:0;top:0;transform:translate(-50%,-50%)}
.v{display:inline-flex;align-items:center;gap:2px;background:#fff;border-radius:12px;padding:2px 7px 2px 4px;font-size:12px;font-weight:800;border:1px solid #DCE6EE;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.18);direction:ltr;unicode-bidi:isolate}
.v.r{border-width:2.5px}
.p{width:14px;height:14px;border-radius:7px;border:2px solid #fff;box-shadow:0 0 3px rgba(0,0,0,.4)}
.k{width:22px;height:22px;border-radius:11px 11px 11px 0;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 0 4px rgba(0,0,0,.5);background:#D64545}</style></head>
<body><div id="m"></div><script>
if(typeof L==='undefined'){document.getElementById('m').innerHTML='<p style="padding:16px;color:#5B6B7B">'+${JSON.stringify(esc(unavailableText))}+'</p>';}else{
var interactive=${opts.interactive ? 'true' : 'false'};
var map=L.map('m',{zoomControl:true}).setView([${center.lat},${center.lon}],${zoom});
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:17,attribution:'&copy; OpenStreetMap contributors · données marines Open-Meteo'}).addTo(map);
function send(m){if(!interactive)return;var s=JSON.stringify(m);if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(s);else if(window.parent!==window)window.parent.postMessage(s,'*');}
var layer=L.layerGroup().addTo(map),pick=null;
var pills=[];
function arrow(i,s){return '<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" style="transform:rotate('+(i.deg||0)+'deg);flex:none"><path d="M12 2 L18 14 L13 12 L13 22 L11 22 L11 12 L6 14 Z" fill="'+(i.color||'#0B5C9E')+'"/></svg>';}
function draw(items){layer.clearLayers();pills=[];items.forEach(function(i){
  var html='',pill=false;
  var ring=i.ring?' r" style="border-color:'+i.ring+';color:'+(i.color||'#06325A'):'" style="color:'+(i.color||'#06325A');
  if(i.kind==='arrow'&&!i.label){html='<div class="a">'+arrow(i,26)+'</div>';}
  else if(i.kind==='arrow'){html='<div class="w"><div class="v'+ring+'">'+arrow(i,16)+'<span>'+i.label+'</span></div></div>';pill=true;}
  else if(i.kind==='value'){html='<div class="w"><div class="v'+ring+'"><span style="padding-left:3px">'+i.label+'</span></div></div>';pill=true;}
  else {html='<div class="p" style="background:'+(i.color||'#13B5B1')+'"></div>';}
  var m=L.marker([i.lat,i.lon],{icon:L.divIcon({html:html,className:'',iconSize:pill?[0,0]:[30,30],iconAnchor:pill?[0,0]:[15,15]})}).addTo(layer);
  if(i.popup)m.bindPopup(i.popup);
  if(i.id)m.on('click',function(){send({type:'marker',id:i.id});});
  if(pill)pills.push(m);
});declutter();}
// Hide labels that would overlap a label already shown (first items win). Zoom in to see them all.
function declutter(){var placed=[];pills.forEach(function(m){var el=m.getElement();if(!el)return;var v=el.querySelector('.v');if(!v)return;
  el.style.display='';var p=map.latLngToContainerPoint(m.getLatLng()),w=v.offsetWidth+4,h=v.offsetHeight+4;
  var b={x1:p.x-w/2,x2:p.x+w/2,y1:p.y-h/2,y2:p.y+h/2};
  var hit=placed.some(function(o){return b.x1<o.x2&&b.x2>o.x1&&b.y1<o.y2&&b.y2>o.y1;});
  if(hit)el.style.display='none';else placed.push(b);});}
map.on('zoomend',declutter);
draw(${data});
function bounds(){var b=map.getBounds();send({type:'bounds',minLat:b.getSouth(),minLon:b.getWest(),maxLat:b.getNorth(),maxLon:b.getEast(),zoom:map.getZoom()});}
map.on('moveend',bounds);map.whenReady(function(){setTimeout(bounds,0);});
map.on('click',function(e){send({type:'click',lat:e.latlng.lat,lon:e.latlng.lng});});
window.__bhar=function(d){
  if(d.type==='items')draw(d.items);
  else if(d.type==='pick'){if(pick)map.removeLayer(pick);pick=L.marker([d.lat,d.lon],{icon:L.divIcon({html:'<div class="k"></div>',className:'',iconSize:[22,22],iconAnchor:[11,22]})}).addTo(map);}
  else if(d.type==='center'){map.setView([d.lat,d.lon],d.zoom||map.getZoom());}
};
function onMsg(e){if(e.source&&e.source!==window.parent)return;try{window.__bhar(typeof e.data==='string'?JSON.parse(e.data):e.data);}catch(_){}}
window.addEventListener('message',onMsg);document.addEventListener('message',onMsg);
}
</script></body></html>`;
}
