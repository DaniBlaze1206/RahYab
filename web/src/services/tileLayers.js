export const TILE_PROVIDERS = [
  {
    id: 'osm-standard',
    name: 'OpenStreetMap',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    subdomains: '',
    maxZoom: 19,
  },
  {
    id: 'osm-hot',
    name: 'OSM روشن (HOT)',
    url: 'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors, HOT',
    subdomains: 'abc',
    maxZoom: 19,
  },
  {
    id: 'esri-street',
    name: 'Esri Street',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri &copy; OpenStreetMap',
    subdomains: '',
    maxZoom: 18,
  },
  {
    id: 'esri-topo',
    name: 'Esri Topo',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri &copy; OpenStreetMap',
    subdomains: '',
    maxZoom: 18,
  },
];