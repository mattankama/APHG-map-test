const fs=require('fs');
// These are plain browser scripts, so load them as globals.
for (const f of ['outlines.js','data.js','countries.js','zones.js','geometry.js','judge.js','modes.js'])
  (0,eval)(fs.readFileSync(__dirname+'/'+f,'utf8').replace(/^const /gm,'var '));
const find=(cat,n)=>POINT_QUIZZES[cat].find(x=>x.name===n);
let fails=0;
function chk(cat,name,label,lat,lng,want){
  const it=find(cat,name);
  // Every ocean point tested here is on open water.
  const got = hitsPlace(it,lat,lng,true);
  const ok = got===want;
  if(!ok) fails++;
  console.log(`${ok?'  ok':'FAIL'}  ${name.padEnd(30)} ${label.padEnd(28)} want=${want?'IN ':'OUT'} got=${got?'IN ':'OUT'}`);
}
console.log('--- RIVERS: points that are genuinely ON the river ---');
chk('rivers','Nile','Cairo',30.05,31.23,true);
chk('rivers','Nile','Khartoum',15.6,32.53,true);
chk('rivers','Nile','Jinja, Uganda (source)',0.43,33.2,true);
chk('rivers','Nile','Aswan',24.09,32.9,true);
chk('rivers','Nile','Lagos (not the Nile)',6.5,3.4,false);
chk('rivers','Nile','Dongola, on the bend',19.2,30.5,true);
chk('rivers','Congo','Lualaba, near its source',-10.0,25.9,true);
chk('rivers','Mississippi','Minneapolis',44.98,-93.27,true);
chk('rivers','Mississippi','New Orleans',29.95,-90.07,true);
chk('rivers','Mississippi','St. Louis',38.63,-90.2,true);
chk('rivers','Mississippi','Denver (not the Miss.)',39.7,-105.0,false);
chk('rivers','Amazon','Manaus',-3.13,-60.02,true);
chk('rivers','Amazon','Iquitos',-3.75,-73.25,true);
chk('rivers','Amazon','Pucallpa, on the Ucayali',-8.38,-74.55,true);
chk('rivers','Amazon','Nevado Mismi, the source',-15.52,-71.69,true);
chk('rivers','Amazon','Bagua, on the Maranon',-5.64,-78.53,true);
chk('rivers','Amazon','Maranon headwaters',-10.1,-76.7,true);
chk('rivers','Amazon','Lima (not the Amazon)',-12.05,-78.5,false);
chk('rivers','Amazon','mouth at Marajo',-0.5,-50.0,true);
chk('rivers','Danube','Vienna',48.21,16.37,true);
chk('rivers','Danube','Budapest',47.5,19.04,true);
chk('rivers','Danube','Belgrade',44.82,20.46,true);
chk('rivers','Danube','Black Sea delta',45.15,29.65,true);
chk('rivers','Rhine','Cologne',50.94,6.96,true);
chk('rivers','Rhine','Basel',47.56,7.59,true);
chk('rivers','Rhine','Rotterdam',51.9,4.1,true);
chk('rivers','Yangtze','Shanghai',31.23,121.47,true);
chk('rivers','Yangtze','Wuhan',30.58,114.3,true);
chk('rivers','Yangtze','Chongqing',29.56,106.55,true);
chk('rivers','Yellow','Lanzhou',36.06,103.8,true);
chk('rivers','Yellow','Jinan',36.67,116.98,true);
chk('rivers','Ganges','Varanasi',25.32,83.0,true);
chk('rivers','Ganges','Patna',25.6,85.14,true);
chk('rivers','Congo','Kinshasa',-4.3,15.3,true);
chk('rivers','Congo','Kisangani',0.52,25.2,true);
chk('rivers','Indus','Sukkur',27.7,68.85,true);
chk('rivers','Indus','Karachi delta',24.1,67.5,true);
chk('rivers','Seine','Paris',48.86,2.35,true);
chk('rivers','Seine','Rouen',49.44,1.1,true);
chk('rivers','Seine','Marseille (not the Seine)',43.3,5.4,false);

// The home map and the answers draw these lines, so they can't cut corners.
for (const [n,line] of Object.entries(COURSES)) {
  const long=Math.max(...line.slice(1).map((b,i)=>haversine(...line[i],...b)));
  check(`${n}: drawn as a real course`,line.length>25&&long<350,`${line.length} points, one ${Math.round(long)} km from the next`);
}

console.log('\n--- MOUNTAINS ---');
chk('mountains','Andes','Aconcagua (Argentina)',-32.65,-70.01,true);
chk('mountains','Andes','Quito (Ecuador)',-0.18,-78.47,true);
chk('mountains','Andes','La Paz (Bolivia)',-16.5,-68.15,true);
chk('mountains','Andes','Patagonia south',-51.0,-73.0,true);
chk('mountains','Andes','Colombia north',10.5,-73.0,true);
chk('mountains','Andes','Rio de Janeiro (not Andes)',-22.9,-43.2,false);
chk('mountains','Himalayas','Everest',27.99,86.93,true);
chk('mountains','Himalayas','Nanga Parbat',35.24,74.59,true);
chk('mountains','Urals','Yekaterinburg',56.8,60.6,true);
chk('mountains','Urals','polar Urals',67.0,65.0,true);
chk('mountains','Alps','Mont Blanc',45.83,6.86,true);
chk('mountains','Alps','Innsbruck',47.27,11.4,true);
chk('mountains','Atlas','Toubkal (Morocco)',31.06,-7.92,true);
chk('mountains','Atlas','Tell Atlas (Algeria)',36.4,2.5,true);
chk('mountains','Atlas','Saharan Atlas (Ain Sefra)',32.75,-0.58,true);
chk('mountains','Atlas','Timimoun (in the Sahara)',29.26,0.23,false);
chk('mountains','Andes','foothills in Bolivia',-18.5,-64.5,true);
chk('mountains','Andes','Buenos Aires (not Andes)',-34.6,-58.4,false);
chk('mountains','Pyrenees','Andorra',42.55,1.55,true);
chk('mountains','Caucasus','Elbrus',43.35,42.44,true);
chk('mountains','Altay','Belukha',49.8,86.6,true);

console.log('\n--- DESERTS / REGIONS ---');
chk('deserts','Sahara','Mauritania west',21.0,-11.0,true);
chk('deserts','Sahara','Egypt east',25.0,29.0,true);
chk('deserts','Sahara','central Algeria',25.0,5.0,true);
chk('deserts','Sahara','Lagos (Sahel/coast)',6.5,3.4,false);
chk('deserts','Sahel','Niamey, Niger',13.5,2.1,true);
chk('deserts','Sahara','Niamey (Sahel)',13.5,2.1,false);
chk('deserts','Sahara','Kano, Nigeria',12.0,8.5,false);
chk('deserts','Sahel','Khartoum area',15.5,32.5,true);
chk('deserts','Gobi','south Mongolia',43.5,105.0,true);
chk('deserts','Kalahari','Botswana',-23.5,23.0,true);
chk('deserts','Great Sandy Desert Australia','WA interior',-21.0,124.0,true);
chk('deserts','Siberia','Yakutsk',62.0,129.7,true);

// The shapes themselves, which the home map draws. Unlike a click, no slack.
function drawn(name,label,lat,lng,want){
  const got=isInOutline(lat,lng,find('deserts',name).outline);
  check(`${name.padEnd(30)} ${label.padEnd(28)} drawn=${want?'IN ':'OUT'}`,got===want);
}
drawn('Sahara','Tamanrasset, Algeria',22.8,5.5,true);
drawn('Sahara','Ghardaia, north Algeria',32.5,3.7,true);
drawn('Sahara','Siwa, Egypt',29.2,25.5,true);
drawn('Sahara','Bend of the Niger',17.2,-1.5,true);
drawn('Sahara','Niamey (Sahel)',13.5,2.1,false);
drawn('Sahara','South Sudan',9.7,31.6,false);
drawn('Sahara','Sinai',29.5,33.8,false);
drawn('Sahara','Algiers',36.7,3.0,false);
drawn('Sahel','Niamey, Niger',13.5,2.1,true);
drawn('Sahel','Mopti, Mali',14.5,-4.2,true);
drawn('Sahel',"N'Djamena, Chad",12.1,15.0,true);
drawn('Sahel','Kassala, Sudan',15.45,36.4,true);
drawn('Sahel','Nubian Desert',20.0,33.0,false);
drawn('Sahel','Abuja, Nigeria',9.1,7.5,false);
drawn('Sahel','Addis Ababa',9.0,38.7,false);
drawn('Gobi','Dalanzadgad, Mongolia',43.6,104.4,true);
drawn('Gobi','Erenhot, China',43.6,112.0,true);
drawn('Gobi','Ulaanbaatar',47.9,106.9,false);
drawn('Gobi','Taklamakan Desert',39.0,83.0,false);
drawn('Gobi','Hami',42.8,93.5,false);
drawn('Kalahari','Central Kalahari reserve',-22.5,23.5,true);
drawn('Kalahari','Tsabong, Botswana',-26.0,22.4,true);
drawn('Kalahari','Etosha, Namibia',-18.8,16.0,false);
drawn('Kalahari','Johannesburg',-26.2,28.0,false);
drawn('Great Sandy Desert Australia','Percival Lakes',-21.3,125.0,true);
drawn('Great Sandy Desert Australia','Alice Springs',-23.7,133.9,false);

console.log('\n--- BODIES OF WATER ---');
chk('bodies_of_water','Arabian Sea','open Arabian Sea',15.0,64.0,true);
chk('bodies_of_water','Arabian Sea','off Kerala, India',9.5,75.3,true);
chk('bodies_of_water','Arabian Sea','equatorial Indian Ocean',-1.0,60.0,false);
chk('bodies_of_water','Bay of Bengal','open bay',15.0,88.0,true);
chk('bodies_of_water','Bay of Bengal','inland India (Deccan)',17.0,78.5,false);
chk('bodies_of_water','Mediterranean Sea','off Barcelona',41.0,3.0,true);
chk('bodies_of_water','Mediterranean Sea','Adriatic Sea',43.0,15.5,true);
chk('bodies_of_water','Mediterranean Sea','off Beirut',33.9,35.0,true);
chk('bodies_of_water','Mediterranean Sea','on the coast at Naples',40.9,14.3,true);
chk('bodies_of_water','Mediterranean Sea','Black Sea',43.0,31.0,false);
chk('bodies_of_water','Mediterranean Sea','Ankara',39.9,32.8,false);
chk('bodies_of_water','Black Sea','off Odesa',45.5,31.0,true);
chk('bodies_of_water','Black Sea','Sea of Azov',46.0,36.5,true);
chk('bodies_of_water','Red Sea','off Jeddah',21.5,38.5,true);
chk('bodies_of_water','Red Sea','Khartoum',15.6,32.5,false);
chk('bodies_of_water','Persian Gulf','off Kuwait',29.0,48.8,true);
chk('bodies_of_water','Persian Gulf','Riyadh',24.7,46.7,false);
chk('bodies_of_water','South China Sea','Gulf of Thailand',10.0,101.0,true);
chk('bodies_of_water','South China Sea','east of the Philippines',12.0,127.0,false);
chk('bodies_of_water','Caribbean Sea','off Jamaica',17.0,-77.0,true);
chk('bodies_of_water','Caribbean Sea','Pacific off Costa Rica',8.0,-86.5,false);
chk('bodies_of_water','Baltic Sea','Gulf of Bothnia',62.0,19.5,true);
chk('bodies_of_water','Baltic Sea','Oslo',59.9,10.75,false);
chk('bodies_of_water','Bering Sea','west of the Date Line',58.0,175.0,true);
chk('bodies_of_water','Bering Sea','east of the Date Line',58.0,-172.0,true);
chk('bodies_of_water','Great Lakes','Lake Superior',47.7,-87.5,true);
chk('bodies_of_water','Great Lakes','Chicago',41.9,-87.7,true);
chk('bodies_of_water','Great Lakes','Minneapolis',45.0,-93.3,false);
chk('bodies_of_water','Lake Chad','a little off, 100 km',12.6,15.4,true);

console.log('\n--- OCEANS ---');
chk('general','Pacific Ocean','off Japan',35.0,150.0,true);
chk('general','Pacific Ocean','either side of the Date Line',10.0,-179.5,true);
chk('general','Pacific Ocean','either side of the Date Line',10.0,179.5,true);
chk('general','Pacific Ocean','Philippine Sea',20.0,130.0,true);
chk('general','Pacific Ocean','off Florida',28.0,-78.0,false);
chk('general','Pacific Ocean','Gulf of Mexico',25.0,-90.0,false);
chk('general','Atlantic Ocean','off Florida',28.0,-78.0,true);
chk('general','Atlantic Ocean','Gulf of Mexico',25.0,-90.0,true);
chk('general','Atlantic Ocean','North Sea',56.0,3.0,true);
chk('general','Atlantic Ocean','off Chile',-35.0,-76.0,false);
chk('general','Atlantic Ocean','Mediterranean Sea',35.0,18.0,false);
chk('general','Indian Ocean','south of Sri Lanka',0.0,80.0,true);
chk('general','Indian Ocean','Arabian Sea',15.0,64.0,true);
chk('general','Indian Ocean','off Japan',25.0,140.0,false);
chk('general','Arctic Ocean','North Pole',89.5,100.0,true);
chk('general','Arctic Ocean','Barents Sea',73.0,40.0,true);
chk('general','Arctic Ocean','off Iceland, south',61.0,-20.0,false);
for (const it of [...POINT_QUIZZES.general,...POINT_QUIZZES.bodies_of_water,...POINT_QUIZZES.deserts].filter(p=>p.lng!==undefined))
  check(`${it.name}: the gold dot is on a right answer`,hitsPlace(it,it.lat,it.lng,true));
// A place left out of outlines.js would stop the quiz on the first click.
for (const it of Object.values(POINT_QUIZZES).flat().filter(p=>p.type==='area'||p.type==='ocean'))
  check(`${it.name}: has an outline`,Boolean(it.outline)&&it.outline.every(r=>r.length>2));

console.log('\n--- TIGRIS / EUPHRATES (must not accept each other) ---');
chk('bodies_of_water','Tigris River','Mosul',36.34,43.13,true);
chk('bodies_of_water','Tigris River','Baghdad',33.31,44.36,true);
chk('bodies_of_water','Tigris River','Raqqa (on the Euphrates)',35.95,39.00,false);
chk('bodies_of_water','Euphrates River','Raqqa',35.95,39.00,true);
chk('bodies_of_water','Euphrates River','Ramadi',33.42,43.30,true);
chk('bodies_of_water','Euphrates River','Mosul (on the Tigris)',36.34,43.13,false);

// ---------------------------------------------------------------
// Spring semester
// ---------------------------------------------------------------
function check(label,ok,detail=''){
  if(!ok) fails++;
  console.log(`${ok?'  ok':'FAIL'}  ${label}${ok||!detail?'':'  '+detail}`);
}
const eq=(label,got,want)=>check(`${label} = ${want}`,got===want,`got ${got}`);

console.log('\n--- COUNTS (against the study guides) ---');
eq('megacities',CITY_QUIZZES.megacities.length,35);
eq('must-know cities',CITY_QUIZZES.must_know.length,21);
eq('pilgrimage sites',CITY_QUIZZES.pilgrimage.length,9);
eq('US cities',CITY_QUIZZES.us_cities.length,31);
eq('chokepoints',CHOKEPOINTS.length,14);
eq('climate zones',ZONE_MAPS.climate.zones.length,13);
eq('agriculture types',ZONE_MAPS.agriculture.zones.length,12);
const countries=Object.values(COUNTRY_NAMES), ranked=Object.values(HDI_TIERS).flat();
const strangers=(l)=>l.filter(n=>!countries.includes(n)), repeats=(l)=>l.filter((n,i)=>l.indexOf(n)!==i);
eq('countries (193 UN members, 3 others, 4 territories)',countries.length,200);
const parts=Object.keys(COUNTRY_PARTS), wholes=Object.values(COUNTRY_PARTS).map(p=>p.of);
check('parts of a country: none is a listed country itself',!parts.some(n=>countries.includes(n)),parts.filter(n=>countries.includes(n)).join());
check('parts of a country: the country is a listed one',!strangers(wholes).length,strangers(wholes).join());
eq('countries across continents',Object.values(CONTINENT_COUNTRIES).flat().length,countries.length);
for (const [k,l] of [['continents',Object.values(CONTINENT_COUNTRIES).flat()],['HDI tiers',ranked],...Object.entries(WORLD_REGIONS)])
  check(`${k}: every name is a country, once`,!strangers(l).length&&!repeats(l).length,[...strangers(l),...repeats(l)].join());
// UNDP Human Development Report 2026, Statistical Annex, Table 1. It has 82
// in the top tier; Hong Kong is the one the map counts as part of China. It has 41
// in the medium tier; the State of Palestine is the one COUNTRY_NAMES leaves out.
eq('HDI countries',ranked.length,191);
eq('very high HDI',HDI_TIERS['Very High'].length,81);
eq('high HDI',HDI_TIERS['High'].length,45);
eq('medium HDI',HDI_TIERS['Medium'].length,40);
eq('low HDI',HDI_TIERS['Low'].length,25);
eq('without an HDI level',countries.filter(n=>!ranked.includes(n)).sort().join(', '),
  'Falkland Is., Greenland, Kosovo, Monaco, New Caledonia, North Korea, Puerto Rico, Taiwan, Vatican City');
// The checkbox that leaves out small islands and city-states
check('small countries: every name is a country, once',!strangers(SMALL_COUNTRIES).length&&!repeats(SMALL_COUNTRIES).length,
  [...strangers(SMALL_COUNTRIES),...repeats(SMALL_COUNTRIES)].join());
eq('small countries',SMALL_COUNTRIES.length,35);
for (const [k,l] of Object.entries(CITY_QUIZZES))
  check(`${k}: no repeated names`,new Set(l.map(c=>c.name)).size===l.length);
const ids=CATEGORIES.flatMap(c=>[c.id,...(c.subs||[]).map(x=>x.id)]);
check('category ids are unique',new Set(ids).size===ids.length);
// Best scores are stored under these ids. Losing one loses somebody's score.
for (const id of ['general','mountains','rivers','deserts','bodies_of_water','regions','us_states','hdi',
  'countries_all','countries_africa','countries_asia','countries_europe','countries_na','countries_sa','countries_oceania'])
  check(`first semester id "${id}" still exists`,ids.includes(id));
// Those with subs are menus, and only quizzes have scores.
check('"hdi" is a quiz, not its menu',!CATEGORIES.some(c=>c.id==='hdi'&&c.subs));

console.log('\n--- COUNTRIES ON THE MAP ---');
// Features as world-atlas has them. Some have no id.
const counts=(name,id,want)=>eq(`${name} counts as`,countryOf({id,properties:{name}}),want);
counts('Afghanistan','004','Afghanistan');
counts('Kosovo',undefined,'Kosovo');
counts('Somaliland',undefined,'Somalia');
counts('N. Cyprus',undefined,'Cyprus');
counts('Hong Kong','344','China');
counts('Macao','446','China');
counts('Åland','248','Finland');
counts('Palestine','275','Israel');
counts('Guam','316',null);
eq('no feature counts as',countryOf(null),null);
eq('a shortened name in full',countryName('Dem. Rep. Congo'),'Democratic Republic of the Congo');
eq('a name that is not shortened',countryName('Chad'),'Chad');
check('every shortened name is a country',!strangers(Object.keys(COUNTRY_FULL_NAMES)).length,strangers(Object.keys(COUNTRY_FULL_NAMES)).join());

console.log('\n--- CITIES: the nearest dot is the right one ---');
// Screen pixels per degree at which a dot 48 px away is still clickable.
const flat=(c)=>[c.lng*Math.cos(toRad(c.lat))*10,-c.lat*10];
for (const [k,l] of Object.entries(CITY_QUIZZES)) {
  const dots=l.map(flat);
  const off=l.filter((c,i)=>nearestDot(dots,dots[i][0]+1,dots[i][1]+1,48)!==i).map(c=>c.name);
  // At 10 px per degree only true neighbors (under 0.3 degrees apart) may collide.
  check(`${k}: a click beside each dot picks that dot`,off.length===0,off.join(', '));
}
eq('a click far from every dot picks nothing',nearestDot([[0,0],[100,0]],50,400,48),-1);

console.log('\n--- CHOKEPOINTS ---');
const cp=(n)=>CHOKEPOINTS.find(c=>c.name===n);
const straits={cat:{type:'waterway'},items:CHOKEPOINTS};
const WORLD_PX=28, ZOOMED_PX=3, PHONE_PX=90; // km per screen pixel: whole world, zoomed in, and whole world on a phone
function strait(name,label,lat,lng,px,want){
  if(!cp(name)) return check(`${name} exists`,false);
  const got=judgeClick(straits,cp(name),{lat,lng,feature:null,kmPerPx:px}).ok;
  check(`${name.padEnd(26)} ${label.padEnd(34)} want=${want?'IN ':'OUT'}`,got===want);
}
strait('Dover Strait','Dover, whole world',51.0,1.45,WORLD_PX,true);
strait('Dover Strait','west end of the Channel',49.2,-4.5,WORLD_PX,false);
strait('Dover Strait','mid Channel, zoomed in',50.0,-1.5,ZOOMED_PX,false);
strait('English Channel','at Dover',51.0,1.45,WORLD_PX,true);
strait('English Channel','off Cherbourg',50.0,-1.6,ZOOMED_PX,true);
strait('Bosphorus & Dardanelles','Istanbul',41.1,29.05,ZOOMED_PX,true);
strait('Bosphorus & Dardanelles','Gallipoli',40.2,26.4,ZOOMED_PX,true);
strait('Bosphorus & Dardanelles','Kerch',45.3,36.5,WORLD_PX,false);
strait('Kerch Strait','Istanbul',41.1,29.05,WORLD_PX,false);
strait('Suez Canal','Ismailia',30.6,32.27,ZOOMED_PX,true);
strait('Suez Canal','Bab el-Mandeb',12.6,43.3,WORLD_PX,false);
strait('Bab el-Mandeb Strait','Perim Island',12.65,43.4,ZOOMED_PX,true);
strait('Strait of Hormuz','Musandam',26.4,56.5,ZOOMED_PX,true);
strait('Strait of Hormuz','Bahrain (wrong end of the Gulf)',26.2,50.5,ZOOMED_PX,false);
strait('Strait of Malacca','off Kuala Lumpur',2.9,101.0,ZOOMED_PX,true);
strait('Taiwan Strait','Penghu',23.6,119.4,ZOOMED_PX,true);
strait('Taiwan Strait','Strait of Malacca',2.9,101.0,WORLD_PX,false);
strait('Panama Canal','Gatun Lake',9.2,-79.9,ZOOMED_PX,true);
strait('Bering Strait','Diomede Islands',65.77,-169.0,ZOOMED_PX,true);
strait('Northwest Passage','Lancaster Sound',74.2,-84.0,ZOOMED_PX,true);
strait('Northwest Passage','Viscount Melville Sound',74.2,-108,ZOOMED_PX,true);
strait('Northwest Passage',"M'Clure Strait",74.7,-119,ZOOMED_PX,true);
strait('Northwest Passage','Queen Maud Gulf',68.4,-102,ZOOMED_PX,true);
strait('Northwest Passage','Baffin Bay',72,-66,ZOOMED_PX,true);
strait('Northwest Passage','off Alaska',71.4,-150,ZOOMED_PX,true);
strait('Northwest Passage','Hudson Bay',60,-85,WORLD_PX,false);
strait('Northwest Passage','Bering Strait',65.77,-169.0,WORLD_PX,false);
strait('Bering Strait','off Point Barrow',71.6,-156.5,WORLD_PX,false);
// Its tolerance is wide, so check the line itself: down the middle of the real straits,
// and not over Prince of Wales Island, whose southern tip it once crossed.
const passage=(lat,lng)=>distanceToLines(cp('Northwest Passage'),lat,lng);
for (const [where,lat,lng] of [['Peel Sound',73.1,-96.3],['Franklin Strait',71.6,-96.7],['Victoria Strait',69.5,-100.1],
  ['Dease Strait',68.85,-107.5],['Coronation Gulf',68.1,-111.5],['Dolphin and Union Strait',69.05,-115],["M'Clure Strait",74.7,-119]])
  check(`Northwest Passage runs through ${where}`,passage(lat,lng)<25,`${Math.round(passage(lat,lng))} km away`);
for (const [where,lat,lng] of [['Prince of Wales Island, its southern tip',71.4,-98.3],['Somerset Island',73,-94],['Cape Bathurst',70.6,-128]])
  check(`Northwest Passage stays clear of ${where}`,passage(lat,lng)>15,`${Math.round(passage(lat,lng))} km away`);
// Drawn as one shape, so no branch may hang loose. A river's starts at a source of its own
// and ends on the main line. A strait's is another way through, so it's on it at both ends.
for (const item of [...Object.values(POINT_QUIZZES).flat(),...CHOKEPOINTS].filter(i=>i.branches)) {
  const isStrait=CHOKEPOINTS.includes(item), touches=(end)=>item.points.some(p=>String(p)===String(end));
  check(`${item.name}: its branches touch the main line${isStrait?' at both ends':' where they join it'}`,
    item.branches.every(b=>touches(b.at(-1))&&(!isStrait||touches(b[0]))));
}
strait('Danish Straits','Oresund, Copenhagen',55.7,12.7,ZOOMED_PX,true);
strait('Strait of Gibraltar','Tarifa',36.0,-5.6,ZOOMED_PX,true);

console.log('\n--- CLIMATE AND AGRICULTURE ZONES (class PDF) ---');
for (const k in ZONE_MAPS) {
  const grid=decodeZoneGrid(ZONE_MAPS[k].grid);
  check(`${k}: grid is 360 rows of 720 cells`,grid.length===360&&grid.every(r=>r.length===720));
}
function zone(map,id,label,lat,lng,want=true){
  const got=zonesAt(map,lat,lng).map(z=>z.id);
  check(`${id.padEnd(22)} ${label.padEnd(30)} want=${want?'IN ':'OUT'}`,got.includes(id)===want,`found ${got.join(', ')||'nothing'}`);
}
zone('climate','arid','central Sahara',24,8);
zone('climate','arid','Alice Springs',-23.7,133.9);
zone('climate','tropical_rainy','Manaus, Amazon',-3.1,-60);
zone('climate','tropical_rainy','central Borneo',0.5,114);
zone('climate','tropical_wet_dry','Brasilia',-15.8,-47.9);
zone('climate','tropical_wet_dry','Flores, Indonesia',-8.6,121);
zone('climate','semiarid','Niamey, Sahel',13.5,2.1);
zone('climate','dry_summer','southern Italy',40,16.3);
zone('climate','dry_summer','Los Angeles',34.1,-118.2);
zone('climate','humid_subtropical','Atlanta',33.75,-84.4);
zone('climate','marine_west','London',51.5,-0.1);
zone('climate','marine_west','Zagreb, Croatia',45.8,16);
zone('climate','marine_west','Tierra del Fuego',-54.3,-68.5);
zone('climate','humid_cont_warm','Chicago',41.9,-87.7);
zone('climate','humid_cont_cool','Moscow',55.8,37.6);
zone('climate','subarctic','Yakutsk, Siberia',62,129.7);
zone('climate','arctic','north coast of Alaska',70.5,-153);
zone('climate','ice_cap','central Greenland',73,-40);
zone('climate','highland','Tibet',32,88);
zone('climate','arid','Amazon is not arid',-3.1,-60,false);
zone('climate','tropical_rainy','Sahara is not rainy',24,8,false);
eq('mid-Pacific has no zone',zonesAt('climate',-30,-130).length,0);
zone('agriculture','pastoral_nomadism','Sahara',21,8);
zone('agriculture','shifting_cultivation','Amazon',-5,-62);
zone('agriculture','wet_rice','Guangdong, China',23.5,113.5);
zone('agriculture','not_wet_rice','central India',22,77);
zone('agriculture','mixed_crop','Iowa',42,-93.5);
zone('agriculture','dairy','Wisconsin',44.5,-89.5);
zone('agriculture','grain','Kansas',38.5,-98.5);
zone('agriculture','grain','North Dakota',47.5,-100);
zone('agriculture','livestock_ranching','Patagonia',-45,-69);
zone('agriculture','livestock_ranching','Australian interior',-26,140);
zone('agriculture','mediterranean','southern Italy',40,16.3);
zone('agriculture','little_none','northern Canada',66,-105);
zone('agriculture','wet_rice','Iowa is not wet rice',42,-93.5,false);

console.log('\n--- US CROPS ---');
const wheat=new Set([...Object.keys(US_CROPS.winter_wheat.states),...Object.keys(US_CROPS.spring_wheat.states)]);
eq('top corn states',Object.keys(US_CROPS.corn.states).length,10);
eq('top wheat states',wheat.size,10);
for (const [k,c] of Object.entries(US_CROPS)) {
  const v=Object.values(c.states);
  check(`${k}: largest first`,v.every((x,i)=>!i||x<=v[i-1]));
}
check('no state left out of Name the crop is a listed one',NOT_ASKED_ABOUT_CROPS.every(s=>!wheat.has(s)&&!(s in US_CROPS.corn.states)));
check('near misses are left out of Name the crop',['Ohio','Oregon'].every(s=>NOT_ASKED_ABOUT_CROPS.includes(s)));

console.log('\n--- CLICKS, AS EACH KIND OF QUIZ JUDGES THEM ---');
// A click as MapView.describe() returns it: in open water, unless it says otherwise.
const click=(o={})=>({x:0,y:0,lng:0,lat:0,feature:null,near:o.feature||null,ring:null,dot:null,crowded:false,dotsCrowded:false,offGlobe:false,kmPerPx:WORLD_PX,...o});
const at=(lat,lng,o)=>click({lat,lng,...o});
const land=(name,id)=>({id,properties:{name}});
// What judgeClick() says, in words. Hints aren't scored, so they can't have an `ok`.
function say(v){
  if(!v) return 'ignored';
  if(v.hint) return `${'ok' in v?'scored, with a ':''}hint: ${v.hint}${v.closer?' (closer)':''}`;
  const ok=v.ok===true?'right':v.ok===false?'wrong':'neither';
  return `${ok}, ${v.picked===null?'nothing':v.picked&&v.picked.name||v.picked}${v.state?`, marks ${v.state}`:''}`;
}
const judged=(label,quiz,item,hit,want)=>eq(label,say(judgeClick({items:[],leftOut:[],...quiz},item,hit)),want);

const waters={cat:{type:'point'},items:POINT_QUIZZES.bodies_of_water}, water=(n)=>find('bodies_of_water',n);
const lines={cat:{type:'point'},items:POINT_QUIZZES.general};
judged('Tigris, at Mosul',waters,water('Tigris River'),at(36.34,43.13),'right, Tigris River');
judged('Euphrates, at Mosul',waters,water('Euphrates River'),at(36.34,43.13),'wrong, Tigris River');
judged('Euphrates, in the Pacific',waters,water('Euphrates River'),at(-30,-130),'wrong, nothing');
// Off Muscat, in the Arabian Sea and close enough to the Persian Gulf
for (const items of [['Persian Gulf','Arabian Sea'],['Arabian Sea','Persian Gulf']].map(l=>l.map(water)))
  judged(`Red Sea, off Muscat, ${items[0].name} first`,{...waters,items},water('Red Sea'),at(25,57.5),'wrong, Arabian Sea');
judged('Equator, on the Tropic of Cancer at sea',lines,find('general','Equator'),at(23.44,-45),'wrong, Tropic of Cancer');
judged('Equator, far from every line',lines,find('general','Equator'),at(45,-40),'wrong, Atlantic Ocean');
judged('Indian Ocean, on the Tropic of Cancer in the Red Sea',lines,find('general','Indian Ocean'),at(22,38),'wrong, nothing');
judged('Indian Ocean, in the Atlantic',lines,find('general','Indian Ocean'),at(35,-40),'wrong, Atlantic Ocean');
// The quiz has four oceans, so these three go on to Antarctica.
for (const [name,lat,lng] of [['Pacific Ocean',-64,-140],['Pacific Ocean',-64,170],['Atlantic Ocean',-63,-20],['Indian Ocean',-64,80]])
  for (const ocean of ['Pacific Ocean','Atlantic Ocean','Indian Ocean'])
    judged(`${ocean}, at ${-lat} S ${lng}`,lines,find('general',ocean),at(lat,lng),ocean===name?`right, ${name}`:`wrong, ${name}`);
judged('Atlantic, off the Azores',lines,find('general','Atlantic Ocean'),at(38.5,-28),'right, Atlantic Ocean');
judged('Atlantic, on the Azores',lines,find('general','Atlantic Ocean'),at(38.5,-28,{feature:land('Portugal','620')}),'wrong, nothing');

// Up to 10 px beside a place is right as well, unless another one is closer
const rivers={cat:{type:'point'},items:POINT_QUIZZES.rivers}, onPhone={kmPerPx:PHONE_PX};
judged('Nile, 5 px beside it on a phone',rivers,find('rivers','Nile'),at(25,28.5,onPhone),'right, Nile');
judged('Nile, as far from it in km on a laptop',rivers,find('rivers','Nile'),at(25,28.5),'wrong, nothing');
judged('Nile, 15 px beside it on a phone',rivers,find('rivers','Nile'),at(25,19,onPhone),'wrong, nothing');
judged('Lake Victoria, 5 px beside it on a phone',waters,water('Lake Victoria'),at(-1,37.5,onPhone),'right, Lake Victoria');
judged('Euphrates, at Mosul on a phone',waters,water('Euphrates River'),at(36.34,43.13,onPhone),'wrong, Tigris River');
judged('Mediterranean, at Ankara on a phone',waters,water('Mediterranean Sea'),at(39.93,32.86,onPhone),'wrong, Black Sea');
judged('Atlantic, on Brazil on a phone',lines,find('general','Atlantic Ocean'),at(-12,-45,{...onPhone,feature:land('Brazil','076')}),'wrong, nothing');

// The nearest wrong place is named, whatever order the questions come in
for (const [quiz,name,where,lat,lng,want] of [
  [rivers,'Seine','at Strasbourg',48.58,7.75,'wrong, Rhine'],[rivers,'Seine','at Ulm',48.4,9.99,'wrong, Danube'],
  [waters,'Red Sea','at Baghdad',33.31,44.36,'wrong, Tigris River']])
  for (const items of [quiz.items,[...quiz.items].reverse()])
    judged(`${name}, ${where}${items===quiz.items?'':', in reverse'}`,{...quiz,items},items.find(i=>i.name===name),at(lat,lng),want);

judged('Suez Canal, at Ismailia',straits,cp('Suez Canal'),at(30.6,32.27),'right, Suez Canal');
judged('Suez Canal, at Cairo, whole world',straits,cp('Suez Canal'),at(30.05,31.23),'right, Suez Canal');
judged('Suez Canal, at Cairo, zoomed in',straits,cp('Suez Canal'),at(30.05,31.23,{kmPerPx:ZOOMED_PX}),'wrong, nothing');
judged('Suez Canal, at Bab el-Mandeb',straits,cp('Suez Canal'),at(12.6,43.3),'wrong, Bab el-Mandeb Strait');
// Abbeville is a little nearer to the Dover Strait, but only the Channel reaches that far.
judged('Suez Canal, at Abbeville, zoomed in',straits,cp('Suez Canal'),at(50.1,1.83,{kmPerPx:ZOOMED_PX}),'wrong, English Channel');
judged('Suez Canal, at Abbeville, whole world',straits,cp('Suez Canal'),at(50.1,1.83),'wrong, Dover Strait');

const cities={cat:{type:'city'},items:CITY_QUIZZES.megacities}, [here,elsewhere]=cities.items;
judged('a city, on its dot',cities,here,click({dot:{item:here}}),`right, ${here.name}`);
judged('a city, on another dot',cities,here,click({dot:{item:elsewhere}}),`wrong, ${elsewhere.name}`);
judged('a city, far from every dot',cities,here,click(),'hint: Click one of the dots.');
judged('a city, on its dot under another',cities,here,click({dot:{item:here},dotsCrowded:true}),`right, ${here.name}`);
judged('a city, on another dot over its own',cities,here,click({dot:{item:elsewhere},dotsCrowded:true}),
  'hint: Several cities are close together here. Pick one now. (closer)');

const world={cat:{type:'country'}}, noSmall={...world,leftOut:SMALL_COUNTRIES}, country=(name)=>({name});
const italy=land('Italy','380'), vatican=land('Vatican','336'), malta=land('Malta','470'), guam=land('Guam','316');
const crowded='hint: Several countries are close together here. Pick one now. (closer)';
judged('Italy, on Italy',world,country('Italy'),click({feature:italy}),'right, Italy');
judged('Malta, on Italy',world,country('Malta'),click({feature:italy}),'wrong, Italy');
judged('Malta, just beside it',world,country('Malta'),click({near:malta}),'right, Malta');
judged('Malta, on its ring',world,country('Malta'),click({ring:malta,near:italy}),'right, Malta');
judged('Italy, in open water',world,country('Italy'),click(),"hint: That's open water. Click a country.");
judged('Italy, on Guam',world,country('Italy'),click({feature:guam}),"hint: This quiz doesn't include Guam.");
judged('Italy, on a name with its own period',world,country('Italy'),click({feature:land('N. Mariana Is.','580')}),
  "hint: This quiz doesn't include N. Mariana Is.");
judged("Italy, on Vatican City's ring in Italy",world,country('Italy'),click({feature:italy,ring:vatican}),'right, Italy');
judged("Vatican City, on its ring in Italy",world,country('Vatican City'),click({feature:italy,ring:vatican}),'right, Vatican City');
judged("France, on Vatican City's ring in Italy",world,country('France'),click({feature:italy,ring:vatican}),'wrong, Vatican City');
judged('Italy, on Italy where it is crowded',world,country('Italy'),click({feature:italy,crowded:true}),'right, Italy');
judged('Malta, on Italy where it is crowded',world,country('Malta'),click({feature:italy,crowded:true}),crowded);
judged('Malta, on its ring where it is crowded',world,country('Malta'),click({ring:malta,crowded:true}),crowded);
judged('Italy, on Malta',world,country('Italy'),click({feature:malta}),'wrong, Malta');
judged('Italy, on Malta when it is left out',noSmall,country('Italy'),click({feature:malta}),"hint: This quiz doesn't include Malta.");
judged('France, on Italy when small ones are left out',noSmall,country('France'),click({feature:italy}),'wrong, Italy');

const states={cat:{type:'state'}};
judged('Utah, on Utah',states,country('Utah'),click({feature:land('Utah')}),'right, Utah');
judged('Utah, on Nevada',states,country('Utah'),click({feature:land('Nevada')}),'wrong, Nevada');
judged('Rhode Island, just beside it',states,country('Rhode Island'),click({near:land('Rhode Island')}),'right, Rhode Island');
judged('Utah, off the coast',states,country('Utah'),click(),'hint: Click one of the states.');
const dc=land('District of Columbia'), maryland=land('Maryland');
judged('D.C., on its ring in Maryland',states,country('District of Columbia'),click({feature:maryland,ring:dc,crowded:true}),'right, District of Columbia');
judged("Maryland, on D.C.'s ring in Maryland",states,country('Maryland'),click({feature:maryland,ring:dc,crowded:true}),'right, Maryland');
judged("Virginia, on D.C.'s ring in Maryland",states,country('Virginia'),click({feature:maryland,ring:dc}),'wrong, District of Columbia');
judged('D.C., on Maryland where it is crowded',states,country('District of Columbia'),click({feature:maryland,crowded:true}),
  'hint: Several states are close together here. Pick one now. (closer)');

const regions={cat:{type:'region'}}, region=(name)=>({name,members:WORLD_REGIONS[name]}), usa=land('United States of America','840');
judged('South Asia, on India',regions,region('South Asia'),click({feature:land('India','356')}),'right, India');
judged('South Asia, on China',regions,region('South Asia'),click({feature:land('China','156')}),'wrong, China');
judged('South Asia, in open water',regions,region('South Asia'),at(5,80),"hint: That's open water. Click a country.");
judged('South Asia, on Guam',regions,region('South Asia'),click({feature:guam}),"hint: This quiz doesn't include Guam.");
judged('Sahel Africa, on Sudan',regions,region('Sahel Africa'),click({feature:land('Sudan','729')}),'right, Sudan');
judged('Sahel Africa, on Eritrea',regions,region('Sahel Africa'),click({feature:land('Eritrea','232')}),'right, Eritrea');
judged('Sahel Africa, on Ethiopia',regions,region('Sahel Africa'),click({feature:land('Ethiopia','231')}),'wrong, Ethiopia');
judged('Sub-Saharan Africa, on Sudan',regions,region('Sub-Saharan Africa'),click({feature:land('Sudan','729')}),'wrong, Sudan');
for (const r of ['Eastern Europe','Former USSR'])
  judged(`${r}, on Russia`,regions,region(r),click({feature:land('Russia','643')}),'right, Russia');
for (const [n,id] of [['United States','840'],['Canada','124'],['Belize','084'],['Guyana','328'],['Jamaica','388'],['Barbados','052']])
  judged(`Anglo-America, on ${n}`,regions,region('Anglo-America'),click({feature:land(n,id)}),`right, ${n}`);
for (const [n,id] of [['Mexico','484'],['Haiti','332'],['Suriname','740'],['Puerto Rico','630'],['Greenland','304']])
  judged(`Anglo-America, on ${n}`,regions,region('Anglo-America'),click({feature:land(n,id)}),`wrong, ${n}`);
const americas=['north_america','south_america'].flatMap(c=>CONTINENT_COUNTRIES[c]);
eq('in the Americas, but in neither Latin America nor Anglo-America',
  americas.filter(n=>!WORLD_REGIONS['Latin America'].includes(n)&&!WORLD_REGIONS['Anglo-America'].includes(n)).sort().join(', '),'Greenland, Suriname');
eq('in both Latin America and Anglo-America',WORLD_REGIONS['Latin America'].filter(n=>WORLD_REGIONS['Anglo-America'].includes(n)).join(),'');
judged('Oceania, on Fiji',regions,region('Oceania'),at(-18,178,{feature:land('Fiji','242')}),'right, Fiji');
judged('Oceania, in its waters',regions,region('Oceania'),at(-10,170),'right, nothing');
judged('Oceania, in its waters past the Date Line',regions,region('Oceania'),at(-10,-150),'right, nothing');
judged('Oceania, on Guam',regions,region('Oceania'),at(13.4,144.8,{feature:guam}),'right, nothing');
judged('Oceania, on Hawaii',regions,region('Oceania'),at(20,-156,{feature:usa}),'wrong, United States');
const inWater="hint: That's open water. Click a country.", near=(name,id)=>({near:land(name,id)});
judged('Oceania, off Palau',regions,region('Oceania'),at(7.5,136),'right, nothing');
judged('Oceania, off Darwin',regions,region('Oceania'),at(-11.5,127),'right, nothing');
judged('Oceania, by Tahiti',regions,region('Oceania'),at(-17,-150),'right, nothing');
judged('Oceania, between Philippine islands',regions,region('Oceania'),at(10.45,123.8,near('Philippines','608')),'wrong, Philippines');
judged('Oceania, just off New Guinea',regions,region('Oceania'),at(-0.8,136,near('Indonesia','360')),'wrong, Indonesia');
judged('Oceania, just off Australia',regions,region('Oceania'),at(-26,113,near('Australia','036')),'right, Australia');
for (const [where,lat,lng] of [['South China Sea',13,114],['off Vietnam',10.5,110.5],['Java Sea',-5,111],['Banda Sea',-5,127],['off Mexico',20,-131]])
  judged(`Oceania, ${where}`,regions,region('Oceania'),at(lat,lng),inWater);
for (const [where,lat,lng] of [['off Japan',30,145],['off Peru',-10,-90],['off Africa',-10,60],['by Antarctica',-60,170]])
  judged(`Oceania, ${where}`,regions,region('Oceania'),at(lat,lng),"hint: That's open water. Click a country.");
judged("Caribbean, in Oceania's waters",regions,region('Caribbean'),at(-10,170),"hint: That's open water. Click a country.");

const climate={cat:{type:'zone',dataKey:'climate'}}, climates=(id)=>ZONE_MAPS.climate.zones.find(z=>z.id===id);
judged('Arid, in the Sahara',climate,climates('arid'),at(24,8),'right, Arid');
judged('Semiarid, in the Sahara',climate,climates('semiarid'),at(24,8),'wrong, Arid');
// Two zones are close enough there, and arid is the closer one.
judged('Dry summer, at Los Angeles',climate,climates('dry_summer'),at(34.1,-118.2),'right, Dry summer subtropical');
judged('Semiarid, at Los Angeles',climate,climates('semiarid'),at(34.1,-118.2),'wrong, Arid');
judged('Arid, in the Pacific',climate,climates('arid'),at(-30,-130),"hint: There's no zone there. Click on land.");

// The corn questions, with these states already found
const crops=(...found)=>({cat:{type:'crop'},items:[{crop:US_CROPS.winter_wheat,state:'Kansas'},
  ...Object.keys(US_CROPS.corn.states).map((_,i)=>({crop:US_CROPS.corn,state:found[i]||null}))]});
const corn={crop:US_CROPS.corn}, onState=(n)=>click({feature:land(n)});
eq('corn states found',statesFound(crops('Indiana','Iowa').items,US_CROPS.corn).join(),'Indiana,Iowa');
judged('corn, on Kansas, found for wheat',crops('Iowa'),corn,onState('Kansas'),'right, Kansas, marks Kansas');
judged('corn, on Nevada',crops(),corn,onState('Nevada'),'wrong, Nevada, marks Iowa');
judged('corn, on Nevada, two found',crops('Illinois','Iowa'),corn,onState('Nevada'),'wrong, Nevada, marks Nebraska');
judged('corn, on Iowa, found',crops('Iowa'),corn,onState('Iowa'),'hint: Iowa is already marked. Find another.');
judged('corn, off the coast',crops(),corn,click(),'hint: Click one of the states.');

// Past the edge of the globe. The place is the nearest one on it, which would often be
// a right answer.
const off=(lat,lng,o)=>at(lat,lng,{offGlobe:true,...o}), fiji=land('Fiji','242');
judged('Date Line, past the edge',lines,find('general','International Date Line'),off(0,-179.999),'ignored');
judged('Date Line, just past the edge',lines,find('general','International Date Line'),at(0,-179.999),'right, International Date Line');
judged("Bering Sea, past the edge by another answer's dot",waters,water('Bering Sea'),off(58,-179.999,{dot:{at:[-178,58]}}),'ignored');
judged('Bering Strait, past the edge',straits,cp('Bering Strait'),off(65.8,-179.999,{kmPerPx:1000}),'ignored');
judged('a city, past the edge',cities,here,off(here.lat,here.lng),'ignored');
judged('a city, past the edge by its dot',cities,here,off(0,179.999,{dot:{item:here}}),`right, ${here.name}`);
judged('Fiji, past the edge',world,country('Fiji'),off(-17,179.999,{near:fiji,dot:{feature:fiji}}),'ignored');
judged('Fiji, past the edge, on its ring',world,country('Fiji'),off(-17,179.999,{ring:fiji}),'right, Fiji');
judged('Tonga, past the edge, on the ring of Fiji',world,country('Tonga'),off(-17,179.999,{ring:fiji}),'wrong, Fiji');
judged('Fiji, past the edge where it is crowded',world,country('Fiji'),off(-17,179.999,{crowded:true}),'ignored');
judged('Utah, past the edge',states,country('Utah'),off(39,-111,{near:land('Utah')}),'ignored');
judged('Oceania, past the edge',regions,region('Oceania'),off(-10,179.999),'ignored');
judged('South Asia, past the edge',regions,region('South Asia'),off(5,179.999),'ignored');
judged('Subarctic, past the edge',climate,climates('subarctic'),off(66,179.999),'ignored');
judged('corn, past the edge',crops(),corn,off(42,-93,{near:land('Iowa')}),'ignored');

console.log('\n--- HOME SCREEN MAPS ---');
// What the home map highlights has to be a right answer: every 10th of the way
// along each edge.
for (const d of POINT_QUIZZES.deserts) {
  const edge=d.outline.flatMap(o=>o.flatMap((a,i)=>Array.from({length:10},(_,n)=>
    a.map((v,k)=>v+(o[(i+1)%o.length][k]-v)*n/10))));
  const off=edge.filter(([lat,lng])=>!hitsPlace(d,lat,lng,false));
  check(`${d.name}: what is highlighted is a right answer`,!off.length,`not at ${off[0]}`);
}
const regionsOf={};
for (const [r,l] of Object.entries(WORLD_REGIONS)) for (const n of l) (regionsOf[n]=regionsOf[n]||[]).push(r);
eq('regions with a color and a place for the name',Object.keys(REGION_LOOKS).sort().join(),Object.keys(WORLD_REGIONS).sort().join());
eq('the Sahel and Sub-Saharan Africa have different colors',REGION_LOOKS['Sahel Africa'].color===REGION_LOOKS['Sub-Saharan Africa'].color,false);
// "Darker countries belong to two" is all the home map can say.
const inThree=Object.keys(regionsOf).filter(n=>regionsOf[n].length>2);
check('no country is in three regions',!inThree.length,inThree.join());
const css=fs.readFileSync(__dirname+'/style.css','utf8');
const shades=new Set(Object.values(regionsOf).map(([r,second])=>`--region-${(REGION_LOOKS[r]||{}).color}${second?'-dark':''}`));
const noColor=[...shades].filter(v=>!css.includes(`${v}:`));
check('every region color is in style.css',!noColor.length,noColor.join());
const badSpots=Object.entries(REGION_LOOKS).filter(([,{at:[lng,lat]}])=>!(Math.abs(lng)<=180&&Math.abs(lat)<=85)).map(([n])=>n);
check('region names are on the map',!badSpots.length,badSpots.join());
// Names as us-atlas has them. A misspelled one would leave its state without a name.
const NORTHEAST=['Connecticut','Delaware','District of Columbia','Maine','Maryland','Massachusetts','New Hampshire',
  'New Jersey','New York','Pennsylvania','Rhode Island','Vermont'];
const notStates=Object.keys(STATE_SPOTS).filter(n=>!NORTHEAST.includes(n));
check('states named off the coast are real ones',!notStates.length,notStates.join());
eq('waters the base map lacks',POINT_QUIZZES.bodies_of_water.filter(p=>p.inland).map(p=>p.name).sort().join(', '),
  'Aral Sea, Great Lakes, Lake Chad, Lake Victoria');

console.log('\n--- THE KINDS OF QUIZ ---');
const quizzes=Object.values(QUIZZES), none=(label,bad)=>check(label,!bad.length,bad.join());
const idsOf=(l)=>l.map(q=>q.id);
// A sub without one already stops modes.js from loading.
none('every category and sub has a kind',idsOf(quizzes.filter(q=>!modeOf(q))));
for (const [k,m] of Object.entries(MODES))
  none(`${k}: has all that a kind needs`,['next','items','title','prompt','show','legend',...(m.choices?['answer']:['clicked'])]
    .filter(f=>m[f]===undefined));
none('every category has a map for the home screen',idsOf(CATEGORIES.filter(c=>!modeOf(c).overview)));
none('every category that shows a number has one',idsOf(CATEGORIES.filter(c=>!modeOf(c).count&&
  (/{n}/.test((c.meta||'{n}')+c.intro)||modeOf(c).subsArePlaces))));
none('every category has a line under its name',idsOf(CATEGORIES.filter(c=>!c.meta&&!c.units)));
none('a sub that stands for its category is one of its own',idsOf(CATEGORIES.filter(c=>c.main&&!c.subs.some(x=>x.id===c.main))));
eq('titles',['megacities','climate_find','countries_all','countries_asia'].map(id=>QUIZZES[id].title).join('; '),
  'Megacities; Climate regions, find the zone; All countries; Countries in Asia');

// The checkbox for small countries. World regions always has them.
eq('quizzes with the checkbox',idsOf(CATEGORIES.filter(c=>modeOf(c).countries)).join(),'countries,development');
const numbered=quizzes.filter(q=>modeOf(q).count&&(!q.parent||modeOf(q).subsArePlaces));
const numbers=(l,leftOut)=>l.map(q=>`${q.id} ${modeOf(q).count(q,leftOut)}`).join(', ');
const [byName,others]=[true,false].map(yes=>numbered.filter(q=>Boolean(modeOf(q).countries)===yes));
eq('countries',numbers(byName,[]),'countries 200, countries_all 200, countries_africa 54, countries_asia 48, countries_europe 45, '+
  'countries_na 25, countries_sa 13, countries_oceania 15, development 191');
eq('countries without the small ones',numbers(byName,SMALL_COUNTRIES),'countries 165, countries_all 165, countries_africa 49, '+
  'countries_asia 45, countries_europe 39, countries_na 16, countries_sa 13, countries_oceania 3, development 159');
const lists={...POINT_QUIZZES,...CITY_QUIZZES,climate:ZONE_MAPS.climate.zones,agriculture:ZONE_MAPS.agriculture.zones,
  chokepoints:CHOKEPOINTS,regions:Object.keys(WORLD_REGIONS)};
eq('other quizzes that show a number',idsOf(others).sort().join(),Object.keys(lists).sort().join());
for (const leftOut of [[],SMALL_COUNTRIES]) {
  const which=leftOut.length?', without small countries':'';
  none(`the others have all that is in the data${which}`,idsOf(others.filter(q=>modeOf(q).count(q,leftOut)!==lists[q.id].length)));
  none(`as many questions as each says${which}`,idsOf(numbered.filter(q=>
    new Set(modeOf(q).items(q,leftOut).map(i=>i.name)).size!==modeOf(q).count(q,leftOut))));
}
none('no question about a country that is left out',idsOf(byName.filter(q=>
  modeOf(q).items(q,SMALL_COUNTRIES).some(i=>SMALL_COUNTRIES.includes(i.name)))));
none('every HDI question has the right answer',MODES.hdi.items(QUIZZES.hdi,[])
  .filter(i=>!HDI_TIERS[MODES.hdi.answer(i)].includes(i.name)).map(i=>i.name));

// The feedback on a phone held sideways, and the list of misses
eq('choices in the middle of a sentence',ZONE_MAPS.agriculture.zones.slice(-4).map(z=>lowerFirst(z.name)).join('; '),
  'livestock ranching; Mediterranean; commercial gardening; little or no agriculture');

// The list of misses says what was right, not only what was asked.
const titled=(kind,item)=>MODES[kind].title(item);
eq('HDI misses name the level',['Cambodia','Norway','Chad']
  .map(name=>titled('hdi',{name})).join('; '),'Cambodia (medium); Norway (very high); Chad (low)');
eq('crop misses name the crops',['South Dakota','Kansas','Illinois','Utah'].map(name=>titled('crop-choice',{name})).join('; '),
  'South Dakota (corn and spring wheat); Kansas (corn and winter wheat); Illinois (corn); Utah (none of these)');
// Deserts are painted, so their legend is for areas. The rest of that kind are dots and lines.
eq('quizzes about places whose answers are areas',idsOf(quizzes.filter(q=>q.type==='point'&&legendOf(q)===AREAS_LEGEND)).join(),'deserts');
eq('and the ones that are dots and lines',quizzes.filter(q=>q.type==='point'&&legendOf(q)===MARKS_LEGEND).length,
  quizzes.filter(q=>q.type==='point').length-1);

stateFeatures.set('Utah',land('Utah')); // indexFeatures() does this from the map
const clicked=quizzes.filter(q=>!q.subs&&!modeOf(q).choices).map(cat=>{
  const items=modeOf(cat).items(cat,[]);
  return {id:cat.id,verdict:judgeClick({cat,items,leftOut:[]},items[0],at(0,0))};
});
none('judge.js knows every kind that is answered by clicking',idsOf(clicked.filter(q=>!q.verdict)));
eq('the kinds that are',Object.keys(MODES).filter(k=>!MODES[k].choices).join(),'point,waterway,city,country,state,region,zone,crop');

// Practice asks only what was missed. So it's only for kinds whose questions can stand
// alone, and the map must not show which those are.
eq('the kinds without practice',Object.keys(MODES).filter(k=>MODES[k].noPractice).join(),'crop');
const promptIn=(cat,items,i)=>{ quiz={cat,items,index:0}; return modeOf(cat).prompt(items[i]); };
none('any one question of the others can be asked alone',idsOf(quizzes.filter(q=>!q.subs&&!modeOf(q).noPractice).filter(cat=>{
  const items=modeOf(cat).items(cat,[]);
  return items.some((item,i)=>promptIn(cat,items,i)!==promptIn(cat,[item],0));
})));
none('a city quiz in practice still has every dot',idsOf(quizzes.filter(q=>q.type==='city').filter(cat=>{
  const all=modeOf(cat).items(cat,[]);
  quiz={cat,all,items:[all[0]],shown:{dots:[]}};
  modeOf(cat).start();
  return all.some(item=>!quiz.shown.dots.some(d=>d.item===item));
})));

// A country is shown closer if it's small on this screen. A phone can be turned during the
// question, and the map can ask again after they have left the quiz.
{
  let shown, size=30;
  const real={color};
  Object.assign(globalThis,{ color:name=>name, startView:()=>quiz.cat&&{whole:true},
    MapView:{ wholeSize:()=>size, centerOf:()=>[0,0], show(scene){ shown=scene; } } });
  quiz={cat:QUIZZES.hdi,now:{fills:[],dots:[]}};
  askAbout([land('Chad')]);
  const viewAt=(px)=>{ size=px; return shown.view().whole?'whole map':'closer'; };
  eq('a country that is large, then small on a turned phone',[viewAt(30),viewAt(15)].join(', '),'whole map, closer');
  quiz=null;
  eq('and once they have left the quiz',[viewAt(30),viewAt(15)].join(', '),'whole map, closer');
  Object.assign(globalThis,{...real,startView:undefined,MapView:undefined});
}
quiz=null;

const dotted=quizzes.filter(q=>['city','waterway'].includes(q.type)); // the others need the map
none('every city and chokepoint is named on the home map',idsOf(dotted.filter(q=>modeOf(q).overview(q,[]).marks.labels.length!==modeOf(q).count(q,[]))));

const keyOf=(q)=>modeOf(q).key(q);
// Columns are separated by |, and what is in one by /
const read=(id)=>keyOf(QUIZZES[id]).columns.map(c=>c.map(({heading,swatches=[],text})=>
  [heading,...swatches.map(s=>s.name),text].filter(Boolean).join('; ')).join(' / ')).join(' | ');
eq('climate key',read('climate'),'Tropical; Tropical rainy; Tropical wet and dry | Dry; Semiarid; Arid | '+
  'Warm Mid-Latitude; Dry summer subtropical; Humid subtropical; Marine west coast | '+
  'Cold Mid-Latitude; Humid continental, warm summer; Humid continental, cool summer; Subarctic | '+
  'Polar; Arctic; Ice cap / Mountains; Highland');
eq('HDI key',read('development'),'Very high, 0.800 and up | High, 0.700 to 0.799 | Medium, 0.550 to 0.699 | Low, below 0.550 | Not in this quiz');
const swatches=[...quizzes.filter(q=>!q.subs).flatMap(q=>legendOf(q)||[]),
  ...CATEGORIES.filter(c=>modeOf(c).key).flatMap(c=>keyOf(c).columns.flat().flatMap(x=>x.swatches||[]))];
none('every color in a legend or key is a zone\'s own or in style.css',
  swatches.filter(({color:c})=>!/^#[0-9a-f]{6}$/.test(c)&&!css.includes(`--${c}:`)).map(s=>`${s.name}: ${s.color}`));

console.log(fails? `\n${fails} FAILURE(S)` : '\nAll checks passed.');
process.exit(fails?1:0);
