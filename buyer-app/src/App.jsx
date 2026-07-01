import React, { useState, useEffect } from 'react';
import { api, IS_LIVE } from './lib/api';

function App() {
  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  
  // Payment Form States
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('idle'); // idle, processing, success, error
  const [placedOrder, setPlacedOrder] = useState(null);
  const [logs, setLogs] = useState([]);

  // Fetch products
  const fetchProducts = async () => {
    try {
      const data = await api.getProducts();
      setProducts(data);
    } catch (err) {
      console.error("Error fetching products:", err);
    }
  };

  useEffect(() => {
    fetchProducts();
    // Auto-poll products every 3 seconds to sync with Seller App stock changes
    const interval = setInterval(fetchProducts, 3000);
    return () => clearInterval(interval);
  }, []);

  // Filter products
  const filteredProducts = products.filter(p => {
    const matchesCategory = category === 'All' || p.category === category;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.specs.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const categories = ['All', 'GPU', 'CPU', 'RAM', 'SSD', 'Motherboard', 'Case', 'PSU'];

  // Add to cart
  const addToCart = (product) => {
    const existing = cart.find(item => item.id === product.id);
    const currentQtyInCart = existing ? existing.quantity : 0;

    if (currentQtyInCart >= product.stock) {
      alert(`Cannot add more. Only ${product.stock} units available in stock.`);
      return;
    }

    if (existing) {
      setCart(cart.map(item => 
        item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
      ));
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
  };

  // Adjust cart item quantity
  const updateCartQty = (productId, delta, stockLimit) => {
    const item = cart.find(i => i.id === productId);
    if (!item) return;

    const newQty = item.quantity + delta;
    if (newQty <= 0) {
      setCart(cart.filter(i => i.id !== productId));
    } else if (newQty > stockLimit) {
      alert(`Cannot increase quantity. Maximum available stock is ${stockLimit}.`);
    } else {
      setCart(cart.map(i => 
        i.id === productId ? { ...i, quantity: newQty } : i
      ));
    }
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId));
  };

  // Calculations
  const cartSubtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const tax = cartSubtotal * 0.08;
  const cartTotal = cartSubtotal + tax;

  // Detect card type
  const getCardType = (num) => {
    if (num.startsWith('4')) return 'Visa';
    if (num.startsWith('5')) return 'Mastercard';
    if (num.startsWith('3')) return 'Amex';
    return 'Card';
  };

  // Handle Checkout submission
  const executeCheckout = async (e) => {
    e.preventDefault();
    if (!buyerName || !buyerEmail || !cardNumber || !cardName || !cardExpiry || !cardCvv) {
      setCheckoutError('Please fill in all checkout fields.');
      return;
    }

    setPaymentStatus('processing');
    setCheckoutError('');
    
    // Simulate payment logs
    const logSteps = [
      'Establishing secure SSL payment tunnel...',
      'Validating credit card credentials...',
      'Securing ledger lock... (Synchronizing database)',
      'Processing checkout order payload with Express API backend...',
    ];

    setLogs([]);
    for (let i = 0; i < logSteps.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 500));
      setLogs(prev => [...prev, logSteps[i]]);
    }

    try {
      const resData = await api.createOrder({
        cart: cart.map(item => ({ id: item.id, quantity: item.quantity })),
        customer: { name: buyerName, email: buyerEmail }
      });

      // Success
      setLogs(prev => [...prev, 'Transaction approved by bank! Sync complete.']);
      await new Promise(resolve => setTimeout(resolve, 600));
      setPlacedOrder(resData.order);
      setPaymentStatus('success');
      setCart([]); // Clear cart
      fetchProducts(); // Refresh catalog stock immediately
    } catch (err) {
      setLogs(prev => [...prev, `CRITICAL ERROR: ${err.message}`]);
      setCheckoutError(err.message);
      setPaymentStatus('error');
    }
  };

  const resetCheckoutState = () => {
    setIsCheckoutOpen(false);
    setPaymentStatus('idle');
    setCardNumber('');
    setCardName('');
    setCardExpiry('');
    setCardCvv('');
    setPlacedOrder(null);
    setLogs([]);
    setCheckoutError('');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Navbar */}
      <header className="navbar-container" style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: 'rgba(10, 11, 13, 0.85)',
        borderBottom: '1px solid var(--border-color)',
        backdropFilter: 'blur(10px)',
        padding: '15px 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--neon-cyan), var(--neon-pink))',
            boxShadow: 'var(--shadow-neon)'
          }}></div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 700, textTransform: 'uppercase' }}>
            <span style={{ color: 'var(--neon-cyan)' }}>Hyper</span>
            <span style={{ color: 'var(--text-primary)' }}>Gear</span>
            <span style={{ color: 'var(--neon-pink)', fontSize: '0.9rem', verticalAlign: 'super', marginLeft: '5px' }}>STORE</span>
          </h1>
        </div>

        {/* Search Bar */}
        <div style={{ position: 'relative', width: '35%' }}>
          <input
            type="text"
            placeholder="Search processors, GPUs, hardware specs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%', padding: '10px 15px', borderRadius: '20px',
              background: 'rgba(255, 255, 255, 0.05)', border: '1px solid var(--border-color)',
              color: 'var(--text-primary)', outline: 'none', transition: 'all 0.3s ease',
              fontFamily: 'var(--font-body)'
            }}
            onFocus={(e) => e.target.style.borderColor = 'var(--neon-cyan)'}
            onBlur={(e) => e.target.style.borderColor = 'var(--border-color)'}
          />
        </div>

        {/* Right Nav Options */}
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <span style={{ color: IS_LIVE ? 'var(--neon-green)' : 'var(--text-secondary)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: IS_LIVE ? 'var(--neon-green)' : 'var(--text-muted)' }}></span>
            {IS_LIVE ? 'Live sync' : 'Demo mode'}
          </span>
          <button 
            onClick={() => setIsCartOpen(true)}
            className="btn-neon-cyan" 
            style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 18px', fontSize: '0.95rem' }}
          >
            <span>Cart</span>
            <span style={{
              background: 'var(--neon-pink)', color: 'white', 
              padding: '2px 8px', borderRadius: '10px', fontSize: '0.8rem',
              boxShadow: 'var(--shadow-pink)'
            }}>
              {cart.reduce((sum, item) => sum + item.quantity, 0)}
            </span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main style={{ flex: 1, padding: '30px', maxWidth: '1400px', margin: '0 auto', width: '100%' }}>
        {/* Banner */}
        <div className="glass-panel" style={{
          padding: '40px', marginBottom: '30px', display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', position: 'relative', overflow: 'hidden',
          background: 'linear-gradient(135deg, rgba(0, 242, 254, 0.15) 0%, rgba(255, 0, 127, 0.05) 100%)'
        }}>
          <div style={{ zIndex: 1, maxWidth: '60%' }}>
            <span style={{
              background: 'rgba(255, 0, 127, 0.2)', color: 'var(--neon-pink)',
              padding: '4px 10px', borderRadius: '4px', fontSize: '0.8rem',
              fontWeight: 700, textTransform: 'uppercase', border: '1px solid var(--neon-pink)'
            }}>
              Direct Server Sync
            </span>
            <h2 style={{ fontSize: '2.5rem', marginTop: '15px', color: 'var(--text-primary)' }}>
              Next-Gen Computer Hardware Database
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: '10px', lineHeight: '1.6' }}>
              Simulate actual e-commerce checkouts. Buying items updates inventory on the server instantly. Open the Seller portal in another window to see the stock drop!
            </p>
          </div>
          <div style={{
            fontSize: '5rem', color: 'rgba(0, 242, 254, 0.15)',
            userSelect: 'none', position: 'absolute', right: '40px', bottom: '10px',
            fontFamily: 'var(--font-title)', fontWeight: 800
          }}>
            CYBER_TECH
          </div>
        </div>

        {/* Category Filters */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '30px', flexWrap: 'wrap' }}>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              style={{
                background: category === cat ? 'rgba(0, 242, 254, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                color: category === cat ? 'var(--neon-cyan)' : 'var(--text-secondary)',
                border: `1px solid ${category === cat ? 'var(--neon-cyan)' : 'var(--border-color)'}`,
                padding: '8px 18px', borderRadius: '6px', cursor: 'pointer',
                fontFamily: 'var(--font-title)', fontWeight: 600, fontSize: '1rem',
                textTransform: 'uppercase', transition: 'all 0.2s ease',
                boxShadow: category === cat ? 'var(--shadow-neon)' : 'none'
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: '24px'
        }}>
          {filteredProducts.map(p => {
            const isOutOfStock = p.stock <= 0;
            const isLowStock = p.stock > 0 && p.stock < 5;

            return (
              <div key={p.id} className="glass-panel" style={{
                display: 'flex', flexDirection: 'column', height: '100%',
                overflow: 'hidden'
              }}>
                {/* Image Frame */}
                <div style={{ height: '200px', width: '100%', position: 'relative', overflow: 'hidden', background: '#121621' }}>
                  <img
                    src={p.image}
                    alt={p.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s ease' }}
                    onMouseOver={(e) => e.target.style.transform = 'scale(1.08)'}
                    onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
                  />
                  <div style={{ position: 'absolute', top: '12px', right: '12px' }}>
                    {isOutOfStock ? (
                      <span className="badge-status badge-out-of-stock">Out Of Stock</span>
                    ) : isLowStock ? (
                      <span className="badge-status badge-low-stock">Only {p.stock} Left!</span>
                    ) : (
                      <span className="badge-status badge-in-stock">In Stock ({p.stock})</span>
                    )}
                  </div>
                </div>

                {/* Details */}
                <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ color: 'var(--neon-pink)', fontSize: '0.8rem', textTransform: 'uppercase', fontWeight: 700 }}>
                    {p.category}
                  </span>
                  <h3 style={{ fontSize: '1.25rem', marginTop: '5px', height: '50px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {p.name}
                  </h3>
                  
                  {/* Specs */}
                  <p style={{
                    color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '12px 0',
                    lineHeight: '1.5', flex: 1, background: 'rgba(0, 0, 0, 0.2)',
                    padding: '8px 12px', borderRadius: '4px', borderLeft: '2px solid var(--neon-blue)'
                  }}>
                    {p.specs}
                  </p>

                  {/* Pricing and Action */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '15px' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', display: 'block' }}>PRICE</span>
                      <span style={{ color: 'var(--neon-cyan)', fontSize: '1.6rem', fontWeight: 700, fontFamily: 'var(--font-title)' }}>
                        ${p.price.toLocaleString()}
                      </span>
                    </div>

                    <button
                      onClick={() => addToCart(p)}
                      disabled={isOutOfStock}
                      className="btn-neon-cyan"
                      style={{ padding: '8px 16px', fontSize: '0.9rem' }}
                    >
                      {isOutOfStock ? 'Sold Out' : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {filteredProducts.length === 0 && (
          <div className="glass-panel" style={{ padding: '50px', textAlign: 'center', marginTop: '20px' }}>
            <span style={{ fontSize: '3rem', color: 'var(--text-muted)' }}>🔍</span>
            <p style={{ color: 'var(--text-secondary)', marginTop: '15px' }}>
              No products found matching "{searchQuery}" in category "{category}".
            </p>
          </div>
        )}
      </main>

      {/* Cart Drawer Overlay */}
      {isCartOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(0,0,0,0.7)', zIndex: 200, display: 'flex', justifyContent: 'flex-end',
          animation: 'fadeIn 0.3s ease'
        }} onClick={() => setIsCartOpen(false)}>
          {/* Drawer Body */}
          <div 
            style={{
              width: '450px', height: '100%', background: 'rgba(12, 14, 20, 0.95)',
              borderLeft: '1px solid var(--border-color)', padding: '30px', display: 'flex',
              flexDirection: 'column', animation: 'slideIn 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)',
              boxShadow: '-10px 0 30px rgba(0,0,0,0.5)', backdropFilter: 'blur(15px)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
              <h2 style={{ fontSize: '1.8rem', color: 'var(--text-primary)' }}>Your Cart</h2>
              <button 
                onClick={() => setIsCartOpen(false)}
                style={{
                  background: 'transparent', border: 'none', color: 'var(--text-secondary)',
                  fontSize: '1.5rem', cursor: 'pointer'
                }}
              >
                ✕
              </button>
            </div>

            {/* Cart Items List */}
            <div style={{ flex: 1, overflowY: 'auto', paddingRight: '10px' }}>
              {cart.length === 0 ? (
                <div style={{ textAlign: 'center', marginTop: '100px', color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🛒</div>
                  <p>Your shopping cart is empty</p>
                  <p style={{ fontSize: '0.85rem', marginTop: '10px' }}>Browse the store to add premium hardware</p>
                </div>
              ) : (
                cart.map(item => (
                  <div key={item.id} className="glass-panel" style={{
                    padding: '12px', marginBottom: '15px', display: 'flex', gap: '12px',
                    borderColor: 'rgba(255, 255, 255, 0.08)'
                  }}>
                    <img 
                      src={item.image} 
                      alt={item.name} 
                      style={{ width: '70px', height: '70px', objectFit: 'cover', borderRadius: '4px' }}
                    />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                        <h4 style={{ fontSize: '0.95rem', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                          {item.name}
                        </h4>
                        <button 
                          onClick={() => removeFromCart(item.id)}
                          style={{ background: 'transparent', border: 'none', color: 'var(--neon-red)', cursor: 'pointer', fontSize: '0.9rem' }}
                        >
                          Delete
                        </button>
                      </div>
                      
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', padding: '2px 6px' }}>
                          <button 
                            onClick={() => updateCartQty(item.id, -1, item.stock)}
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', fontWeight: 'bold', width: '20px' }}
                          >
                            -
                          </button>
                          <span style={{ fontSize: '0.9rem', minWidth: '15px', textAlign: 'center', fontFamily: 'var(--font-title)', fontWeight: 600 }}>
                            {item.quantity}
                          </span>
                          <button 
                            onClick={() => updateCartQty(item.id, 1, item.stock)}
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', fontWeight: 'bold', width: '20px' }}
                          >
                            +
                          </button>
                        </div>
                        <span style={{ color: 'var(--neon-cyan)', fontWeight: 600, fontFamily: 'var(--font-title)' }}>
                          ${(item.price * item.quantity).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Drawer Footer */}
            {cart.length > 0 && (
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px', marginTop: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', color: 'var(--text-secondary)' }}>
                  <span>Subtotal</span>
                  <span>${cartSubtotal.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px', color: 'var(--text-secondary)' }}>
                  <span>Sales Tax (8%)</span>
                  <span>${tax.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '25px', fontSize: '1.3rem', fontWeight: 'bold' }}>
                  <span>Total</span>
                  <span style={{ color: 'var(--neon-cyan)', fontFamily: 'var(--font-title)' }}>
                    ${cartTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </span>
                </div>

                <button 
                  onClick={() => {
                    setIsCartOpen(false);
                    setIsCheckoutOpen(true);
                  }}
                  className="btn-neon-pink"
                  style={{ width: '100%', padding: '14px', fontSize: '1.1rem' }}
                >
                  Proceed to Checkout
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Checkout & Mock Payment Gateway Modal */}
      {isCheckoutOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(0,0,0,0.85)', zIndex: 300, display: 'flex', justifyContent: 'center',
          alignItems: 'center', padding: '20px', overflowY: 'auto', animation: 'fadeIn 0.3s ease'
        }}>
          <div className="glass-panel" style={{
            width: '100%', maxWidth: '850px', background: 'rgba(12, 14, 20, 0.98)',
            padding: '35px', borderRadius: '16px', position: 'relative',
            border: '1px solid var(--border-color-active)', boxShadow: '0 0 40px rgba(0,242,254,0.15)'
          }}>
            <button 
              onClick={resetCheckoutState}
              style={{
                position: 'absolute', top: '20px', right: '20px', background: 'transparent',
                border: 'none', color: 'var(--text-secondary)', fontSize: '1.5rem', cursor: 'pointer'
              }}
            >
              ✕
            </button>

            <h2 style={{ fontSize: '2rem', marginBottom: '25px', textTransform: 'uppercase', color: 'var(--neon-cyan)' }}>
              Secure Checkout Gateway
            </h2>

            {paymentStatus === 'success' ? (
              /* Success Receipt State */
              <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                <div style={{
                  width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(0, 255, 170, 0.1)',
                  color: 'var(--neon-green)', fontSize: '3rem', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', margin: '0 auto 25px', border: '2px solid var(--neon-green)',
                  boxShadow: '0 0 20px rgba(0, 255, 170, 0.3)'
                }}>
                  ✓
                </div>
                <h3 style={{ fontSize: '1.8rem', color: 'var(--text-primary)' }}>Order Confirmed!</h3>
                <p style={{ color: 'var(--neon-green)', fontSize: '1.1rem', marginTop: '10px', fontWeight: 600 }}>
                  Order ID: {placedOrder?.id}
                </p>
                <p style={{ color: 'var(--text-secondary)', marginTop: '15px', maxWidth: '500px', margin: '15px auto 0', lineHeight: '1.6' }}>
                  Thank you, <strong>{placedOrder?.customer.name}</strong>. Your payment was processed successfully. A confirmation receipt was dispatched to <em>{placedOrder?.customer.email}</em>.
                </p>

                <div style={{
                  background: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-color)',
                  padding: '20px', borderRadius: '8px', marginTop: '25px', maxWidth: '500px', margin: '25px auto 0',
                  textAlign: 'left'
                }}>
                  <h4 style={{ color: 'var(--neon-cyan)', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', marginBottom: '12px' }}>
                    Purchased Gear Summary
                  </h4>
                  {placedOrder?.items.map(item => (
                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '6px' }}>
                      <span>{item.name} (x{item.quantity})</span>
                      <span style={{ fontFamily: 'var(--font-title)' }}>${(item.price * item.quantity).toLocaleString()}</span>
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '10px', marginTop: '10px', fontWeight: 'bold' }}>
                    <span>Total Charge</span>
                    <span style={{ color: 'var(--neon-cyan)', fontFamily: 'var(--font-title)' }}>${placedOrder?.totalRevenue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                </div>

                <button 
                  onClick={resetCheckoutState} 
                  className="btn-neon-cyan"
                  style={{ marginTop: '35px', padding: '10px 30px' }}
                >
                  Continue Shopping
                </button>
              </div>
            ) : paymentStatus === 'processing' ? (
              /* Processing Animation State */
              <div style={{ textAlign: 'center', padding: '50px 20px' }}>
                <div style={{
                  width: '70px', height: '70px', border: '4px solid rgba(0, 242, 254, 0.1)',
                  borderTopColor: 'var(--neon-cyan)', borderRadius: '50%',
                  margin: '0 auto 30px', animation: 'spin-slow 1s linear infinite',
                  boxShadow: 'var(--shadow-neon)'
                }}></div>
                <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)' }}>Processing Payment...</h3>
                <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Syncing ledger assets on Node server</p>
                
                {/* Simulated Logs Terminal */}
                <div style={{
                  background: '#040508', border: '1px solid var(--border-color)',
                  fontFamily: 'monospace', fontSize: '0.85rem', color: '#00ff66',
                  padding: '20px', borderRadius: '6px', textAlign: 'left',
                  marginTop: '30px', maxHeight: '180px', overflowY: 'auto',
                  boxShadow: 'inset 0 0 10px rgba(0,0,0,0.8)'
                }}>
                  {logs.map((log, idx) => (
                    <div key={idx} style={{ marginBottom: '6px' }}>
                      <span style={{ color: 'var(--neon-cyan)' }}>&gt;</span> {log}
                    </div>
                  ))}
                  <div style={{ width: '4px', height: '15px', background: '#00ff66', display: 'inline-block', animation: 'pulse-cyan 1s infinite' }}></div>
                </div>
              </div>
            ) : (
              /* Input Form State */
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
                
                {/* Left side: Inputs */}
                <form onSubmit={executeCheckout} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <h3 style={{ fontSize: '1.2rem', color: 'var(--neon-pink)', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px', marginBottom: '6px' }}>
                    Billing & Shipping
                  </h3>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '5px' }}>Full Name</label>
                      <input 
                        type="text" 
                        required
                        placeholder="John Doe" 
                        value={buyerName}
                        onChange={(e) => setBuyerName(e.target.value)}
                        style={{
                          width: '100%', padding: '10px', borderRadius: '6px',
                          background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)', outline: 'none', fontFamily: 'var(--font-body)'
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '5px' }}>Email Address</label>
                      <input 
                        type="email" 
                        required
                        placeholder="john@example.com" 
                        value={buyerEmail}
                        onChange={(e) => setBuyerEmail(e.target.value)}
                        style={{
                          width: '100%', padding: '10px', borderRadius: '6px',
                          background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)', outline: 'none', fontFamily: 'var(--font-body)'
                        }}
                      />
                    </div>
                  </div>

                  <h3 style={{ fontSize: '1.2rem', color: 'var(--neon-pink)', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px', marginTop: '10px', marginBottom: '6px' }}>
                    Payment Details
                  </h3>

                  <div>
                    <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '5px' }}>Card Number</label>
                    <input 
                      type="text" 
                      required
                      maxLength="19"
                      placeholder="4000 1234 5678 9010" 
                      value={cardNumber}
                      onChange={(e) => {
                        // Format into chunks of 4 digits
                        const v = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
                        const matches = v.match(/\d{4,16}/g);
                        const match = (matches && matches[0]) || '';
                        const parts = [];

                        for (let i = 0, len = match.length; i < len; i += 4) {
                          parts.push(match.substring(i, i + 4));
                        }

                        if (parts.length > 0) {
                          setCardNumber(parts.join(' '));
                        } else {
                          setCardNumber(v);
                        }
                      }}
                      style={{
                        width: '100%', padding: '10px', borderRadius: '6px',
                        background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)', outline: 'none', fontFamily: 'var(--font-body)'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '5px' }}>Cardholder Name</label>
                    <input 
                      type="text" 
                      required
                      placeholder="JOHN DOE" 
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value.toUpperCase())}
                      style={{
                        width: '100%', padding: '10px', borderRadius: '6px',
                        background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)', outline: 'none', fontFamily: 'var(--font-body)'
                      }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '5px' }}>Expiry Date</label>
                      <input 
                        type="text" 
                        required
                        maxLength="5"
                        placeholder="MM/YY" 
                        value={cardExpiry}
                        onChange={(e) => {
                          let v = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
                          if (v.length >= 2) {
                            v = v.substring(0, 2) + '/' + v.substring(2, 4);
                          }
                          setCardExpiry(v);
                        }}
                        style={{
                          width: '100%', padding: '10px', borderRadius: '6px',
                          background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)', outline: 'none', fontFamily: 'var(--font-body)'
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '5px' }}>CVV</label>
                      <input 
                        type="password" 
                        required
                        maxLength="3"
                        placeholder="•••" 
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value.replace(/[^0-9]/gi, ''))}
                        style={{
                          width: '100%', padding: '10px', borderRadius: '6px',
                          background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)', outline: 'none', fontFamily: 'var(--font-body)'
                        }}
                      />
                    </div>
                  </div>

                  {checkoutError && (
                    <div style={{
                      background: 'rgba(255, 71, 87, 0.15)', color: 'var(--neon-red)',
                      border: '1px solid rgba(255,71,87,0.3)', padding: '10px',
                      borderRadius: '6px', fontSize: '0.85rem', marginTop: '10px'
                    }}>
                      ⚠️ {checkoutError}
                    </div>
                  )}

                  <button 
                    type="submit" 
                    className="btn-neon-pink"
                    style={{ width: '100%', padding: '12px', fontSize: '1.1rem', marginTop: '15px' }}
                  >
                    Simulate Payment (${cartTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })})
                  </button>
                </form>

                {/* Right side: Visual Credit Card and Order Summary */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '25px', justifyContent: 'center' }}>
                  
                  {/* Credit Card Graphic */}
                  <div style={{
                    width: '100%', height: '200px',
                    background: 'linear-gradient(135deg, #1b263b 0%, #0d1b2a 100%)',
                    borderRadius: '12px', padding: '24px', display: 'flex', flexDirection: 'column',
                    justifyContent: 'space-between', border: '1px solid rgba(255,255,255,0.1)',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.5)', position: 'relative',
                    overflow: 'hidden'
                  }}>
                    {/* Glowing effect inside card */}
                    <div style={{
                      position: 'absolute', top: '-50%', left: '-50%', width: '200%', height: '200%',
                      background: 'radial-gradient(circle, rgba(0, 242, 254, 0.08) 0%, transparent 60%)',
                      pointerEvents: 'none'
                    }}></div>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', zIndex: 1 }}>
                      <div style={{ width: '50px', height: '35px', background: 'linear-gradient(45deg, #f39c12, #f1c40f)', borderRadius: '6px' }}></div>
                      <span style={{
                        fontFamily: 'var(--font-title)', fontWeight: 700, fontStyle: 'italic',
                        color: 'var(--text-primary)', fontSize: '1.4rem'
                      }}>
                        {getCardType(cardNumber)}
                      </span>
                    </div>

                    <div style={{
                      fontFamily: 'monospace', fontSize: '1.4rem', color: 'var(--text-primary)',
                      letterSpacing: '2px', wordSpacing: '4px', zIndex: 1, margin: '20px 0 10px'
                    }}>
                      {cardNumber || '•••• •••• •••• ••••'}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', zIndex: 1 }}>
                      <div>
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase' }}>Card Holder</span>
                        <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)' }}>{cardName || 'YOUR NAME'}</span>
                      </div>
                      <div>
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase' }}>Expires</span>
                        <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)' }}>{cardExpiry || 'MM/YY'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Tiny Order Summary */}
                  <div className="glass-panel" style={{ padding: '20px', borderColor: 'rgba(255,255,255,0.06)' }}>
                    <h4 style={{ color: 'var(--neon-cyan)', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '8px', marginBottom: '12px' }}>
                      Order Summary
                    </h4>
                    <div style={{ maxHeight: '120px', overflowY: 'auto', paddingRight: '8px' }}>
                      {cart.map(item => (
                        <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-secondary)' }}>
                          <span>{item.name} (x{item.quantity})</span>
                          <span>${(item.price * item.quantity).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '10px', marginTop: '10px', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                      <span>Total Price</span>
                      <span style={{ color: 'var(--neon-cyan)', fontFamily: 'var(--font-title)' }}>
                        ${cartTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>

                </div>

              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
}

export default App;
