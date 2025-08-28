import React, { useState, useEffect } from "react";

function formatCurrency(v) {
  try {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(v);
  } catch (e) {
    return 'IDR ' + v;
  }
}

function App() {
  const [amount, setAmount] = useState(20000);
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState([]);
  const API_BASE = (process.env.REACT_APP_API_BASE || "http://localhost:3001/api").replace(/\/+$/, '');

  const fetchOrders = async () => {
    try {
      const res = await fetch(`${API_BASE}/orders`);
      if (!res.ok) return;
      const data = await res.json();
      setOrders(data);
    } catch (e) {
      console.warn('Failed fetch orders', e.message);
    }
  };

  useEffect(() => {
    fetchOrders();
    const t = setInterval(fetchOrders, 5000);
    return () => clearInterval(t);
  }, []);

  const pay = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, name: "Player1", email: "player1@example.com" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create order");

      // Open Snap if available, otherwise redirect
      if (window.snap && data.snap_token) {
        window.snap.pay(data.snap_token, {
          onSuccess: function(result){ alert("Payment success! " + JSON.stringify(result)); fetchOrders(); },
          onPending: function(result){ alert("Payment pending " + JSON.stringify(result)); fetchOrders(); },
          onError: function(result){ alert("Payment failed " + JSON.stringify(result)); fetchOrders(); },
          onClose: function(){ alert("You closed the popup without finishing the payment"); }
        });
      } else if (data.snap_redirect_url) {
        window.location.href = data.snap_redirect_url;
      } else {
        alert("Snap is not loaded and no redirect URL available.");
      }
    } catch (e) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 920, margin: "24px auto", fontFamily: "Inter, Roboto, sans-serif", padding: 16 }}>
      <h1>Top-Up Game</h1>
      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end' }}>
        <div style={{ flex: 1 }}>
          <label style={{ display: 'block', marginBottom: 8 }}>Nominal Top-Up (IDR)</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(parseInt(e.target.value || "0", 10))}
            style={{ padding: 8, fontSize: 16, width: '100%' }}
          />
        </div>
        <div>
          <button onClick={pay} disabled={loading || amount <= 0} style={{ padding: "10px 18px", fontSize: 16 }}>
            {loading ? "Memproses..." : "Bayar Sekarang"}
          </button>
        </div>
      </div>

      <p style={{ marginTop: 12, color: "#555" }}>
        Backend Rails berjalan di <code>{API_BASE}</code>. Pastikan MIDTRANS_CLIENT_KEY diset di <code>public/index.html</code> (data-client-key).
      </p>

      <section style={{ marginTop: 28 }}>
        <h2>Riwayat Order (terbaru)</h2>
        {orders.length === 0 ? (
          <p>Tidak ada order.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>
                  <th style={{ padding: '8px 6px' }}>Order ID</th>
                  <th style={{ padding: '8px 6px' }}>Nama</th>
                  <th style={{ padding: '8px 6px' }}>Jumlah</th>
                  <th style={{ padding: '8px 6px' }}>Status</th>
                  <th style={{ padding: '8px 6px' }}>Waktu</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                    <td style={{ padding: '8px 6px' }}>{o.order_id}</td>
                    <td style={{ padding: '8px 6px' }}>{o.customer_name || '-'}</td>
                    <td style={{ padding: '8px 6px' }}>{formatCurrency(o.amount)}</td>
                    <td style={{ padding: '8px 6px' }}>{o.status}</td>
                    <td style={{ padding: '8px 6px' }}>{new Date(o.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default App;
