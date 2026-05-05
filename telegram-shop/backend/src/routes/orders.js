import express from 'express';
import db from '../db/index.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Create order (public - for Telegram users)
router.post('/', (req, res) => {
  try {
    const { telegram_id, items, customer_name, customer_phone, customer_address, comment } = req.body;

    if (!telegram_id || !items || items.length === 0) {
      return res.status(400).json({ error: 'Telegram ID and items are required' });
    }

    // Calculate total and validate products
    let totalAmount = 0;
    const orderItemsData = [];

    for (const item of items) {
      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.product_id);
      
      if (!product) {
        return res.status(400).json({ error: `Product ${item.product_id} not found` });
      }

      if (product.stock_quantity < item.quantity) {
        return res.status(400).json({ error: `Not enough stock for ${product.name}` });
      }

      totalAmount += product.price * item.quantity;
      orderItemsData.push({
        product_id: item.product_id,
        product_name: product.name,
        quantity: item.quantity,
        price: product.price
      });
    }

    // Create order
    const orderStmt = db.prepare(`
      INSERT INTO orders (telegram_id, total_amount, customer_name, customer_phone, customer_address, comment)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    const result = orderStmt.run(
      telegram_id,
      totalAmount,
      customer_name || null,
      customer_phone || null,
      customer_address || null,
      comment || null
    );

    const orderId = result.lastInsertRowid;

    // Add order items
    const itemStmt = db.prepare(`
      INSERT INTO order_items (order_id, product_id, product_name, quantity, price)
      VALUES (?, ?, ?, ?, ?)
    `);

    for (const item of orderItemsData) {
      itemStmt.run(orderId, item.product_id, item.product_name, item.quantity, item.price);
      
      // Update stock
      db.prepare(`
        UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?
      `).run(item.quantity, item.product_id);
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    
    res.json({ success: true, order });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// Get user orders
router.get('/user/:telegram_id', (req, res) => {
  try {
    const orders = db.prepare(`
      SELECT * FROM orders 
      WHERE telegram_id = ? 
      ORDER BY created_at DESC
    `).all(req.params.telegram_id);

    // Get items for each order
    const ordersWithItems = orders.map(order => {
      const items = db.prepare(`
        SELECT * FROM order_items WHERE order_id = ?
      `).all(order.id);
      return { ...order, items };
    });

    res.json(ordersWithItems);
  } catch (error) {
    console.error('Get user orders error:', error);
    res.status(500).json({ error: 'Failed to get orders' });
  }
});

// Admin: Get all orders
router.get('/', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { status, limit = 100 } = req.query;
    
    let query = 'SELECT * FROM orders';
    const params = [];

    if (status) {
      query += ' WHERE status = ?';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC LIMIT ?';
    params.push(parseInt(limit));

    const orders = db.prepare(query).all(...params);

    // Get items for each order
    const ordersWithItems = orders.map(order => {
      const items = db.prepare(`
        SELECT * FROM order_items WHERE order_id = ?
      `).all(order.id);
      return { ...order, items };
    });

    res.json(ordersWithItems);
  } catch (error) {
    console.error('Get all orders error:', error);
    res.status(500).json({ error: 'Failed to get orders' });
  }
});

// Admin: Get single order
router.get('/:id', authenticateToken, requireAdmin, (req, res) => {
  try {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const items = db.prepare(`
      SELECT * FROM order_items WHERE order_id = ?
    `).all(order.id);

    res.json({ ...order, items });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ error: 'Failed to get order' });
  }
});

// Admin: Update order status
router.patch('/:id/status', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { status } = req.body;
    const orderId = req.params.id;

    const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
    
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, orderId);
    
    const updatedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    
    res.json({ success: true, order: updatedOrder });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

export default router;
