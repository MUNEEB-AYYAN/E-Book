const express = require('express');
const router = express.Router();
const {
  getBooks,
  getFeaturedBooks,
  getPopularBooks,
  getBook,
  getBookReader,
  createBook,
  updateBook,
  deleteBook,
  addReview,
  deleteReview,
} = require('../controllers/bookController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');
const { validateBook, validateReview, validateObjectId } = require('../middleware/validators');

// Public
router.get('/', getBooks);
router.get('/featured', getFeaturedBooks);
router.get('/popular', getPopularBooks);

// Public but enriched if logged in
router.get('/:id', validateObjectId(), optionalAuth, getBook);

// Protected
router.get('/:id/reader', validateObjectId(), protect, getBookReader);

// Reviews
router.post('/:id/reviews', validateObjectId(), protect, validateReview, addReview);
router.delete('/:id/reviews/:reviewId', protect, deleteReview);

// Admin only
const bookUpload = upload.fields([
  { name: 'coverImage', maxCount: 1 },
  { name: 'pdfFile', maxCount: 1 },
]);

router.post('/', protect, authorize('admin'), bookUpload, validateBook, createBook);
router.put('/:id', validateObjectId(), protect, authorize('admin'), bookUpload, updateBook);
router.delete('/:id', validateObjectId(), protect, authorize('admin'), deleteBook);

module.exports = router;
