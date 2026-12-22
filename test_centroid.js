const fs = require('fs');
const topojson = require('topojson-client');
const d3 = require('d3-geo');

const worldTopo = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-110m.json'));
const worldGeo = topojson.feature(worldTopo, worldTopo.objects.countries);

const arg = worldGeo.features.find(f => f.properties.name === 'Argentina');
const projection = d3.geoNaturalEarth1().fitSize([960, 500], { type: "Sphere" });
const pathGen = d3.geoPath(projection);

const centroid = pathGen.centroid(arg);
console.log(centroid);
