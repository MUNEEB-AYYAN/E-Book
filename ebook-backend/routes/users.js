const express = require('express');
const router = express.Router();
const {
  getLibrary,
  getWishlist,
  toggleWishlist,
  updateReadingProgress,
  getReadingProgress,
  getBookmarks,
  addBookmark,
  updateBookmark,
  deleteBookmark,
  getAllUsers,
  getUserById,
  updateUserStatus,
  updateUserRole,
  getAdminStats,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const { validateBookmark, validateObjectId } = require('../middleware/validators');

router.use(protect);

// Library
router.get('/library', getLibrary);

// Wishlist
router.get('/wishlist', getWishlist);
router.post('/wishlist/:bookId', toggleWishlist);

// Reading progress
router.post('/reading-progress', updateReadingProgress);
router.get('/reading-progress/:bookId', getReadingProgress);

// Bookmarks
router.get('/bookmarks/:bookId', getBookmarks);
router.post('/bookmarks', validateBookmark, addBookmark);
router.put('/bookmarks/:id', updateBookmark);
router.delete('/bookmarks/:id', deleteBookmark);

// Admin routes
router.get('/admin/stats', authorize('admin'), getAdminStats);
router.get('/admin/all', authorize('admin'), getAllUsers);
router.get('/admin/:id', validateObjectId(), authorize('admin'), getUserById);
router.put('/admin/:id/status', validateObjectId(), authorize('admin'), updateUserStatus);
router.put('/admin/:id/role', validateObjectId(), authorize('admin'), updateUserRole);

module.exports = router;
