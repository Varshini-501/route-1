mapboxgl.accessToken = "pk.eyJ1IjoidmFyc2hpbmktNTAxIiwiYSI6ImNtanJ5YTBkODQ3NWYzY3F6MTM2aWw3dXcifQ.8-RbB2q5T3JNbUH1QM4ArQ";


const DRIVER_ID = "driver1";

// ===============================
// MAP INIT
// ===============================
const map = new mapboxgl.Map({
  container: "map",
  style: "mapbox://styles/mapbox/streets-v12",
  center: [78.4867, 17.3850],
  zoom: 14
});

map.addControl(new mapboxgl.NavigationControl());

// ===============================
// STATE
// ===============================
let driverMarker = null;
let destinationCoords = null;
let routeId = "route-main";

// Change destination anytime
const DESTINATION_NAME = "Uppal, Hyderabad";

// ===============================
// HELPERS
// ===============================
async function geocode(place) {
  const res = await fetch(
    `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(place)}.json?access_token=${mapboxgl.accessToken}&limit=1`
  );
  const data = await res.json();
  if (!data.features.length) throw "Location not found";
  return data.features[0].center;
}

async function getRoutes(from, to) {
  const res = await fetch(
    `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${from[0]},${from[1]};${to[0]},${to[1]}?alternatives=true&geometries=geojson&overview=full&access_token=${mapboxgl.accessToken}`
  );
  const data = await res.json();
  return data.routes || [];
}

function drawRoutes(routes) {
  if (!routes.length) return;

  if (map.getLayer(routeId)) map.removeLayer(routeId);
  if (map.getSource(routeId)) map.removeSource(routeId);

  map.addSource(routeId, {
    type: "geojson",
    data: {
      type: "Feature",
      geometry: routes[0].geometry
    }
  });

  map.addLayer({
    id: routeId,
    type: "line",
    source: routeId,
    paint: {
      "line-color": "#22c55e",
      "line-width": 6
    }
  });
}

// ===============================
// GPS TRACKING
// ===============================
navigator.geolocation.watchPosition(
  async pos => {
    const lat = pos.coords.latitude;
    const lng = pos.coords.longitude;

    // Update marker
    if (!driverMarker) {
      driverMarker = new mapboxgl.Marker({ color: "purple" })
        .setLngLat([lng, lat])
        .addTo(map);
      map.setZoom(16);
    } else {
      driverMarker.setLngLat([lng, lat]);
    }

    map.setCenter([lng, lat]);

    // Send live location to backend
    fetch("/api/driver/location", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        driverId: DRIVER_ID,
        lat,
        lng
      })
    });

    // Re-route from CURRENT position
    if (destinationCoords) {
      const routes = await getRoutes([lng, lat], destinationCoords);
      drawRoutes(routes);
    }
  },
  err => {
    alert("Please allow GPS access");
    console.error(err);
  },
  {
    enableHighAccuracy: true,
    maximumAge: 0,
    timeout: 10000
  }
);

// ===============================
// INIT
// ===============================
(async function init() {
  destinationCoords = await geocode(DESTINATION_NAME);
})();
