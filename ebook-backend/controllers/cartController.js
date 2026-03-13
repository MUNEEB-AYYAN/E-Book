const Cart = require('../models/Cart');
const Book = require('../models/Book');
const User = require('../models/User');

// ─── GET /api/cart ────────────────────────────────────────────────────────────
exports.getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user.id }).populate({
      path: 'items.book',
      select: 'title author coverImage price originalPrice isFree isPublished rating',
    });

    if (!cart) {
      cart = await Cart.create({ user: req.user.id, items: [] });
      return res.json({ success: true, cart, total: 0, itemCount: 0 });
    }

    // Filter out: unpublished books + books the user already owns
    const user = await User.findById(req.user.id).select('purchasedBooks');
    const purchasedSet = new Set(user.purchasedBooks.map((id) => id.toString()));

    const validItems = cart.items.filter(
      (item) => item.book && item.book.isPublished && !purchasedSet.has(item.book._id.toString())
    );

    if (validItems.length !== cart.items.length) {
      cart.items = validItems;
      await cart.save();
    }

    const total = validItems.reduce((sum, item) => sum + (item.book?.price || 0), 0);

    res.json({
      success: true,
      cart,
      total: parseFloat(total.toFixed(2)),
      itemCount: validItems.length,
    });
  } catch (error) {
    next(error);
  }
};

// ─── POST /api/cart/add ───────────────────────────────────────────────────────
exports.addToCart = async (req, res, next) => {
  try {
    const { bookId } = req.body;
    if (!bookId) {
      return res.status(400).json({ success: false, message: 'Book ID is required.' });
    }

    const book = await Book.findOne({ _id: bookId, isPublished: true });
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found or unavailable.' });
    }

    // Check if user already owns this book
    const user = await User.findById(req.user.id).select('purchasedBooks');
    if (user.ownsBook(bookId)) {
      return res.status(400).json({ success: false, message: 'You already own this book. Find it in your Library.' });
    }

    let cart = await Cart.findOne({ user: req.user.id });
    if (!cart) cart = await Cart.create({ user: req.user.id, items: [] });

    if (cart.hasBook(bookId)) {
      return res.status(400).json({ success: false, message: 'This book is already in your cart.' });
    }

    cart.items.push({ book: bookId });
    await cart.save();
    await cart.populate({ path: 'items.book', select: 'title author coverImage price isFree' });

    res.status(201).json({ success: true, message: `"${book.title}" added to cart.`, cart });
  } catch (error) {
    next(error);
  }
};

// ─── DELETE /api/cart/remove/:bookId ─────────────────────────────────────────
exports.removeFromCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found.' });
    }

    if (!cart.hasBook(req.params.bookId)) {
      return res.status(404).json({ success: false, message: 'Book not in cart.' });
    }

    cart.removeBook(req.params.bookId);
    await cart.save();

    res.json({ success: true, message: 'Book removed from cart.' });
  } catch (error) {
    next(error);
  }
};

// ─── DELETE /api/cart/clear ────────────────────────────────────────────────────
exports.clearCart = async (req, res, next) => {
  try {
    await Cart.findOneAndUpdate({ user: req.user.id }, { items: [] });
    res.json({ success: true, message: 'Cart cleared.' });
  } catch (error) {
    next(error);
  }
};
