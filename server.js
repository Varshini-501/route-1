const express = require("express");
const app = express();
app.use(express.json());

app.use(express.static(__dirname));
// ===== GLOBAL SYSTEM STATE =====

// 3 Drivers
const drivers = {
  driver1: {
    id: "driver1",
    name: "Driver 1",
    capacity: 3,
    orders: [],
    location: null
  },
  driver2: {
    id: "driver2",
    name: "Driver 2",
    capacity: 3,
    orders: [],
    location: null
  },
  driver3: {
    id: "driver3",
    name: "Driver 3",
    capacity: 3,
    orders: [],
    location: null
  }
};

// Orders
let orders = [];
let orderIdCounter = 1;
// Calculate distance between two lat/lng points (km)
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
function findNearestDriver(orderLocation) {
  let nearestDriver = null;
  let minDistance = Infinity;

  for (const driver of Object.values(drivers)) {
    // Skip if no location or capacity full
    if (!driver.location) continue;
    if (driver.orders.length >= driver.capacity) continue;

    const d = haversine(
      driver.location.lat,
      driver.location.lng,
      orderLocation.lat,
      orderLocation.lng
    );

    if (d < minDistance) {
      minDistance = d;
      nearestDriver = driver;
    }
  }

  return nearestDriver;
}


// Driver sends live GPS location
app.post("/api/driver/location", (req, res) => {
  const { driverId, lat, lng } = req.body;

  if (!drivers[driverId]) {
    return res.status(400).json({ error: "Invalid driver" });
  }

  drivers[driverId].location = { lat, lng };
  res.json({ success: true });
});

app.post("/api/order", (req, res) => {
  const { address, priority, lat, lng } = req.body;

  const order = {
    id: orderIdCounter++,
    address,
    priority,
    status: "PENDING",
    assignedTo: null,
    location: { lat, lng }
  };

  const nearestDriver = findNearestDriver(order.location);

  if (nearestDriver) {
    order.assignedTo = nearestDriver.id;
    order.status = "ASSIGNED";
    nearestDriver.orders.push(order);
  }

  orders.push(order);
  res.json(order);
});

// View full system state (debug)
app.get("/api/state", (req, res) => {
  res.json({ drivers, orders });
});

// Get orders for a specific driver
app.get("/api/driver/:driverId/orders", (req, res) => {
  const driverId = req.params.driverId;

  if (!drivers[driverId]) {
    return res.status(404).json({ error: "Driver not found" });
  }

  res.json(drivers[driverId].orders);
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
