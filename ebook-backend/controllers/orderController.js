const Order  = require('../models/Order');
const Book   = require('../models/Book');
const Cart   = require('../models/Cart');
const User   = require('../models/User');
const crypto = require('crypto');
const { sendOrderConfirmation } = require('../services/emailService');

// ─────────────────────────────────────────────────────────────────────────────
//  RAZORPAY PAYMENT INTEGRATION
//  .env required:
//    RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxxx
//    RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxx
// ─────────────────────────────────────────────────────────────────────────────

const getRazorpay = () => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error('Razorpay keys not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env');
  }
  const Razorpay = require('razorpay');
  return new Razorpay({
    key_id:     process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

// ─── POST /api/orders/checkout ────────────────────────────────────────────────
// Creates a Razorpay order and returns order_id + key_id to frontend
exports.createCheckoutSession = async (req, res, next) => {
  try {
    const razorpay = getRazorpay();

    const cart = await Cart.findOne({ user: req.user.id }).populate({
      path: 'items.book',
      select: 'title author coverImage price isFree isPublished',
    });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: 'Your cart is empty.' });
    }

    const validItems = cart.items.filter(item => item.book && item.book.isPublished);
    if (validItems.length === 0) {
      return res.status(400).json({ success: false, message: 'No valid books in cart.' });
    }

    const totalRupees = validItems.reduce((sum, item) => sum + (item.book.price || 0), 0);
    const totalPaise  = Math.round(totalRupees * 100); // Razorpay uses paise (1 INR = 100 paise)

    // Create Razorpay order
    const razorpayOrder = await razorpay.orders.create({
      amount:   totalPaise,
      currency: 'INR',
      receipt:  `order_${Date.now()}`,
      notes: {
        userId:  req.user.id.toString(),
        bookIds: validItems.map(i => i.book._id.toString()).join(','),
      },
    });

    res.json({
      success:        true,
      razorpayOrderId: razorpayOrder.id,
      amount:          razorpayOrder.amount,          // in paise
      currency:        razorpayOrder.currency,
      keyId:           process.env.RAZORPAY_KEY_ID,  // sent to frontend for checkout
      items: validItems.map(i => ({
        id:    i.book._id,
        title: i.book.title,
        price: i.book.price,
        cover: i.book.coverImage?.url || '',
      })),
      totalRupees: parseFloat(totalRupees.toFixed(2)),
      user: {
        name:  req.user.name,
        email: req.user.email,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── POST /api/orders/confirm ─────────────────────────────────────────────────
// Called after Razorpay payment success — verifies signature and creates order
exports.confirmOrder = async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Payment details missing.' });
    }

    // ── Verify signature ──────────────────────────────────────────────────────
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Payment verification failed. Invalid signature.' });
    }

    // ── Idempotency — prevent duplicate orders ────────────────────────────────
    const existing = await Order.findOne({ stripeSessionId: razorpay_order_id });
    if (existing) {
      return res.json({ success: true, order: existing, alreadyProcessed: true });
    }

    // ── Fetch order details from Razorpay to get metadata ────────────────────
    const razorpay     = getRazorpay();
    const razorpayOrder = await razorpay.orders.fetch(razorpay_order_id);

    const userId  = razorpayOrder.notes?.userId;
    const bookIds = razorpayOrder.notes?.bookIds?.split(',') || [];

    if (!userId || bookIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Order metadata missing.' });
    }

    // ── Fetch books ───────────────────────────────────────────────────────────
    const books = await Book.find({ _id: { $in: bookIds } })
      .select('title author coverImage price');

    if (books.length === 0) {
      return res.status(400).json({ success: false, message: 'Could not find purchased books.' });
    }

    // ── Create order record ───────────────────────────────────────────────────
    const order = await Order.create({
      user:  userId,
      books: books.map(b => ({
        book:       b._id,
        title:      b.title,
        author:     b.author,
        coverImage: b.coverImage?.url || '',
        price:      b.price,
      })),
      totalAmount:           razorpayOrder.amount / 100, // convert paise to rupees
      paymentStatus:         'completed',
      paymentMethod:         'razorpay',
      stripeSessionId:       razorpay_order_id,          // reusing field for order id
      stripePaymentIntentId: razorpay_payment_id,        // reusing field for payment id
    });

    // ── Grant book access ─────────────────────────────────────────────────────
    await User.findByIdAndUpdate(userId, {
      $addToSet: { purchasedBooks: { $each: bookIds } },
    });

    // ── Increment sales ───────────────────────────────────────────────────────
    await Book.updateMany({ _id: { $in: bookIds } }, { $inc: { totalSales: 1 } });

    // ── Clear cart ────────────────────────────────────────────────────────────
    await Cart.findOneAndUpdate({ user: userId }, { items: [] });

    // ── Send confirmation email (non-blocking) ────────────────────────────────
    const user = await User.findById(userId).select('name email');
    if (user) sendOrderConfirmation({ user, order }).catch(() => {});

    res.json({ success: true, message: 'Payment verified! Order confirmed.', order });
  } catch (error) {
    next(error);
  }
};

// ─── POST /api/orders/webhook — Razorpay webhook (optional) ──────────────────
exports.stripeWebhook = async (req, res, next) => {
  try {
    const secret    = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers['x-razorpay-signature'];

    if (secret && signature) {
      const expectedSig = crypto
        .createHmac('sha256', secret)
        .update(JSON.stringify(req.body))
        .digest('hex');

      if (expectedSig !== signature) {
        return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
      }
    }

    const event = req.body;

    if (event.event === 'payment.captured') {
      const payment     = event.payload.payment.entity;
      const orderId     = payment.order_id;
      const paymentId   = payment.id;
      const signature   = ''; // webhook doesn't provide signature separately

      // Mark order as completed if pending
      await Order.findOneAndUpdate(
        { stripeSessionId: orderId, paymentStatus: 'pending' },
        { paymentStatus: 'completed', stripePaymentIntentId: paymentId }
      );
    }

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/orders/my ───────────────────────────────────────────────────────
exports.getMyOrders = async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 10);
    const skip  = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      Order.find({ user: req.user.id }).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Order.countDocuments({ user: req.user.id }),
    ]);

    res.json({
      success: true,
      orders,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/orders/:id ──────────────────────────────────────────────────────
exports.getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    if (order.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }
    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/orders — admin ──────────────────────────────────────────────────
exports.getAllOrders = async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 20);
    const skip  = (page - 1) * limit;

    const filter = {};
    if (req.query.status) filter.paymentStatus = req.query.status;
    if (req.query.userId) filter.user = req.query.userId;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(filter),
    ]);

    res.json({
      success: true,
      orders,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

// ─── PUT /api/orders/:id/refund — admin ──────────────────────────────────────
exports.refundOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    if (order.paymentStatus !== 'completed') {
      return res.status(400).json({ success: false, message: 'Only completed orders can be refunded.' });
    }

    // Issue Razorpay refund
    if (order.stripePaymentIntentId && order.stripePaymentIntentId.startsWith('pay_')) {
      try {
        const razorpay = getRazorpay();
        await razorpay.payments.refund(order.stripePaymentIntentId, {
          amount: Math.round(order.totalAmount * 100), // paise
          notes:  { reason: req.body.reason || 'Admin initiated refund' },
        });
      } catch (refundErr) {
        console.error('Razorpay refund error:', refundErr.message);
      }
    }

    order.paymentStatus = 'refunded';
    order.refundedAt    = new Date();
    order.refundReason  = req.body.reason || 'Admin initiated refund';
    await order.save();

    // Revoke book access
    const bookIds = order.books.map(b => b.book);
    await User.findByIdAndUpdate(order.user, { $pullAll: { purchasedBooks: bookIds } });

    res.json({ success: true, message: 'Order refunded successfully.', order });
  } catch (error) {
    next(error);
  }
};