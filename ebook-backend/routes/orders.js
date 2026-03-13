const express = require('express');
const router = express.Router();
const {
  createCheckoutSession,
  confirmOrder,
  stripeWebhook,
  getMyOrders,
  getOrder,
  getAllOrders,
  refundOrder,
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

// Stripe webhook — must use raw body, NOT json-parsed body
router.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  stripeWebhook
);

// Protected routes
router.use(protect);

router.post('/checkout', createCheckoutSession);
router.post('/confirm', confirmOrder);
router.get('/my', getMyOrders);
router.get('/:id', getOrder);

// Admin only
router.get('/', authorize('admin'), getAllOrders);
router.put('/:id/refund', authorize('admin'), refundOrder);

module.exports = router;
