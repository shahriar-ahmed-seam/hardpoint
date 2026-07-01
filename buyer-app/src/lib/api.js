// =============================================================================
// Hardpoint — API client
// Talks to the live Express backend when VITE_API_BASE is set; otherwise runs
// against a localStorage mock so the app is fully functional standalone
// (e.g. on Vercel). Connect the backend URL for live buyer↔seller sync.
// =============================================================================

const API_BASE = import.meta.env.VITE_API_BASE || "";
export const IS_LIVE = !!API_BASE;

const DEFAULT_PRODUCTS = [
  { id: "prod-1", name: "NVIDIA GeForce RTX 4090 24GB Founders Edition", category: "GPU", price: 1599, cost: 1200, stock: 8, specs: "24GB GDDR6X, CUDA Cores: 16384, Boost Clock: 2.52 GHz, PCIe 4.0", image: "https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&q=80&w=800" },
  { id: "prod-2", name: "AMD Ryzen 7 7800X3D 8-Core Processor", category: "CPU", price: 399, cost: 290, stock: 15, specs: "8 Cores / 16 Threads, 3D V-Cache, Boost 5.0 GHz, TDP 120W", image: "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&q=80&w=800" },
  { id: "prod-3", name: "Intel Core i9-14900K 24-Core Processor", category: "CPU", price: 549, cost: 420, stock: 10, specs: "24 Cores / 32 Threads, Max Turbo 6.0 GHz, LGA1700", image: "https://images.unsplash.com/photo-1555617981-dac3880eac6e?auto=format&fit=crop&q=80&w=800" },
  { id: "prod-4", name: "Corsair Vengeance RGB DDR5 32GB 6000MHz", category: "RAM", price: 129, cost: 90, stock: 25, specs: "32GB (2x16GB), DDR5-6000, CL30, Intel XMP 3.0, RGB", image: "https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&q=80&w=800" },
  { id: "prod-5", name: "Samsung 990 Pro 2TB NVMe M.2 SSD", category: "SSD", price: 179, cost: 130, stock: 20, specs: "2TB, PCIe Gen4 x4, Read 7450 MB/s, Write 6900 MB/s", image: "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&q=80&w=800" },
  { id: "prod-6", name: "ASUS ROG Maximus Z790 Dark Hero", category: "Motherboard", price: 649, cost: 480, stock: 6, specs: "ATX, LGA1700, DDR5, Wi-Fi 7, PCIe 5.0, 20+1+2 Power Stages", image: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=800" },
  { id: "prod-7", name: "Lian Li O11 Dynamic EVO Mid-Tower Case", category: "Case", price: 169, cost: 120, stock: 12, specs: "Mid-Tower, Dual Chamber, Tempered Glass, Configurable Layout", image: "https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&q=80&w=800" },
  { id: "prod-8", name: "Corsair RM1000x 1000W 80+ Gold Modular PSU", category: "PSU", price: 189, cost: 140, stock: 15, specs: "1000W, 80 Plus Gold, Fully Modular, MagLev Fan", image: "https://images.unsplash.com/photo-1587145820266-a5951ee6f620?auto=format&fit=crop&q=80&w=800" },
];

// ------------------------------- Mock store -------------------------------
const KEY = "hardpoint_db";
const load = () => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const seed = { products: JSON.parse(JSON.stringify(DEFAULT_PRODUCTS)), sales: { totalRevenue: 0, totalProfit: 0 }, orders: [] };
  localStorage.setItem(KEY, JSON.stringify(seed));
  return seed;
};
const save = (db) => localStorage.setItem(KEY, JSON.stringify(db));

const mock = {
  async getProducts() { return load().products; },
  async createProduct(p) {
    const db = load();
    const product = { id: "prod-" + Date.now(), specs: "", image: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=800", ...p, price: Number(p.price), cost: Number(p.cost), stock: Number(p.stock) };
    db.products.push(product); save(db); return product;
  },
  async updateProduct(id, patch) {
    const db = load();
    const product = db.products.find((x) => x.id === id);
    if (!product) throw new Error("Product not found");
    Object.assign(product, patch);
    ["price", "cost", "stock"].forEach((k) => { if (patch[k] !== undefined) product[k] = Number(patch[k]); });
    save(db); return product;
  },
  async createOrder({ cart, customer }) {
    const db = load();
    const updates = [];
    for (const item of cart) {
      const p = db.products.find((x) => x.id === item.id);
      if (!p) throw new Error(`Product ${item.id} not found.`);
      if (p.stock < item.quantity) throw new Error(`Insufficient stock for ${p.name}. Available: ${p.stock}`);
      updates.push([p, item.quantity]);
    }
    let revenue = 0, profit = 0; const items = [];
    for (const [p, qty] of updates) {
      p.stock -= qty;
      const cost = p.cost || p.price * 0.7;
      revenue += p.price * qty; profit += (p.price - cost) * qty;
      items.push({ id: p.id, name: p.name, category: p.category, quantity: qty, price: p.price });
    }
    const order = { id: "ORD-" + Date.now() + "-" + Math.floor(Math.random() * 1000), items, customer: customer || { name: "Guest Buyer", email: "guest@example.com" }, totalRevenue: revenue, totalProfit: profit, timestamp: new Date().toISOString() };
    db.orders.unshift(order); db.sales.totalRevenue += revenue; db.sales.totalProfit += profit; save(db);
    return { success: true, order };
  },
  async getSales() { const db = load(); return { sales: db.sales, orders: db.orders }; },
  async resetDb() { localStorage.removeItem(KEY); load(); return { success: true }; },
};

// ------------------------------- Live client -------------------------------
async function req(path, options) {
  const res = await fetch(`${API_BASE}${path}`, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

const live = {
  getProducts: () => req("/api/products"),
  createProduct: (p) => req("/api/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) }),
  updateProduct: (id, patch) => req(`/api/products/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) }),
  createOrder: (payload) => req("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }),
  getSales: () => req("/api/sales"),
  resetDb: () => req("/api/reset", { method: "POST" }),
};

export const api = IS_LIVE ? live : mock;
