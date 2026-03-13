const Category = require('../models/Category');
const Book = require('../models/Book');

// ─── GET /api/categories ──────────────────────────────────────────────────────
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true })
      .populate('bookCount')
      .sort({ sortOrder: 1, name: 1 });

    res.json({ success: true, categories });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/categories/:id ──────────────────────────────────────────────────
exports.getCategory = async (req, res, next) => {
  try {
    const category = await Category.findOne({
      $or: [{ _id: req.params.id }, { slug: req.params.id }],
    }).populate('bookCount');

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    res.json({ success: true, category });
  } catch (error) {
    next(error);
  }
};

// ─── POST /api/categories (admin) ────────────────────────────────────────────
exports.createCategory = async (req, res, next) => {
  try {
    const { name, description, icon, color, sortOrder } = req.body;

    const exists = await Category.findOne({ name: { $regex: new RegExp(`^${name.trim()}$`, 'i') } });
    if (exists) {
      return res.status(400).json({ success: false, message: 'A category with this name already exists.' });
    }

    const category = await Category.create({ name: name.trim(), description, icon, color, sortOrder });

    res.status(201).json({ success: true, message: 'Category created.', category });
  } catch (error) {
    next(error);
  }
};

// ─── PUT /api/categories/:id (admin) ─────────────────────────────────────────
exports.updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    res.json({ success: true, message: 'Category updated.', category });
  } catch (error) {
    next(error);
  }
};

// ─── DELETE /api/categories/:id (admin) ──────────────────────────────────────
exports.deleteCategory = async (req, res, next) => {
  try {
    const bookCount = await Book.countDocuments({ category: req.params.id });
    if (bookCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category — it contains ${bookCount} book(s). Reassign them first.`,
      });
    }

    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    res.json({ success: true, message: 'Category deleted.' });
  } catch (error) {
    next(error);
  }
};
