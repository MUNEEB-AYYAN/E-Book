const Book = require('../models/Book');
const Review = require('../models/Review');
const User = require('../models/User');
const Category = require('../models/Category');
const { uploadToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');

// ─── GET /api/books  (public, paginated, filterable) ──────────────────────────
exports.getBooks = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const filter = { isPublished: true };

    // Full-text search
    if (req.query.search && req.query.search.trim()) {
      filter.$text = { $search: req.query.search.trim() };
    }

    // Category filter
    if (req.query.category) filter.category = req.query.category;

    // Price range
    if (req.query.minPrice !== undefined || req.query.maxPrice !== undefined) {
      filter.price = {};
      if (req.query.minPrice !== undefined) filter.price.$gte = parseFloat(req.query.minPrice) || 0;
      if (req.query.maxPrice !== undefined) filter.price.$lte = parseFloat(req.query.maxPrice) || 999999;
    }

    // Free books only
    if (req.query.isFree === 'true') filter.isFree = true;

    // Featured only
    if (req.query.isFeatured === 'true') filter.isFeatured = true;

    // Sort
    const sortMap = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      rating: { 'rating.average': -1 },
      popular: { totalSales: -1 },
      title_asc: { title: 1 },
    };
    const sort = sortMap[req.query.sort] || { createdAt: -1 };

    const [books, total] = await Promise.all([
      Book.find(filter)
        .populate('category', 'name slug color')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .select('-pdfFile.publicId'), // Don't expose Cloudinary IDs
      Book.countDocuments(filter),
    ]);

    res.json({
      success: true,
      books,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/books/featured ──────────────────────────────────────────────────
exports.getFeaturedBooks = async (req, res, next) => {
  try {
    const books = await Book.find({ isFeatured: true, isPublished: true })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(parseInt(req.query.limit) || 8)
      .select('-pdfFile.publicId');

    res.json({ success: true, books });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/books/popular ───────────────────────────────────────────────────
exports.getPopularBooks = async (req, res, next) => {
  try {
    const books = await Book.find({ isPublished: true })
      .populate('category', 'name slug')
      .sort({ totalSales: -1, 'rating.average': -1 })
      .limit(parseInt(req.query.limit) || 10)
      .select('-pdfFile.publicId');

    res.json({ success: true, books });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/books/:id  (optionally authenticated) ───────────────────────────
exports.getBook = async (req, res, next) => {
  try {
    const book = await Book.findOne({ _id: req.params.id, isPublished: true })
      .populate('category', 'name slug color')
      .populate({
        path: 'reviews',
        populate: { path: 'user', select: 'name avatar' },
        options: { limit: 20, sort: { createdAt: -1 } },
      })
      .select('-pdfFile.url -pdfFile.publicId'); // Don't expose PDF URL on detail page

    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    // Check ownership
    let userOwns = false;
    let userReview = null;
    let userWishlisted = false;

    if (req.user) {
      const user = await User.findById(req.user.id).select('purchasedBooks wishlist');
      userOwns = user.ownsBook(book._id);
      userWishlisted = user.hasInWishlist(book._id);

      if (userOwns) {
        userReview = await Review.findOne({ user: req.user.id, book: book._id });
      }
    }

    res.json({ success: true, book, userOwns, userReview, userWishlisted });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/books/:id/reader (protected - must own book) ────────────────────
exports.getBookReader = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('purchasedBooks');

    if (!user.ownsBook(req.params.id)) {
      return res.status(403).json({ success: false, message: 'You do not own this book. Please purchase it to read.' });
    }

    const book = await Book.findById(req.params.id)
      .populate('category', 'name')
      .select('+pdfFile.url'); // Expose PDF URL only to owners

    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    res.json({ success: true, book });
  } catch (error) {
    next(error);
  }
};

// ─── POST /api/books (admin) ──────────────────────────────────────────────────
exports.createBook = async (req, res, next) => {
  try {
    // Debug: log incoming fields (remove after fixing)
    console.log('📦 req.body:', req.body);
    console.log('📁 req.files:', req.files ? Object.keys(req.files) : 'none');

    const bookData = { ...req.body, addedBy: req.user.id };

    // Parse JSON fields if sent as strings (multipart/form-data sends everything as strings)
    if (typeof bookData.tags === 'string') {
      try { bookData.tags = JSON.parse(bookData.tags); } catch { bookData.tags = []; }
    }
    // Always parse price (even "0" is valid)
    if (bookData.price !== undefined) bookData.price = parseFloat(bookData.price) || 0;
    if (bookData.originalPrice !== undefined && bookData.originalPrice !== '') {
      bookData.originalPrice = parseFloat(bookData.originalPrice) || 0;
    } else if (bookData.originalPrice === '') {
      delete bookData.originalPrice;
    }
    // Convert string booleans from FormData
    if (bookData.isFeatured !== undefined) bookData.isFeatured = bookData.isFeatured === 'true' || bookData.isFeatured === true;
    if (bookData.isPublished !== undefined) bookData.isPublished = bookData.isPublished === 'true' || bookData.isPublished === true;
    if (bookData.previewPages !== undefined) bookData.previewPages = parseInt(bookData.previewPages) || 0;

    // Handle file uploads
    if (req.files?.coverImage?.[0]) {
      const result = await uploadToCloudinary(req.files.coverImage[0].path, 'covers', 'image');
      bookData.coverImage = result;
    } else if (bookData.coverImageUrl) {
      bookData.coverImage = { url: bookData.coverImageUrl, publicId: '' };
      delete bookData.coverImageUrl;
    } else if (!bookData.coverImage) {
      return res.status(400).json({ success: false, message: 'Cover image required. Upload a file or send coverImageUrl.' });
    }

    if (req.files?.pdfFile?.[0]) {
      const result = await uploadToCloudinary(req.files.pdfFile[0].path, 'pdfs', 'raw');
      bookData.pdfFile = {
        url: result.url,
        publicId: result.publicId,
        pages: parseInt(bookData.pages) || 0,
        sizeBytes: req.files.pdfFile[0].size || 0,
      };
    }

    const book = await Book.create(bookData);
    await book.populate('category', 'name slug');

    res.status(201).json({ success: true, message: 'Book created successfully.', book });
  } catch (error) {
    next(error);
  }
};

// ─── PUT /api/books/:id (admin) ───────────────────────────────────────────────
exports.updateBook = async (req, res, next) => {
  try {
    const existing = await Book.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const updates = { ...req.body };
    if (typeof updates.tags === 'string') {
      try { updates.tags = JSON.parse(updates.tags); } catch { delete updates.tags; }
    }
    if (updates.price !== undefined) updates.price = parseFloat(updates.price) || 0;
    if (updates.originalPrice !== undefined && updates.originalPrice !== '') {
      updates.originalPrice = parseFloat(updates.originalPrice) || 0;
    } else if (updates.originalPrice === '') {
      delete updates.originalPrice;
    }
    if (updates.isFeatured !== undefined) updates.isFeatured = updates.isFeatured === 'true' || updates.isFeatured === true;
    if (updates.isPublished !== undefined) updates.isPublished = updates.isPublished === 'true' || updates.isPublished === true;
    if (updates.previewPages !== undefined) updates.previewPages = parseInt(updates.previewPages) || 0;

    // Replace cover image
    if (req.files?.coverImage?.[0]) {
      if (existing.coverImage?.publicId) {
        await deleteFromCloudinary(existing.coverImage.publicId, 'image');
      }
      updates.coverImage = await uploadToCloudinary(req.files.coverImage[0].path, 'covers', 'image');
    }

    // Replace PDF
    if (req.files?.pdfFile?.[0]) {
      if (existing.pdfFile?.publicId) {
        await deleteFromCloudinary(existing.pdfFile.publicId, 'raw');
      }
      const result = await uploadToCloudinary(req.files.pdfFile[0].path, 'pdfs', 'raw');
      updates.pdfFile = {
        url: result.url,
        publicId: result.publicId,
        pages: parseInt(updates.pages) || existing.pdfFile?.pages || 0,
        sizeBytes: req.files.pdfFile[0].size || 0,
      };
    }

    const book = await Book.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('category', 'name slug');

    res.json({ success: true, message: 'Book updated successfully.', book });
  } catch (error) {
    next(error);
  }
};

// ─── DELETE /api/books/:id (admin) ────────────────────────────────────────────
exports.deleteBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    // Delete files from Cloudinary
    if (book.coverImage?.publicId) {
      await deleteFromCloudinary(book.coverImage.publicId, 'image');
    }
    if (book.pdfFile?.publicId) {
      await deleteFromCloudinary(book.pdfFile.publicId, 'raw');
    }

    // Delete the book and its reviews
    await Promise.all([
      Book.findByIdAndDelete(req.params.id),
      Review.deleteMany({ book: req.params.id }),
    ]);

    res.json({ success: true, message: 'Book deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

// ─── POST /api/books/:id/reviews (protected, must own book) ───────────────────
exports.addReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    const bookId = req.params.id;

    const book = await Book.findOne({ _id: bookId, isPublished: true });
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const user = await User.findById(req.user.id).select('purchasedBooks');
    if (!user.ownsBook(bookId)) {
      return res.status(403).json({ success: false, message: 'You must purchase this book before reviewing it.' });
    }

    // Upsert: update existing review or create new one
    const existingReview = await Review.findOne({ user: req.user.id, book: bookId });

    let review;
    if (existingReview) {
      existingReview.rating = rating;
      existingReview.comment = comment;
      await existingReview.save();
      review = existingReview;
    } else {
      review = await Review.create({
        user: req.user.id,
        book: bookId,
        rating,
        comment,
        isVerifiedPurchase: true,
      });
    }

    await review.populate('user', 'name avatar');

    res.status(existingReview ? 200 : 201).json({
      success: true,
      message: existingReview ? 'Review updated.' : 'Review submitted.',
      review,
    });
  } catch (error) {
    next(error);
  }
};

// ─── DELETE /api/books/:id/reviews/:reviewId ──────────────────────────────────
exports.deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findOne({
      _id: req.params.reviewId,
      book: req.params.id,
    });

    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    // Allow owner or admin to delete
    if (review.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this review.' });
    }

    await Review.findOneAndDelete({ _id: req.params.reviewId });

    res.json({ success: true, message: 'Review deleted.' });
  } catch (error) {
    next(error);
  }
};