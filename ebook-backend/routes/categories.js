const express = require('express');
const router = express.Router();
const {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const { protect, authorize } = require('../middleware/auth');
const { validateCategory, validateObjectId } = require('../middleware/validators');

router.get('/', getCategories);
router.get('/:id', getCategory);

router.post('/', protect, authorize('admin'), validateCategory, createCategory);
router.put('/:id', validateObjectId(), protect, authorize('admin'), updateCategory);
router.delete('/:id', validateObjectId(), protect, authorize('admin'), deleteCategory);

module.exports = router;
