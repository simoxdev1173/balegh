const $ = (id) => document.getElementById(id);
const statuses = {open: 'Open', progress: 'In progress', resolved: 'Resolved'};
const areas = {'Maârif':[33.582,-7.64],Gauthier:[33.5904,-7.6335],Bourgogne:[33.6,-7.647],Habous:[33.577,-7.606],Anfa:[33.589,-7.664],'Centre Ville':[33.595,-7.613]};
const icons = {Roads:'↗',Lighting:'✦',Cleanliness:'◆','Public spaces':'▦'};
const cities = {
  Casablanca:[33.59,-7.63], Rabat:[34.02,-6.84], Tangier:[35.76,-5.81],
  Marrakech:[31.63,-8.0], Agadir:[30.42,-9.59], Fès:[34.04,-5.0],
  Oujda:[34.68,-1.91], Meknès:[33.89,-5.55], Essaouira:[31.51,-9.77],
  Tétouan:[35.57,-5.37], Ouarzazate:[30.92,-6.91], Nador:[35.17,-2.93],
  Safi:[32.3,-9.23], Laâyoune:[27.15,-13.2], Dakhla:[23.69,-15.94]
};
const sampleCities=['Casablanca','Rabat','Tangier','Marrakech','Agadir','Fès'];
const samples = [
  [1,'Pothole near the market entrance','Roads','Maârif','open',24,'A deep pothole has opened beside the crossing. Bikes and cars are swerving around it.'],
  [2,'Streetlights out on Avenue de France','Lighting','Agdal','progress',18,'Three lamps on the same block have been dark since Monday.'],
  [3,'Overflowing bins by the bus stop','Cleanliness','Iberia','open',12,'Waste has spilled onto the pavement next to the stop.'],
  [4,'Broken bench beside the square','Public spaces','Guéliz','resolved',9,'The damaged bench has been replaced.'],
  [5,'Damaged curb at the crossing','Roads','Talborjt','progress',7,'The broken curb makes the crossing difficult to use with a stroller.'],
  [6,'Loose paving near the station','Roads','Centre Ville','open',5,'Several paving stones move underfoot on the route to the station.']
].map(([id,title,category,area,status,count,description])=>({id,title,category,area,status,count,description,replies:[],city:sampleCities[id-1],center:cities[sampleCities[id-1]]}));
const sampleTopics = [
  {id:1,title:'Which crossings need better lighting?',description:'Share the crossings you avoid after dark so we can compare notes.',replies:['The crossing near the market is especially dark.']},
  {id:2,title:'Saturday cleanup in Bourgogne',description:'I’m planning a morning cleanup near the bus stop. Who can join?',replies:[]}
];
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
const reports = read('balegh-reports', samples);
const topics = read('balegh-topics', sampleTopics);
let filter = 'all';
let selected = 0;
let editing = 'report';
let view = 'reports';
let toastTimer;
const map = $('city-map');


function save() {
  try {
    localStorage.setItem('balegh-reports', JSON.stringify(reports));
    localStorage.setItem('balegh-topics', JSON.stringify(topics));
    return true;
  } catch {
    notice('Browser storage is unavailable. Changes last until you close this page.');
    return false;
  }
}
function notice(message) {
  $('toast').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>{$('toast').textContent='';},4200);
}
function safe(value) {
  const span = document.createElement('span');
  span.textContent = value;
  return span.innerHTML;
}
function button(label, action, id, attributes='') {
  return '<button type="button" data-action="'+action+'" data-id="'+id+'" '+attributes+'>'+label+'</button>';
}
function render() {
  const query = $('search').value.trim().toLocaleLowerCase();
  const visible = reports.filter(r=>(filter==='all'||r.status===filter) &&
    [r.title,r.city,r.area,r.category,r.description].join(' ').toLocaleLowerCase().includes(query));
  if ($('sort').value==='confirmed') visible.sort((a,b)=>b.count-a.count);
  if (!visible.some(r=>r.id===selected)) selected=0;
  $('filters').innerHTML = Object.entries({all:'All reports',...statuses})
    .map(([key,label])=>button(label,'filter',key,'aria-pressed="'+(filter===key)+'"')).join('');
  $('result-count').textContent = visible.length;

  $('report-list').innerHTML = visible.map(r=>'<article class="card '+(selected===r.id?'active':'')+'">'+
    '<div class="card-top"><small>'+icons[r.category]+' '+safe(r.category)+' · '+safe(place(r))+'</small><span class="tag '+r.status+'">'+statuses[r.status]+'</span></div>'+
    '<h3>'+button(safe(r.title),'report',r.id,'class="title"')+'</h3><p>'+safe(r.description)+'</p>'+
    '<div class="actions">'+button('↑ '+r.count+' confirmed','confirm',r.id,'class="'+(r.confirmed?'confirmed':'')+'" aria-pressed="'+Boolean(r.confirmed)+'"')+
    button(r.replies.length+' replies','report',r.id)+button('⌖ Show on map','locate',r.id)+'</div></article>').join('') ||
    '<p class="card">No reports match. Try another search or status.</p>';
  drawPins(visible);
  $('topics').innerHTML = topics.map(r=>'<article class="card"><h3>'+button(safe(r.title),'topic',r.id,'class="title"')+
    '</h3><p>'+safe(r.description)+'</p><div class="actions">'+button(r.replies.length+' replies','topic',r.id)+'</div></article>').join('');
}
function showDetail(kind,id) {
  const item = (kind==='report'?reports:topics).find(r=>r.id===id);
  if (!item) return;
  const meta = kind==='report' ? place(item)+' · '+statuses[item.status] : 'Community discussion';
  $('detail-content').innerHTML='<div class="feed-head"><h2>'+safe(item.title)+'</h2><button type="button" data-close aria-label="Close">✕</button></div>'+
    '<small>'+safe(meta)+'</small><p>'+safe(item.description)+'</p><h3>Replies</h3>'+
    (item.replies.map(reply=>'<p class="card">'+safe(reply)+'</p>').join('')||'<p>No replies yet.</p>')+
    '<form id="reply"><label>Write a reply<textarea name="reply" rows="2" maxlength="500" required></textarea></label><button class="primary">Post reply</button></form>';
  $('reply').onsubmit = event=>{
    event.preventDefault();
    const reply = new FormData(event.currentTarget).get('reply').trim();
    if (!reply) return;
    item.replies.push(reply);
    if(save()) notice('Reply posted');
    render();
    showDetail(kind,id);
    $('reply').querySelector('textarea').focus();
  };
  if (!$('detail').open) $('detail').showModal();
}
function openEditor(kind) {
  editing=kind;
  $('entry-form').reset();
  $('editor-title').textContent=kind==='report'?'Report an issue':'Start a discussion';
  $('publish').textContent=kind==='report'?'Publish report':'Publish discussion';
  $('report-fields').hidden=kind!=='report';
  cityField.required=kind==='report';
  cityField.setCustomValidity('');
  $('editor').showModal();
  if (kind === 'report') startPicker();
}
$('entry-form').onsubmit=event=>{
  event.preventDefault();
  const values=new FormData(event.currentTarget);
  const title=values.get('title').trim();
  const description=values.get('description').trim();
  if (!title||!description) {notice('Enter a title and description.');return;}
  const item={id:Date.now(),title,description,replies:[]};
  if (editing==='report') {
    const city=cityField.value.trim();
    const center=cityCenter();
    if (!city || (!picked && !center)) {
      cityField.setCustomValidity(city?'Place a pin on the map for this town.':'Enter a city or town.');
      cityField.reportValidity();
      return;
    }
    reports.unshift({...item,city,center,category:values.get('category'),area:values.get('area'),status:'open',count:0,point:picked});
    filter='all';
    $('search').value='';
    $('sort').value='latest';
    selected=item.id;
  } else topics.unshift(item);
  if(save()) notice(editing==='report'?'Report published':'Discussion published');
  $('editor').close();
  location.hash=editing==='report'?'reports':'forum';
  render();
};
document.addEventListener('click',event=>{
  const target=event.target.closest('button');
  if (!target) return;
  if (target.hasAttribute('data-new')) openEditor('report');
  if (target.id==='new-topic') openEditor('topic');
  if (target.hasAttribute('data-close')) target.closest('dialog').close();
  const {action,id}=target.dataset;
  const item=reports.find(r=>r.id===Number(id));
  if (action==='filter') {
    filter=id;
    render();
    document.querySelector('#filters [aria-pressed=true]').focus();
  }
  if (action==='report'||action==='topic') showDetail(action,Number(id));
  if (action==='confirm'&&item) {
    item.confirmed=!item.confirmed;
    item.count+=item.confirmed?1:-1;
    save();
    render();
    document.querySelector('[data-action="confirm"][data-id="'+id+'"]').focus();
  }
  if (action==='locate' && item) {
    selectReport(item);
    map.scrollIntoView({block:'nearest'});
  }
});
function route() {
  const requested=location.hash.slice(1);
  view=['map','forum'].includes(requested)?requested:'reports';
  $('workspace').hidden=view==='forum';
  $('forum-panel').hidden=view!=='forum';
  $('workspace').classList.toggle('map-mode',view==='map');
  document.querySelectorAll('nav a').forEach(a=>{
    if(a.hash==='#'+view) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('hashchange',route);
$('search').addEventListener('input',render);
$('sort').addEventListener('change',render);
const streetMap = window.L && L.map(map, {scrollWheelZoom:false}).setView([30.6,-8],5);
const markers = new Map();
let picker, pointer, picked;
const cityField = $('entry-form').elements.city;
$('cities').innerHTML=Object.keys(cities).map(name=>'<option value="'+name+'"></option>').join('');
function cityCenter() {
  const name=Object.keys(cities).find(key=>key.toLowerCase()===cityField.value.trim().toLowerCase());
  return cities[name];
}
function place(item) {
  return [item.city || 'Casablanca',item.area].filter(Boolean).join(' · ');
}
cityField.oninput=()=>{
  cityField.setCustomValidity('');
  if (cityCenter() || !cityField.value) startPicker();
};

function streets(target) {
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom:19,
    attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(target);
}
function startPicker() {
  picked = null;
  if (!streetMap) {
    $('picker').textContent='Map unavailable. Your report will use the selected neighborhood.';
    return;
  }
  if (!picker) {
    picker=L.map('picker',{scrollWheelZoom:false});
    streets(picker);
    picker.on('click',event=>{
      cityField.setCustomValidity('');
      picked=[event.latlng.lat,event.latlng.lng];
      if (pointer) pointer.remove();
      pointer=L.circleMarker(picked,{radius:8,color:'#005349',fillOpacity:1}).addTo(picker);
    });

  }
  if (pointer) pointer.remove();
  const center=cityCenter();
  picker.invalidateSize().setView(center || [30.6,-8],center?13:5);
}
function fitPins() {
  if (!streetMap || !markers.size || !map.clientWidth) return;
  const points=Array.from(markers.values(),marker=>marker.getLatLng());
  streetMap.fitBounds(points,{padding:[36,36],maxZoom:15,animate:false});
}
function selectReport(item) {
  if (!streetMap) return;
  selected=item.id;
  const marker=markers.get(selected);
  streetMap.setView(marker.getLatLng(),Math.max(streetMap.getZoom(),15),{animate:false});
  marker.openPopup();
  for (const row of $('report-list').children) {
    const active=Number(row.querySelector('button')?.dataset.id)===selected;
    row.classList.toggle('active',active);
    if (active) $('report-list').scrollTop=row.offsetTop;
  }
}
function drawPins(visible) {
  if (!streetMap) return;
  const changed=visible.length!==markers.size || visible.some(item=>!markers.has(item.id));
  for (const marker of markers.values()) marker.remove();
  markers.clear();
  const groups=new Map();
  for (const item of visible) {
    const point=item.point || item.center || areas[item.area];
    const key=point.join(',');
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(item);
  }
  for (const group of groups.values()) {
    const first=group[0];
    const icon=L.divIcon({
      className:'place '+first.status,
      html:'<span>'+(group.length>1?group.length:icons[first.category])+'</span>',
      iconSize:[34,34],iconAnchor:[17,34],popupAnchor:[0,-32]
    });
    const marker=L.marker(first.point||first.center||areas[first.area],{icon,title:first.title}).addTo(streetMap);
    marker.bindPopup(group.map(item=>'<small>'+safe(place(item))+(item.point?'':' · Approximate')+'</small>'+
      button(safe(item.title),'report',item.id,'class="title"')).join('<hr>'));
    marker.on('popupopen',event=>{
      event.popup.getElement().onclick=click=>{
        const target=click.target.closest('[data-action=report]');
        if (target) showDetail('report',Number(target.dataset.id));
      };
    });
    marker.on('click',()=>selectReport(first));
    for (const item of group) markers.set(item.id,marker);
  }
  if (changed) fitPins();
  if (selected && markers.has(selected)) markers.get(selected).openPopup();
}
if (streetMap) {
  streets(streetMap);
  $('fit').onclick=fitPins;
  new ResizeObserver(()=>{
    if (map.clientWidth) {
      streetMap.invalidateSize();
      fitPins();
    }
  }).observe(map);
} else {
  map.textContent='Connect to the internet and reload to see the street map.';
  $('fit').disabled=true;
}
route();
render();



// Repeat an eight-point khatam and interlocking diamonds over the ivory canvas.
function tileBackground() {
  const tile=document.createElement('canvas');
  tile.width=tile.height=160;
  const brush=tile.getContext('2d');
  brush.lineWidth=2;
  for (const [x,y] of [[0,0],[160,0],[0,160],[160,160],[80,80]]) {
    brush.save();
    brush.translate(x,y);
    brush.strokeStyle='#00645830';
    for (const radius of [44,32]) {
      brush.beginPath();
      for (let i=0;i<16;i++) {
        const angle=i*Math.PI/8;
        const length=i%2 ? radius*.7654 : radius;
        brush.lineTo(Math.cos(angle)*length,Math.sin(angle)*length);
      }
      brush.closePath();
      brush.stroke();
    }
    brush.fillStyle='#bf742826';
    for (let side=0;side<4;side++) {
      brush.beginPath();
      brush.moveTo(46,0);
      brush.lineTo(56,-10);
      brush.lineTo(66,0);
      brush.lineTo(56,10);
      brush.fill();
      brush.rotate(Math.PI/2);
    }
    brush.restore();
  }
  document.body.style.backgroundImage='url('+tile.toDataURL()+')';
}
tileBackground();
