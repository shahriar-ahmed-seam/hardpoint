import React, { useState, useEffect } from 'react';
import { api, IS_LIVE } from './lib/api';

function App() {
  const [products, setProducts] = useState([]);
  const [salesData, setSalesData] = useState({ totalRevenue: 0, totalProfit: 0 });
  const [orders, setOrders] = useState([]);
  
  // Form States
  const [newProdName, setNewProdName] = useState('');
  const [newProdCategory, setNewProdCategory] = useState('GPU');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdCost, setNewProdCost] = useState('');
  const [newProdStock, setNewProdStock] = useState('');
  const [newProdSpecs, setNewProdSpecs] = useState('');
  const [newProdImage, setNewProdImage] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Fetch Dashboard Stats and Products
  const fetchDashboardData = async () => {
    try {
      const prodData = await api.getProducts();
      setProducts(prodData);

      const salesJson = await api.getSales();
      setSalesData(salesJson.sales || { totalRevenue: 0, totalProfit: 0 });
      setOrders(salesJson.orders || []);
    } catch (err) {
      console.error("Error fetching dashboard statistics:", err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // Auto-poll database updates every 3 seconds to capture live sales from the Buyer App!
    const interval = setInterval(fetchDashboardData, 3000);
    return () => clearInterval(interval);
  }, []);

  // Quick Stock Adjustment (+ or -)
  const adjustStock = async (productId, currentStock, delta) => {
    const newStock = currentStock + delta;
    if (newStock < 0) return; // Prevent negative stock

    try {
      await api.updateProduct(productId, { stock: newStock });
      // Update local state immediately for visual responsiveness
      setProducts(products.map(p => p.id === productId ? { ...p, stock: newStock } : p));
    } catch (err) {
      console.error(err);
      alert("Error adjusting stock level.");
    }
  };

  // Quick Price/Cost update
  const adjustPrice = async (productId, currentPrice, delta) => {
    const newPrice = currentPrice + delta;
    if (newPrice <= 0) return;

    try {
      await api.updateProduct(productId, { price: newPrice });
      setProducts(products.map(p => p.id === productId ? { ...p, price: newPrice } : p));
    } catch (err) {
      console.error(err);
    }
  };

  // Handle Add Product Submission
  const handleAddProduct = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!newProdName || !newProdPrice || !newProdCost || newProdStock === '') {
      setFormError('Please fill in all required fields.');
      return;
    }

    const priceNum = Number(newProdPrice);
    const costNum = Number(newProdCost);
    const stockNum = Number(newProdStock);

    if (priceNum <= 0 || costNum <= 0 || stockNum < 0) {
      setFormError('Values must be positive numbers.');
      return;
    }

    if (priceNum < costNum) {
      setFormError('Warning: Sell price is lower than purchase cost. Profit margin will be negative!');
      return;
    }

    try {
      await api.createProduct({
        name: newProdName,
        category: newProdCategory,
        price: priceNum,
        cost: costNum,
        stock: stockNum,
        specs: newProdSpecs,
        image: newProdImage || undefined
      });

      // Success
      setFormSuccess('Hardware product registered successfully!');
      setNewProdName('');
      setNewProdPrice('');
      setNewProdCost('');
      setNewProdStock('');
      setNewProdSpecs('');
      setNewProdImage('');
      fetchDashboardData(); // Refresh list
    } catch (err) {
      setFormError(err.message);
    }
  };

  // Reset Database to Seed defaults
  const handleResetDB = async () => {
    if (!window.confirm("Are you sure you want to reset the database? This wipes all transaction logs and custom inventory products.")) {
      return;
    }
    try {
      await api.resetDb();
      alert("Database reset successfully!");
      fetchDashboardData();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: 'rgba(7, 9, 14, 0.85)',
        borderBottom: '1px solid var(--border-color)',
        backdropFilter: 'blur(10px)',
        padding: '15px 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '4px',
            background: 'linear-gradient(135deg, var(--neon-pink), var(--neon-cyan))',
            boxShadow: 'var(--shadow-neon)'
          }}></div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 700, textTransform: 'uppercase' }}>
            <span style={{ color: 'var(--neon-pink)' }}>Nexus</span>
            <span style={{ color: 'var(--text-primary)' }}>Control</span>
            <span style={{ color: 'var(--neon-cyan)', fontSize: '0.9rem', verticalAlign: 'super', marginLeft: '5px' }}>DASHBOARD</span>
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <span style={{ color: IS_LIVE ? 'var(--neon-green)' : 'var(--text-secondary)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: IS_LIVE ? 'var(--neon-green)' : 'var(--text-muted)' }}></span>
            {IS_LIVE ? 'Live sync' : 'Demo mode'}
          </span>
          <button 
            onClick={handleResetDB}
            className="btn-neon-pink"
            style={{ padding: '6px 14px', fontSize: '0.85rem' }}
          >
            Reset Database
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main style={{ flex: 1, padding: '30px', maxWidth: '1400px', margin: '0 auto', width: '100%' }}>
        
        {/* Statistics Panels */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '20px', marginBottom: '30px'
        }}>
          {/* Revenue */}
          <div className="glass-panel" style={{ padding: '20px', borderLeft: '3px solid var(--neon-cyan)', position: 'relative', overflow: 'hidden' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Total Revenue</span>
            <h2 style={{ fontSize: '2.2rem', color: 'var(--neon-cyan)', marginTop: '10px', fontFamily: 'var(--font-title)', fontWeight: 700 }}>
              ${salesData.totalRevenue.toLocaleString()}
            </h2>
            <div style={{ position: 'absolute', bottom: '-15px', right: '-15px', fontSize: '4rem', color: 'rgba(0, 242, 254, 0.05)', userSelect: 'none' }}>💳</div>
          </div>

          {/* Profit */}
          <div className="glass-panel" style={{ padding: '20px', borderLeft: '3px solid var(--neon-green)', position: 'relative', overflow: 'hidden' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Total Profit</span>
            <h2 style={{ fontSize: '2.2rem', color: 'var(--neon-green)', marginTop: '10px', fontFamily: 'var(--font-title)', fontWeight: 700 }}>
              ${salesData.totalProfit.toLocaleString()}
            </h2>
            <div style={{ position: 'absolute', bottom: '-15px', right: '-15px', fontSize: '4rem', color: 'rgba(0, 255, 170, 0.05)', userSelect: 'none' }}>📈</div>
          </div>

          {/* Catalog Count */}
          <div className="glass-panel" style={{ padding: '20px', borderLeft: '3px solid var(--neon-pink)', position: 'relative', overflow: 'hidden' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Hardware Catalog</span>
            <h2 style={{ fontSize: '2.2rem', color: 'var(--neon-pink)', marginTop: '10px', fontFamily: 'var(--font-title)', fontWeight: 700 }}>
              {products.length} Items
            </h2>
            <div style={{ position: 'absolute', bottom: '-15px', right: '-15px', fontSize: '4rem', color: 'rgba(255, 0, 127, 0.05)', userSelect: 'none' }}>📦</div>
          </div>

          {/* Transactions Count */}
          <div className="glass-panel" style={{ padding: '20px', borderLeft: '3px solid var(--neon-blue)', position: 'relative', overflow: 'hidden' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Active Orders</span>
            <h2 style={{ fontSize: '2.2rem', color: 'var(--neon-blue)', marginTop: '10px', fontFamily: 'var(--font-title)', fontWeight: 700 }}>
              {orders.length} Sales
            </h2>
            <div style={{ position: 'absolute', bottom: '-15px', right: '-15px', fontSize: '4rem', color: 'rgba(79, 172, 254, 0.05)', userSelect: 'none' }}>🛒</div>
          </div>
        </div>

        {/* Dynamic Split Layout: Inventory & Forms */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '30px', alignItems: 'start' }}>
          
          {/* Left Panel: Inventory Database Table */}
          <div className="glass-panel" style={{ padding: '25px', overflowX: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.5rem', textTransform: 'uppercase', color: 'var(--text-primary)' }}>
                System Stock Ledger
              </h3>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Auto-synced with client transactions</span>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  <th style={{ padding: '12px 10px' }}>Gear Image</th>
                  <th style={{ padding: '12px 10px' }}>Product</th>
                  <th style={{ padding: '12px 10px' }}>Category</th>
                  <th style={{ padding: '12px 10px' }}>Pricing (Sell / Cost)</th>
                  <th style={{ padding: '12px 10px', textAlign: 'center' }}>Stock</th>
                  <th style={{ padding: '12px 10px', textAlign: 'right' }}>Direct Control</th>
                </tr>
              </thead>
              <tbody>
                {products.map(p => {
                  const isOutOfStock = p.stock <= 0;
                  const isLowStock = p.stock > 0 && p.stock < 5;
                  const profitMargin = ((p.price - p.cost) / p.price * 100).toFixed(0);

                  return (
                    <tr key={p.id} style={{
                      borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                      background: isOutOfStock ? 'rgba(255, 71, 87, 0.03)' : 'transparent',
                      transition: 'background 0.2s ease'
                    }}>
                      {/* Image Thumbnail */}
                      <td style={{ padding: '12px 10px' }}>
                        <img 
                          src={p.image} 
                          alt={p.name} 
                          style={{ width: '55px', height: '40px', objectFit: 'cover', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.1)' }}
                        />
                      </td>

                      {/* Name & SKU */}
                      <td style={{ padding: '12px 10px', maxWidth: '280px' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.95rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>SKU: {p.id}</div>
                      </td>

                      {/* Category */}
                      <td style={{ padding: '12px 10px' }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--neon-blue)', background: 'rgba(79, 172, 254, 0.1)', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>
                          {p.category}
                        </span>
                      </td>

                      {/* Pricing Details */}
                      <td style={{ padding: '12px 10px' }}>
                        <div>
                          <strong style={{ color: 'var(--neon-cyan)' }}>${p.price}</strong> 
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}> / ${p.cost}</span>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--neon-green)', fontWeight: 600 }}>Margin: {profitMargin}%</div>
                      </td>

                      {/* Stock Level with Badge */}
                      <td style={{ padding: '12px 10px', textAlign: 'center' }}>
                        {isOutOfStock ? (
                          <span className="badge-status badge-empty" style={{ display: 'inline-block' }}>Out of Stock</span>
                        ) : isLowStock ? (
                          <span className="badge-status badge-low" style={{ display: 'inline-block' }}>Low ({p.stock})</span>
                        ) : (
                          <span className="badge-status badge-ok" style={{ display: 'inline-block' }}>OK ({p.stock})</span>
                        )}
                      </td>

                      {/* Direct Stock Level Counter (+ / -) */}
                      <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center' }}>
                          {/* Decrement Stock */}
                          <button
                            onClick={() => adjustStock(p.id, p.stock, -1)}
                            disabled={p.stock <= 0}
                            style={{
                              width: '30px', height: '30px', borderRadius: '4px',
                              background: 'rgba(255, 71, 87, 0.15)', border: '1px solid rgba(255, 71, 87, 0.3)',
                              color: 'var(--neon-red)', fontWeight: 'bold', cursor: p.stock <= 0 ? 'not-allowed' : 'pointer',
                              display: 'flex', alignItems: 'center', justifyContent: 'center'
                            }}
                          >
                            -
                          </button>
                          
                          <span style={{ fontSize: '1rem', fontWeight: 'bold', minWidth: '25px', textAlign: 'center', fontFamily: 'monospace' }}>
                            {p.stock}
                          </span>

                          {/* Increment Stock */}
                          <button
                            onClick={() => adjustStock(p.id, p.stock, 1)}
                            style={{
                              width: '30px', height: '30px', borderRadius: '4px',
                              background: 'rgba(0, 255, 170, 0.15)', border: '1px solid rgba(0, 255, 170, 0.3)',
                              color: 'var(--neon-green)', fontWeight: 'bold', cursor: 'pointer',
                              display: 'flex', alignItems: 'center', justifyContent: 'center'
                            }}
                          >
                            +
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Right Panel: Add Product Form & Live Activity */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
            
            {/* Create Product Form */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '1.25rem', textTransform: 'uppercase', color: 'var(--neon-pink)', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', marginBottom: '15px' }}>
                Register New Gear
              </h3>

              <form onSubmit={handleAddProduct} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Product Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Intel Core i7-14700K"
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    style={{
                      width: '100%', padding: '8px 10px', borderRadius: '4px',
                      background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)', outline: 'none', fontFamily: 'var(--font-body)', fontSize: '0.9rem'
                    }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Category</label>
                    <select 
                      value={newProdCategory}
                      onChange={(e) => setNewProdCategory(e.target.value)}
                      style={{
                        width: '100%', padding: '8px 10px', borderRadius: '4px',
                        background: 'rgba(7, 9, 14, 0.95)', border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)', outline: 'none', fontFamily: 'var(--font-body)', fontSize: '0.9rem'
                      }}
                    >
                      <option value="GPU">GPU</option>
                      <option value="CPU">CPU</option>
                      <option value="RAM">RAM</option>
                      <option value="SSD">SSD</option>
                      <option value="Motherboard">Motherboard</option>
                      <option value="Case">Case</option>
                      <option value="PSU">PSU</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Stock Quantity</label>
                    <input 
                      type="number" 
                      required
                      placeholder="e.g. 10"
                      value={newProdStock}
                      onChange={(e) => setNewProdStock(e.target.value)}
                      style={{
                        width: '100%', padding: '8px 10px', borderRadius: '4px',
                        background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)', outline: 'none', fontFamily: 'var(--font-body)', fontSize: '0.9rem'
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Sell Price ($)</label>
                    <input 
                      type="number" 
                      required
                      placeholder="e.g. 409"
                      value={newProdPrice}
                      onChange={(e) => setNewProdPrice(e.target.value)}
                      style={{
                        width: '100%', padding: '8px 10px', borderRadius: '4px',
                        background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)', outline: 'none', fontFamily: 'var(--font-body)', fontSize: '0.9rem'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Unit Cost ($)</label>
                    <input 
                      type="number" 
                      required
                      placeholder="e.g. 300"
                      value={newProdCost}
                      onChange={(e) => setNewProdCost(e.target.value)}
                      style={{
                        width: '100%', padding: '8px 10px', borderRadius: '4px',
                        background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)', outline: 'none', fontFamily: 'var(--font-body)', fontSize: '0.9rem'
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Specs Details</label>
                  <textarea 
                    placeholder="e.g. 20 Cores, Boost Clock 5.6 GHz, LGA1700"
                    rows="2"
                    value={newProdSpecs}
                    onChange={(e) => setNewProdSpecs(e.target.value)}
                    style={{
                      width: '100%', padding: '8px 10px', borderRadius: '4px',
                      background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)', outline: 'none', fontFamily: 'var(--font-body)', fontSize: '0.9rem',
                      resize: 'none'
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Product Image URL (Optional)</label>
                  <input 
                    type="text" 
                    placeholder="Unsplash direct hotlink or empty for generic"
                    value={newProdImage}
                    onChange={(e) => setNewProdImage(e.target.value)}
                    style={{
                      width: '100%', padding: '8px 10px', borderRadius: '4px',
                      background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)', outline: 'none', fontFamily: 'var(--font-body)', fontSize: '0.9rem'
                    }}
                  />
                </div>

                {formError && (
                  <div style={{ background: 'rgba(255, 71, 87, 0.15)', color: 'var(--neon-red)', border: '1px solid rgba(255,71,87,0.3)', padding: '8px', borderRadius: '4px', fontSize: '0.8rem' }}>
                    ⚠️ {formError}
                  </div>
                )}

                {formSuccess && (
                  <div style={{ background: 'rgba(0, 255, 170, 0.15)', color: 'var(--neon-green)', border: '1px solid rgba(0,255,170,0.3)', padding: '8px', borderRadius: '4px', fontSize: '0.8rem' }}>
                    ✓ {formSuccess}
                  </div>
                )}

                <button 
                  type="submit" 
                  className="btn-neon-pink"
                  style={{ padding: '8px', fontSize: '0.95rem', marginTop: '5px' }}
                >
                  Upload Hardware
                </button>
              </form>
            </div>

            {/* Live Sales Activity Feed */}
            <div className="glass-panel" style={{ padding: '20px', flex: 1, minHeight: '300px', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ fontSize: '1.25rem', textTransform: 'uppercase', color: 'var(--neon-cyan)', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', marginBottom: '15px' }}>
                Sales Event Log
              </h3>

              <div style={{
                flex: 1, overflowY: 'auto', maxHeight: '350px', display: 'flex', flexDirection: 'column', gap: '12px',
                paddingRight: '4px', fontFamily: 'monospace', fontSize: '0.8rem', color: '#00ffaa'
              }}>
                {orders.length === 0 ? (
                  <div style={{ textAlign: 'center', margin: 'auto 0', color: 'var(--text-muted)', fontFamily: 'var(--font-body)' }}>
                    <p>No transactions registered.</p>
                    <p style={{ fontSize: '0.75rem', marginTop: '5px' }}>Purchases will pop up here in real-time.</p>
                  </div>
                ) : (
                  orders.map(order => (
                    <div key={order.id} style={{
                      background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(0, 242, 254, 0.15)',
                      padding: '10px', borderRadius: '4px', display: 'flex', flexDirection: 'column', gap: '6px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--neon-cyan)' }}>
                        <span>&gt; {order.id}</span>
                        <span style={{ color: 'var(--text-muted)' }}>
                          {new Date(order.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div style={{ color: 'var(--text-primary)' }}>
                        Customer: {order.customer.name}
                      </div>
                      <div style={{ paddingLeft: '10px', borderLeft: '1px solid var(--text-muted)', color: 'var(--text-secondary)' }}>
                        {order.items.map((item, idx) => (
                          <div key={idx}>
                            - {item.name} x{item.quantity} (${item.price.toLocaleString()})
                          </div>
                        ))}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed rgba(255,255,255,0.1)', paddingTop: '4px', marginTop: '4px' }}>
                        <span>Revenue: <strong style={{ color: 'var(--neon-cyan)' }}>${order.totalRevenue}</strong></span>
                        <span>Profit: <strong style={{ color: 'var(--neon-green)' }}>${order.totalProfit}</strong></span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>

        </div>

      </main>
    </div>
  );
}

export default App;
