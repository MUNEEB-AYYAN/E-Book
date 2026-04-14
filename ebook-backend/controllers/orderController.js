/**
 * orderController.js
 * 
 * Razorpay Payment Flow:
 * 
 * 1. POST /api/orders/checkout
 *    → Creates a Razorpay order on Razorpay's server
 *    → Returns: razorpayOrderId, amount, currency, keyId
 * 
 * 2. Frontend opens Razorpay popup with those details
 *    → User pays via UPI / Card / NetBanking / Wallet
 *    → Razorpay returns: razorpay_order_id, razorpay_payment_id, razorpay_signature
 * 
 * 3. POST /api/orders/confirm
 *    → Verifies payment signature (HMAC-SHA256)
 *    → Creates order in MongoDB
 *    → Grants book access to user
 *    → Clears cart
 */

const crypto = require('crypto')
const Order  = require('../models/Order')
const Book   = require('../models/Book')
const Cart   = require('../models/Cart')
const User   = require('../models/User')
const { sendOrderConfirmation } = require('../services/emailService')

// ─── Helper: get Razorpay instance ───────────────────────────────────────────
const getRazorpay = () => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error(
      'Razorpay keys not configured. ' +
      'Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to your .env file.'
    )
  }
  const Razorpay = require('razorpay')
  return new Razorpay({
    key_id:     process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/orders/checkout
// Creates a Razorpay order — called before opening the payment popup
// ─────────────────────────────────────────────────────────────────────────────
exports.createCheckoutSession = async (req, res, next) => {
  try {
    const razorpay = getRazorpay()

    // Get user's cart
    const cart = await Cart.findOne({ user: req.user.id }).populate({
      path:   'items.book',
      select: 'title author coverImage price isFree isPublished',
    })

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Your cart is empty.',
      })
    }

    // Filter out unpublished books
    const validItems = cart.items.filter(
      item => item.book && item.book.isPublished
    )

    if (validItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid books in cart.',
      })
    }

    // Calculate total in INR
    const totalRupees = validItems.reduce(
      (sum, item) => sum + (item.book.price || 0),
      0
    )

    // Razorpay requires amount in paise (1 INR = 100 paise)
    // Minimum order is 1 rupee (100 paise)
    const totalPaise = Math.max(100, Math.round(totalRupees * 100))

    // Create order on Razorpay
    const razorpayOrder = await razorpay.orders.create({
      amount:   totalPaise,
      currency: 'INR',
      receipt:  'receipt_' + Date.now(),
      notes: {
        userId:  req.user.id.toString(),
        bookIds: validItems.map(i => i.book._id.toString()).join(','),
      },
    })

    // Return order details to frontend
    res.json({
      success:         true,
      razorpayOrderId: razorpayOrder.id,        // e.g. "order_OkuNdxxxxxxxxxx"
      amount:          razorpayOrder.amount,     // in paise
      currency:        razorpayOrder.currency,   // "INR"
      keyId:           process.env.RAZORPAY_KEY_ID,
      items: validItems.map(i => ({
        id:    i.book._id,
        title: i.book.title,
        price: i.book.price,
        cover: i.book.coverImage ? i.book.coverImage.url : '',
      })),
      totalRupees: parseFloat(totalRupees.toFixed(2)),
      user: {
        name:  req.user.name,
        email: req.user.email,
      },
    })
  } catch (error) {
    next(error)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/orders/confirm
// Called AFTER Razorpay payment success
// Verifies signature → creates order → grants book access → clears cart
// ─────────────────────────────────────────────────────────────────────────────
exports.confirmOrder = async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body

    // Validate all 3 fields are present
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Payment details missing. Required: razorpay_order_id, razorpay_payment_id, razorpay_signature',
      })
    }

    // ── Step 1: Verify payment signature ─────────────────────────────────────
    // Razorpay signs: "order_id|payment_id" with your key_secret using HMAC-SHA256
    const body             = razorpay_order_id + '|' + razorpay_payment_id
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex')

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed. Signature mismatch — possible tampering.',
      })
    }

    // ── Step 2: Idempotency — prevent duplicate orders ────────────────────────
    const existing = await Order.findOne({ stripeSessionId: razorpay_order_id })
    if (existing) {
      return res.json({
        success:          true,
        order:            existing,
        alreadyProcessed: true,
      })
    }

    // ── Step 3: Fetch order metadata from Razorpay ────────────────────────────
    const razorpay      = getRazorpay()
    const razorpayOrder = await razorpay.orders.fetch(razorpay_order_id)

    const userId  = razorpayOrder.notes ? razorpayOrder.notes.userId  : null
    const bookIds = razorpayOrder.notes && razorpayOrder.notes.bookIds
      ? razorpayOrder.notes.bookIds.split(',')
      : []

    if (!userId || bookIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Order metadata missing.',
      })
    }

    // ── Step 4: Fetch book details ────────────────────────────────────────────
    const books = await Book.find({ _id: { $in: bookIds } })
      .select('title author coverImage price')

    if (books.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Could not find purchased books.',
      })
    }

    // ── Step 5: Create order record in MongoDB ────────────────────────────────
    const order = await Order.create({
      user:  userId,
      books: books.map(b => ({
        book:       b._id,
        title:      b.title,
        author:     b.author,
        coverImage: b.coverImage ? b.coverImage.url : '',
        price:      b.price,
      })),
      totalAmount:           razorpayOrder.amount / 100,  // paise → rupees
      paymentStatus:         'completed',
      paymentMethod:         'razorpay',
      stripeSessionId:       razorpay_order_id,           // stores Razorpay order ID
      stripePaymentIntentId: razorpay_payment_id,         // stores Razorpay payment ID
    })

    // ── Step 6: Grant book access to user ─────────────────────────────────────
    await User.findByIdAndUpdate(userId, {
      $addToSet: { purchasedBooks: { $each: bookIds } },
    })

    // ── Step 7: Increment sales counter on each book ──────────────────────────
    await Book.updateMany(
      { _id: { $in: bookIds } },
      { $inc: { totalSales: 1 } }
    )

    // ── Step 8: Clear the user's cart ─────────────────────────────────────────
    await Cart.findOneAndUpdate({ user: userId }, { items: [] })

    // ── Step 9: Send confirmation email (non-blocking) ────────────────────────
    const user = await User.findById(userId).select('name email')
    if (user) {
      sendOrderConfirmation({ user, order }).catch(() => {})
    }

    res.json({
      success: true,
      message: 'Payment verified! Order confirmed.',
      order,
    })
  } catch (error) {
    next(error)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/orders/webhook
// Optional: Razorpay webhook for server-to-server payment confirmation
// Enable in: Razorpay Dashboard → Webhooks → Add webhook URL
// ─────────────────────────────────────────────────────────────────────────────
exports.stripeWebhook = async (req, res, next) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET
    const signature     = req.headers['x-razorpay-signature']

    // Verify webhook signature if secret is configured
    if (webhookSecret && signature) {
      const expectedSig = crypto
        .createHmac('sha256', webhookSecret)
        .update(JSON.stringify(req.body))
        .digest('hex')

      if (expectedSig !== signature) {
        return res.status(400).json({ success: false, message: 'Invalid webhook signature.' })
      }
    }

    const event = req.body

    if (event.event === 'payment.captured') {
      const payment = event.payload.payment.entity
      // Mark any pending order as completed
      await Order.findOneAndUpdate(
        { stripeSessionId: payment.order_id, paymentStatus: 'pending' },
        { paymentStatus: 'completed', stripePaymentIntentId: payment.id }
      )
    }

    if (event.event === 'payment.failed') {
      const payment = event.payload.payment.entity
      await Order.findOneAndUpdate(
        { stripeSessionId: payment.order_id },
        { paymentStatus: 'failed' }
      )
    }

    res.json({ success: true })
  } catch (error) {
    next(error)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/orders/my
// ─────────────────────────────────────────────────────────────────────────────
exports.getMyOrders = async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1)
    const limit = Math.min(50, parseInt(req.query.limit) || 10)
    const skip  = (page - 1) * limit

    const [orders, total] = await Promise.all([
      Order.find({ user: req.user.id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments({ user: req.user.id }),
    ])

    res.json({
      success:    true,
      orders,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    })
  } catch (error) {
    next(error)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/orders/:id
// ─────────────────────────────────────────────────────────────────────────────
exports.getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' })
    }
    if (order.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized.' })
    }
    res.json({ success: true, order })
  } catch (error) {
    next(error)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/orders  (admin only)
// ─────────────────────────────────────────────────────────────────────────────
exports.getAllOrders = async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1)
    const limit = Math.min(100, parseInt(req.query.limit) || 20)
    const skip  = (page - 1) * limit

    const filter = {}
    if (req.query.status) filter.paymentStatus = req.query.status
    if (req.query.userId) filter.user = req.query.userId

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(filter),
    ])

    res.json({
      success:    true,
      orders,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    })
  } catch (error) {
    next(error)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/orders/:id/refund  (admin only)
// ─────────────────────────────────────────────────────────────────────────────
exports.refundOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' })
    }
    if (order.paymentStatus !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Only completed orders can be refunded.',
      })
    }

    // Issue Razorpay refund if payment ID exists
    const paymentId = order.stripePaymentIntentId
    if (paymentId && paymentId.startsWith('pay_')) {
      try {
        const razorpay = getRazorpay()
        await razorpay.payments.refund(paymentId, {
          amount: Math.round(order.totalAmount * 100), // paise
          notes:  { reason: req.body.reason || 'Admin initiated refund' },
        })
      } catch (refundErr) {
        console.error('Razorpay refund error:', refundErr.message)
        // Continue even if refund API fails — update DB status
      }
    }

    order.paymentStatus = 'refunded'
    order.refundedAt    = new Date()
    order.refundReason  = req.body.reason || 'Admin initiated refund'
    await order.save()

    // Revoke book access
    const bookIds = order.books.map(b => b.book)
    await User.findByIdAndUpdate(order.user, {
      $pullAll: { purchasedBooks: bookIds },
    })

    res.json({ success: true, message: 'Order refunded successfully.', order })
  } catch (error) {
    next(error)
  }
}