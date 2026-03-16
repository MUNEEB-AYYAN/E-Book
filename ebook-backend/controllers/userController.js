const User = require('../models/User');
const Book = require('../models/Book');
const Order = require('../models/Order');
const Bookmark = require('../models/Bookmark');
const Review = require('../models/Review');

// ─────────────────────────────────────────────────────────────────────────────
//  LIBRARY
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/users/library
exports.getLibrary = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .populate({
        path: 'purchasedBooks',
        select: 'title author coverImage pdfFile rating isFree pdfFile category',
        populate: { path: 'category', select: 'name' },
      })
      .lean();

    const progressMap = {};
    (user.readingProgress || []).forEach((p) => {
      if (p.book) progressMap[p.book.toString()] = p;
    });

    const library = user.purchasedBooks.map((book) => ({
      ...book,
      readingProgress: progressMap[book._id.toString()] || null,
    }));

    const recentlyRead = [...library]
      .filter((b) => b.readingProgress)
      .sort((a, b) => new Date(b.readingProgress.lastRead) - new Date(a.readingProgress.lastRead))
      .slice(0, 10);

    res.json({ success: true, library, recentlyRead });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
//  WISHLIST
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/users/wishlist
exports.getWishlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate({
      path: 'wishlist',
      select: 'title author coverImage price originalPrice isFree rating category',
      populate: { path: 'category', select: 'name' },
    });

    res.json({ success: true, wishlist: user.wishlist });
  } catch (error) {
    next(error);
  }
};

// POST /api/users/wishlist/:bookId  (toggle)
exports.toggleWishlist = async (req, res, next) => {
  try {
    const { bookId } = req.params;

    const book = await Book.findOne({ _id: bookId, isPublished: true });
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const user = await User.findById(req.user.id).select('wishlist');
    const inWishlist = user.hasInWishlist(bookId);

    if (inWishlist) {
      user.wishlist = user.wishlist.filter((id) => id.toString() !== bookId);
    } else {
      user.wishlist.push(bookId);
    }

    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      inWishlist: !inWishlist,
      message: !inWishlist ? `"${book.title}" added to wishlist.` : `"${book.title}" removed from wishlist.`,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
//  READING PROGRESS
// ─────────────────────────────────────────────────────────────────────────────

// POST /api/users/reading-progress
exports.updateReadingProgress = async (req, res, next) => {
  try {
    const { bookId, currentPage, percentage } = req.body;

    if (!bookId) return res.status(400).json({ success: false, message: 'Book ID is required.' });

    // Verify ownership
    const user = await User.findById(req.user.id).select('purchasedBooks readingProgress');
    if (!user.ownsBook(bookId)) {
      return res.status(403).json({ success: false, message: 'You do not own this book.' });
    }

    const idx = user.readingProgress.findIndex((p) => p.book?.toString() === bookId);
    const progressData = {
      book: bookId,
      currentPage: Math.max(1, parseInt(currentPage) || 1),
      percentage: Math.min(100, Math.max(0, parseFloat(percentage) || 0)),
      lastRead: new Date(),
    };

    if (idx >= 0) {
      user.readingProgress[idx] = progressData;
    } else {
      user.readingProgress.push(progressData);
    }

    await user.save({ validateBeforeSave: false });

    res.json({ success: true, message: 'Progress saved.' });
  } catch (error) {
    next(error);
  }
};

// GET /api/users/reading-progress/:bookId
exports.getReadingProgress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('readingProgress');
    const progress = user.readingProgress.find((p) => p.book?.toString() === req.params.bookId);
    res.json({ success: true, progress: progress || null });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
//  BOOKMARKS
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/users/bookmarks/:bookId
exports.getBookmarks = async (req, res, next) => {
  try {
    // Verify ownership
    const user = await User.findById(req.user.id).select('purchasedBooks');
    if (!user.ownsBook(req.params.bookId)) {
      return res.status(403).json({ success: false, message: 'You do not own this book.' });
    }

    const bookmarks = await Bookmark.find({
      user: req.user.id,
      book: req.params.bookId,
    }).sort({ pageNumber: 1 });

    res.json({ success: true, bookmarks });
  } catch (error) {
    next(error);
  }
};

// POST /api/users/bookmarks
exports.addBookmark = async (req, res, next) => {
  try {
    const { bookId, pageNumber, note, label, color } = req.body;

    const user = await User.findById(req.user.id).select('purchasedBooks');
    if (!user.ownsBook(bookId)) {
      return res.status(403).json({ success: false, message: 'You do not own this book.' });
    }

    const bookmark = await Bookmark.create({
      user: req.user.id,
      book: bookId,
      pageNumber,
      note: note || '',
      label: label || `Page ${pageNumber}`,
      color: color || 'yellow',
    });

    res.status(201).json({ success: true, message: 'Bookmark saved.', bookmark });
  } catch (error) {
    next(error);
  }
};

// PUT /api/users/bookmarks/:id
exports.updateBookmark = async (req, res, next) => {
  try {
    const bookmark = await Bookmark.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { note: req.body.note, label: req.body.label, color: req.body.color },
      { new: true, runValidators: true }
    );

    if (!bookmark) {
      return res.status(404).json({ success: false, message: 'Bookmark not found.' });
    }

    res.json({ success: true, message: 'Bookmark updated.', bookmark });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/users/bookmarks/:id
exports.deleteBookmark = async (req, res, next) => {
  try {
    const bookmark = await Bookmark.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!bookmark) {
      return res.status(404).json({ success: false, message: 'Bookmark not found.' });
    }

    res.json({ success: true, message: 'Bookmark deleted.' });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
//  ADMIN — USER MANAGEMENT
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/users/admin/all
exports.getAllUsers = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 20);
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      users,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/users/admin/:id
exports.getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('purchasedBooks', 'title author coverImage price');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const orders = await Order.find({ user: req.params.id })
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({ success: true, user, orders });
  } catch (error) {
    next(error);
  }
};

// PUT /api/users/admin/:id/status
exports.updateUserStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ success: false, message: 'isActive must be a boolean.' });
    }

    // Prevent deactivating yourself
    if (req.params.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate your own account.' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.json({
      success: true,
      message: `User account ${isActive ? 'activated' : 'deactivated'}.`,
      user,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/users/admin/:id/role
exports.updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Role must be user or admin.' });
    }

    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    res.json({ success: true, message: `User role updated to ${role}.`, user });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
//  ADMIN — DASHBOARD ANALYTICS
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/users/admin/stats
exports.getAdminStats = async (req, res, next) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
    const oneYearAgo = new Date(now - 365 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      newUsersThisMonth,
      totalBooks,
      publishedBooks,
      totalOrders,
      completedOrders,
      revenueAgg,
      monthlyRevenueAgg,
      popularBooks,
      recentOrders,
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'user', createdAt: { $gte: thirtyDaysAgo } }),
      Book.countDocuments(),
      Book.countDocuments({ isPublished: true }),
      Order.countDocuments(),
      Order.countDocuments({ paymentStatus: 'completed' }),
      Order.aggregate([
        { $match: { paymentStatus: 'completed' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Order.aggregate([
        { $match: { paymentStatus: 'completed', createdAt: { $gte: oneYearAgo } } },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            revenue: { $sum: '$totalAmount' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Book.find({ isPublished: true })
        .sort({ totalSales: -1, 'rating.average': -1 })
        .limit(5)
        .select('title author coverImage totalSales rating price'),
      Order.find({ paymentStatus: 'completed' })
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .limit(10),
    ]);

    const totalRevenue = revenueAgg[0]?.total || 0;

    res.json({
      success: true,
      stats: {
        users:  { total: totalUsers  || 0, newThisMonth: newUsersThisMonth || 0 },
        books:  { total: totalBooks  || 0, published: publishedBooks || 0 },
        orders: { total: totalOrders || 0, completed: completedOrders || 0 },
        revenue: { total: parseFloat((totalRevenue || 0).toFixed(2)) },
        popularBooks:   popularBooks   || [],
        monthlyRevenue: monthlyRevenueAgg || [],
        recentOrders:   recentOrders   || [],
      },
    });
  } catch (error) {
    next(error);
  }
};