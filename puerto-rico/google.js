/* Optional Google Maps JavaScript API provider. Never requests a map without a supplied browser key. */
'use strict';
var googleAtlas = (() => {
  const paper = [
    {elementType:'geometry', stylers:[{color:'#f7edda'}]},
    {elementType:'labels.text.fill', stylers:[{color:'#374642'}]},
    {elementType:'labels.text.stroke', stylers:[{color:'#fff9e9'},{weight:3}]},
    {featureType:'administrative.land_parcel', stylers:[{visibility:'off'}]},
    {featureType:'landscape.natural', elementType:'geometry', stylers:[{color:'#e2eacb'}]},
    {featureType:'poi', elementType:'labels', stylers:[{visibility:'off'}]},
    {featureType:'poi.park', elementType:'geometry', stylers:[{color:'#abd9aa'}]},
    {featureType:'road', elementType:'geometry.fill', stylers:[{color:'#fffef7'}]},
    {featureType:'road', elementType:'geometry.stroke', stylers:[{color:'#e4d3bd'}]},
    {featureType:'road', elementType:'labels.text.fill', stylers:[{color:'#614732'}]},
    {featureType:'road.arterial', elementType:'geometry.fill', stylers:[{color:'#ffe3a0'}]},
    {featureType:'road.highway', elementType:'geometry.fill', stylers:[{color:'#ffa981'}]},
    {featureType:'water', elementType:'geometry', stylers:[{color:'#afe3ef'}]},
    {featureType:'water', elementType:'labels.text.fill', stylers:[{color:'#156693'}]}
  ];

  // Maps loads once per page. gm_authFailure is a global callback defined by the API.
  let loading, unauthorized = false;
  const failures = new Set();
  function load(key) {
    if (loading) return loading;
    const previous = window.gm_authFailure;
    window.gm_authFailure = () => {
      unauthorized = true;
      for (const fail of [...failures]) fail();
      previous?.();
    };
    loading = new Promise((resolve, reject) => {
      if (window.google?.maps?.Map) return resolve(window.google.maps);
      const script = document.createElement('script');
      const timeout = setTimeout(reject, 9000);
      window.__puertoRicoMapReady = () => {
        clearTimeout(timeout);
        delete window.__puertoRicoMapReady;
        resolve(window.google.maps);
      };
      script.onerror = () => { clearTimeout(timeout); reject(); };
      script.async = true;
      script.referrerPolicy = 'strict-origin-when-cross-origin';
      script.src = 'https://maps.googleapis.com/maps/api/js?' + new URLSearchParams({
        key, loading:'async', callback:'__puertoRicoMapReady', v:'weekly', region:'PR', language:'es'
      });
      document.head.append(script);
    });
    return loading;
  }

  // OverlayView keeps the illustrated pins as accessible buttons, without a separate map ID.
  function makeOverlay(api, points, opts) {
    return new class extends api.OverlayView {
      onAdd() {
        this.nodes = new Map();
        this.pane = this.getPanes().overlayMouseTarget;
        if (opts.route) {
          this.leaders = document.createElement('div');
          this.getPanes().overlayLayer.append(this.leaders);
        }
      }
      draw() {
        const projection = this.getProjection();
        const groups = [];
        let offsets;
        if (opts.route) {
          this.leaders.replaceChildren();
          const el = this.getMap().getDiv();
          const pixels = points.map(p => projection.fromLatLngToContainerPixel({lat:p.lat,lng:p.lng}));
          offsets = routeSketch.layout(pixels,el.clientWidth,el.clientHeight);
        }
        for (const point of points) {
          const xy = projection.fromLatLngToDivPixel({lat:point.lat, lng:point.lng});
          if (!xy) continue;
          if (opts.route) {
            const offset=offsets[groups.length];
            if (offset.dx || offset.dy) {
              const leader=document.createElement('i');
              const angle=Math.atan2(offset.dy,offset.dx);
              leader.style.cssText='position:absolute;pointer-events:none;height:2px;background:#324170;transform-origin:0 0';
              leader.style.left=xy.x+'px';
              leader.style.top=xy.y+'px';
              leader.style.transform='rotate('+angle+'rad)';
              leader.style.width=Math.hypot(offset.dx,offset.dy)+'px';
              this.leaders.append(leader);
            }
            groups.push({x:xy.x+offset.dx,y:xy.y+offset.dy,items:[point],offset});
            continue;
          }
          const group = groups.find(({x,y}) => Math.hypot(x - xy.x, y - xy.y) < 49);
          if (group) group.items.push(point);
          else groups.push({x:xy.x, y:xy.y, items:[point]});
        }
        const next = new Map();
        for (const [i,{x,y,items,offset}] of groups.entries()) {
          const id = opts.route ? i+'-'+items[0].id : items.map(p => p.id).join(',');
          let button = this.nodes.get(id);
          if (!button) {
            button = document.createElement('button');
            button.className = 'pin';
            button.type = 'button';
            button.title = (opts.route ? (i+1)+' · ' : '') + items.map(p => p.name).join(' · ');
            button.setAttribute('aria-label', button.title);
            button.style.cssText = 'position:absolute;width:41px;height:41px;padding:0;transform:translate(-50%,-50%);cursor:pointer;pointer-events:auto';
            button.innerHTML = opts.route ? routeSketch.pinHTML(items[0],i,opts)
              : opts.art(items[0].art) + (items.length > 1 ? '<b>' + items.length + '</b>' : '');
            button.onclick = () => opts.open(items);
            api.OverlayView.preventMapHitsAndGesturesFrom(button);
            this.pane.append(button);
          }
          button.style.left = Math.round(x) + 'px';
          button.style.top = Math.round(y) + 'px';
          next.set(id, button);
        }
        for (const [id,button] of this.nodes) if (!next.has(id)) button.remove();
        this.nodes = next;
      }
      onRemove() {
        this.leaders?.remove();
        this.nodes?.forEach(button => button.remove());
        this.nodes?.clear();
      }
    }();
  }

  return async function googleAtlas(el, list, opts) {
    const key = opts.key?.trim();
    const noop = () => {};
    if (!key || unauthorized) { opts.fail(); return noop; }
    const mount = document.createElement('div');
    mount.style.cssText = 'width:100%;height:100%';
    el.replaceChildren(mount);
    let map, overlay, markerHome, timer, api, dead = false;
    const paths=[];
    function destroy() {
      if (dead) return;
      dead = true;
      clearTimeout(timer);
      failures.delete(fail);
      if (overlay) overlay.setMap(null);
      if (markerHome) markerHome.setMap(null);
      paths.forEach(path=>path.setMap(null));
      if (map) api.event.clearInstanceListeners(map);
      mount.remove();
    }
    function fail() {
      if (dead) return;
      const current = mount.isConnected;
      destroy();
      if (current) opts.fail();
    }
    failures.add(fail);
    try {
      api = await load(key);
      if (!mount.isConnected || dead) { destroy(); return noop; }
      const [lat,lng] = opts.center;
      map = new api.Map(mount, {
        center:{lat,lng}, zoom:opts.zoom, minZoom:6, maxZoom:20,
        mapTypeId:'roadmap', styles:opts.street ? null : paper,
        disableDefaultUI:true, zoomControl:true, fullscreenControl:true,
        keyboardShortcuts:true, gestureHandling:'cooperative', clickableIcons:false
      });
      timer = setTimeout(fail, 9500);
      api.event.addListenerOnce(map, 'tilesloaded', () => clearTimeout(timer));
      if (opts.route) {
        const credit=document.createElement('a');
        credit.href='https://www.openstreetmap.org/copyright';
        credit.textContent='路线 © OpenStreetMap';
        credit.target='_blank';
        credit.rel='noopener';
        credit.style.cssText='background:#fffc;padding:3px;color:#345;font-size:11px';
        map.controls[api.ControlPosition.LEFT_TOP].push(credit);
        for (const {path,dashed} of routeSketch.plan(list,opts)) {
          const style={map,path:path.map(({lat,lng})=>({lat,lng})),clickable:false};
          paths.push(new api.Polyline({...style,strokeColor:'#fff',strokeWeight:7,strokeOpacity:0.9}));
          paths.push(new api.Polyline({...style,strokeColor:'#174dca',strokeWeight:4,
            strokeOpacity:dashed?0:0.94,icons:dashed?[{icon:{path:'M 0,-1 0,1',strokeOpacity:1,scale:2},repeat:'10px'}]:[]}));
        }
      }
      overlay = makeOverlay(api, list, opts);
      overlay.setMap(map);
      if (typeof houseGoogle==='function' && map.getDiv) markerHome=houseGoogle(map,api)
    } catch {
      fail();
    }
    return destroy;
  };
})();
