import express from 'express';
import db from '../db/index.js';

const router = express.Router();

// Get all categories (public)
router.get('/', (req, res) => {
  try {
    const categories = db.prepare(`
      SELECT * FROM categories 
      WHERE is_active = 1 
      ORDER BY sort_order, created_at
    `).all();

    // Count products in each category
    const categoriesWithCount = categories.map(cat => {
      const count = db.prepare(
        'SELECT COUNT(*) as count FROM products WHERE category_id = ? AND is_active = 1'
      ).get(cat.id);
      return { ...cat, productCount: count.count };
    });

    res.json(categoriesWithCount);
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Failed to get categories' });
  }
});

// Get single category (public)
router.get('/:id', (req, res) => {
  try {
    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
    
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    res.json(category);
  } catch (error) {
    console.error('Get category error:', error);
    res.status(500).json({ error: 'Failed to get category' });
  }
});

// Admin routes
router.post('/', (req, res) => {
  try {
    const { name, description, image_url, sort_order = 0, is_active = 1 } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Category name is required' });
    }

    const stmt = db.prepare(`
      INSERT INTO categories (name, description, image_url, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(name, description || null, image_url || null, sort_order, is_active);
    
    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);
    
    res.json({ success: true, category });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

router.put('/:id', (req, res) => {
  try {
    const { name, description, image_url, sort_order, is_active } = req.body;
    const categoryId = req.params.id;

    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(categoryId);
    if (!existing) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const stmt = db.prepare(`
      UPDATE categories 
      SET name = ?, description = ?, image_url = ?, sort_order = ?, is_active = ?
      WHERE id = ?
    `);
    
    stmt.run(
      name || existing.name,
      description !== undefined ? description : existing.description,
      image_url !== undefined ? image_url : existing.image_url,
      sort_order !== undefined ? sort_order : existing.sort_order,
      is_active !== undefined ? is_active : existing.is_active,
      categoryId
    );
    
    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(categoryId);
    
    res.json({ success: true, category });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({ error: 'Failed to update category' });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const categoryId = req.params.id;

    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(categoryId);
    if (!existing) {
      return res.status(404).json({ error: 'Category not found' });
    }

    // Check if category has products
    const productCount = db.prepare(
      'SELECT COUNT(*) as count FROM products WHERE category_id = ?'
    ).get(categoryId).count;

    if (productCount > 0) {
      return res.status(400).json({ error: 'Cannot delete category with products' });
    }

    db.prepare('DELETE FROM categories WHERE id = ?').run(categoryId);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

export default router;
