const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// CORS: lock down to configured origins in production, else allow all (demo).
const allowed = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
app.use(cors(allowed.length ? { origin: allowed } : {}));
app.use(express.json());

const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

// In-memory database
let db = {
  products: [],
  sales: { totalRevenue: 0, totalProfit: 0 },
  orders: []
};

// Initial default seed (in case db.json is reset)
const DEFAULT_PRODUCTS = [
  {
    id: "prod-1",
    name: "NVIDIA GeForce RTX 4090 24GB Founders Edition",
    category: "GPU",
    price: 1599,
    cost: 1200,
    stock: 8,
    specs: "24GB GDDR6X, CUDA Cores: 16384, Boost Clock: 2.52 GHz, PCIe 4.0",
    image: "https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&q=80&w=800"
  },
  {
    id: "prod-2",
    name: "AMD Ryzen 7 7800X3D 8-Core Processor",
    category: "CPU",
    price: 399,
    cost: 290,
    stock: 15,
    specs: "8 Cores / 16 Threads, 3D V-Cache Technology, Boost Clock: 5.0 GHz, TDP: 120W",
    image: "https://images.unsplash.com/photo-1591405351990-4726e331f141?auto=format&fit=crop&q=80&w=800"
  },
  {
    id: "prod-3",
    name: "Intel Core i9-14900K 24-Core Processor",
    category: "CPU",
    price: 549,
    cost: 420,
    stock: 10,
    specs: "24 Cores (8 P-cores + 16 E-cores) / 32 Threads, Max Turbo: 6.0 GHz, LGA1700",
    image: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&q=80&w=800"
  },
  {
    id: "prod-4",
    name: "Corsair Vengeance RGB DDR5 32GB (2x16GB) 6000MHz",
    category: "RAM",
    price: 129,
    cost: 90,
    stock: 25,
    specs: "32GB Kit (2x16GB), DDR5-6000, CL30 Latency, Intel XMP 3.0, Customizable RGB",
    image: "https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&q=80&w=800"
  },
  {
    id: "prod-5",
    name: "Samsung 990 Pro 2TB NVMe M.2 SSD",
    category: "SSD",
    price: 179,
    cost: 130,
    stock: 20,
    specs: "2TB Storage, PCIe Gen4 x4, Read speed up to 7450 MB/s, Write speed up to 6900 MB/s",
    image: "https://images.unsplash.com/photo-1597852074816-d933c4d2b988?auto=format&fit=crop&q=80&w=800"
  },
  {
    id: "prod-6",
    name: "ASUS ROG Maximus Z790 Dark Hero",
    category: "Motherboard",
    price: 649,
    cost: 480,
    stock: 6,
    specs: "ATX Motherboard, LGA1700 Socket, DDR5, Wi-Fi 7, PCIe 5.0, 20+1+2 Power Stages",
    image: "https://images.unsplash.com/photo-1614624532983-4ce03382d63d?auto=format&fit=crop&q=80&w=800"
  },
  {
    id: "prod-7",
    name: "Lian Li O11 Dynamic EVO Mid-Tower Case",
    category: "Case",
    price: 169,
    cost: 120,
    stock: 12,
    specs: "Mid-Tower, Dual Chamber Chassis, Tempered Glass Panels, Configurable Layout",
    image: "https://images.unsplash.com/photo-1626218174358-7769486c4b79?auto=format&fit=crop&q=80&w=800"
  },
  {
    id: "prod-8",
    name: "Corsair RM1000x 1000W 80+ Gold Modular PSU",
    category: "PSU",
    price: 189,
    cost: 140,
    stock: 15,
    specs: "1000 Watt, 80 Plus Gold Certified, Fully Modular, Magnetic Levitation Fan",
    image: "https://images.unsplash.com/photo-1625842268584-8f32903a687a?auto=format&fit=crop&q=80&w=800"
  }
];

// Helper to save DB to file (non-blocking)
function saveDB() {
  fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), (err) => {
    if (err) console.error("Error saving database file:", err);
  });
}

// Load DB from file or initialize it
function loadDB() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, 'utf8');
      db = JSON.parse(data);
      console.log("Database loaded successfully with", db.products.length, "products.");
    } else {
      console.log("No database file found. Seeding with defaults...");
      db.products = JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
      db.sales = { totalRevenue: 0, totalProfit: 0 };
      db.orders = [];
      saveDB();
    }
  } catch (err) {
    console.error("Failed to load DB. Initializing empty:", err);
  }
}

// Initialize database
loadDB();

// --- API Endpoints ---

// Health check (used by Render)
app.get('/health', (req, res) => {
  res.json({ status: 'Healthy', service: 'hardpoint-api', products: db.products.length });
});
app.get('/', (req, res) => {
  res.json({ service: 'Hardpoint Marketplace API', endpoints: ['/api/products', '/api/orders', '/api/sales', '/health'] });
});

// 1. GET products
app.get('/api/products', (req, res) => {
  res.json(db.products);
});

// 2. POST create product (Seller App)
app.post('/api/products', (req, res) => {
  const { name, category, price, cost, stock, specs, image } = req.body;
  if (!name || !category || price == null || cost == null || stock == null) {
    return res.status(400).json({ error: "Missing required product details" });
  }

  const newProduct = {
    id: "prod-" + Date.now(),
    name,
    category,
    price: Number(price),
    cost: Number(cost),
    stock: Number(stock),
    specs: specs || "",
    image: image || "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&q=80&w=800"
  };

  db.products.push(newProduct);
  saveDB();
  res.status(201).json(newProduct);
});

// 3. PUT update product (Seller App - manual edit or stock adjustment)
app.put('/api/products/:id', (req, res) => {
  const { id } = req.params;
  const product = db.products.find(p => p.id === id);
  if (!product) {
    return res.status(404).json({ error: "Product not found" });
  }

  const { name, category, price, cost, stock, specs, image } = req.body;

  if (name !== undefined) product.name = name;
  if (category !== undefined) product.category = category;
  if (price !== undefined) product.price = Number(price);
  if (cost !== undefined) product.cost = Number(cost);
  if (stock !== undefined) product.stock = Number(stock);
  if (specs !== undefined) product.specs = specs;
  if (image !== undefined) product.image = image;

  saveDB();
  res.json(product);
});

// 4. POST checkout order (Buyer App)
// CRITICAL: Single-threaded synchronous update to prevent checkout race conditions
app.post('/api/orders', (req, res) => {
  const { cart, customer } = req.body;

  if (!cart || !Array.isArray(cart) || cart.length === 0) {
    return res.status(400).json({ error: "Invalid order: cart is empty" });
  }

  // BEGIN TRANSACTION
  // Since we execute this loop synchronously in Node's single thread before any async return,
  // it is atomic. No concurrent request can interleave and purchase items.
  try {
    const itemsToUpdate = [];

    // Verify stock availability
    for (const item of cart) {
      const dbProduct = db.products.find(p => p.id === item.id);
      if (!dbProduct) {
        throw new Error(`Product ${item.id} not found in database.`);
      }
      if (dbProduct.stock < item.quantity) {
        throw new Error(`Insufficient stock for ${dbProduct.name}. Requested: ${item.quantity}, Available: ${dbProduct.stock}`);
      }
      itemsToUpdate.push({ product: dbProduct, qty: item.quantity });
    }

    // Process stock deduction & financial calculations
    let orderRevenue = 0;
    let orderProfit = 0;
    const orderItems = [];

    for (const { product, qty } of itemsToUpdate) {
      product.stock -= qty;
      const itemCost = product.cost || (product.price * 0.7); // Fallback cost if undefined
      
      orderRevenue += product.price * qty;
      orderProfit += (product.price - itemCost) * qty;

      orderItems.push({
        id: product.id,
        name: product.name,
        category: product.category,
        quantity: qty,
        price: product.price
      });
    }

    // Build the order record
    const newOrder = {
      id: "ORD-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      items: orderItems,
      customer: customer || { name: "Guest Buyer", email: "guest@example.com" },
      totalRevenue: orderRevenue,
      totalProfit: orderProfit,
      timestamp: new Date().toISOString()
    };

    // Save order and update dashboard sales
    db.orders.unshift(newOrder); // Add to beginning of log
    db.sales.totalRevenue += orderRevenue;
    db.sales.totalProfit += orderProfit;

    // Persist to disk in background
    saveDB();

    res.status(201).json({ success: true, order: newOrder });

  } catch (err) {
    // Return error on stock check failure or product missing
    res.status(400).json({ error: err.message });
  }
});

// 5. GET sales & financials (Seller App)
app.get('/api/sales', (req, res) => {
  res.json({
    sales: db.sales,
    orders: db.orders
  });
});

// 6. POST reset database (convenient for debugging/testing)
app.post('/api/reset', (req, res) => {
  db.products = JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
  db.sales = { totalRevenue: 0, totalProfit: 0 };
  db.orders = [];
  saveDB();
  res.json({ success: true, message: "Database reset to original seed state." });
});

app.listen(PORT, () => {
  console.log(`Hardpoint Marketplace API running on port ${PORT}`);
});
