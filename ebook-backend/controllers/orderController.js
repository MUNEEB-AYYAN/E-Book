const Order = require('../models/Order');
const Book = require('../models/Book');
const Cart = require('../models/Cart');
const User = require('../models/User');
const { sendOrderConfirmation } = require('../services/emailService');

const getStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error('STRIPE_SECRET_KEY is not configured.');
  }
  return require('stripe')(process.env.STRIPE_SECRET_KEY);
};

// ─── POST /api/orders/checkout (create Stripe session) ───────────────────────
exports.createCheckoutSession = async (req, res, next) => {
  try {
    const stripe = getStripe();

    const cart = await Cart.findOne({ user: req.user.id }).populate({
      path: 'items.book',
      select: 'title author coverImage price isFree isPublished',
    });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: 'Your cart is empty.' });
    }

    // Validate all books are still available
    const validItems = cart.items.filter((item) => item.book && item.book.isPublished);
    if (validItems.length === 0) {
      return res.status(400).json({ success: false, message: 'No valid books in cart.' });
    }

    // Build line items for Stripe
    const lineItems = validItems.map((item) => ({
      price_data: {
        currency: 'usd',
        product_data: {
          name: item.book.title,
          description: `by ${item.book.author}`,
          images: item.book.coverImage?.url ? [item.book.coverImage.url] : [],
        },
        unit_amount: Math.round(item.book.price * 100), // cents
      },
      quantity: 1,
    }));

    const bookIds = validItems.map((item) => item.book._id.toString()).join(',');

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      success_url: `${process.env.CLIENT_URL}/orders/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.CLIENT_URL}/cart?cancelled=true`,
      customer_email: req.user.email,
      metadata: {
        userId: req.user.id,
        bookIds,
      },
      payment_intent_data: {
        metadata: { userId: req.user.id },
      },
    });

    res.json({ success: true, sessionId: session.id, url: session.url });
  } catch (error) {
    next(error);
  }
};

// ─── POST /api/orders/confirm (after redirect back from Stripe) ────────────────
exports.confirmOrder = async (req, res, next) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) {
      return res.status(400).json({ success: false, message: 'Session ID is required.' });
    }

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== 'paid') {
      return res.status(400).json({ success: false, message: 'Payment has not been completed.' });
    }

    // Idempotency check — don't create duplicate orders
    const existingOrder = await Order.findOne({ stripeSessionId: sessionId });
    if (existingOrder) {
      return res.json({ success: true, order: existingOrder, alreadyProcessed: true });
    }

    // Fetch the books
    const bookIds = session.metadata.bookIds.split(',');
    const books = await Book.find({ _id: { $in: bookIds } }).select('title author coverImage price');

    if (books.length === 0) {
      return res.status(400).json({ success: false, message: 'Could not find purchased books.' });
    }

    // Create the order record
    const order = await Order.create({
      user: session.metadata.userId,
      books: books.map((b) => ({
        book: b._id,
        title: b.title,
        author: b.author,
        coverImage: b.coverImage?.url || '',
        price: b.price,
      })),
      totalAmount: session.amount_total / 100,
      paymentStatus: 'completed',
      paymentMethod: 'stripe',
      stripeSessionId: sessionId,
      stripePaymentIntentId: session.payment_intent || '',
      receiptUrl: session.invoice || '',
    });

    // Grant book access to user (atomic, no duplicates)
    await User.findByIdAndUpdate(session.metadata.userId, {
      $addToSet: { purchasedBooks: { $each: bookIds } },
    });

    // Increment sales counter on each book
    await Book.updateMany({ _id: { $in: bookIds } }, { $inc: { totalSales: 1 } });

    // Clear the user's cart
    await Cart.findOneAndUpdate({ user: session.metadata.userId }, { items: [] });

    // Send confirmation email (non-blocking)
    const user = await User.findById(session.metadata.userId).select('name email');
    if (user) {
      sendOrderConfirmation({ user, order }).catch(() => {});
    }

    res.json({ success: true, message: 'Order confirmed!', order });
  } catch (error) {
    next(error);
  }
};

// ─── POST /api/orders/webhook (Stripe webhook — raw body required) ─────────────
exports.stripeWebhook = async (req, res, next) => {
  try {
    const stripe = getStripe();
    const sig = req.headers['stripe-signature'];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
      return res.status(400).json({ success: false, message: 'Webhook secret not configured.' });
    }

    let event;
    try {
      event = stripe.webhooks.constructEvent(req.rawBody || req.body, sig, webhookSecret);
    } catch (err) {
      return res.status(400).json({ success: false, message: `Webhook signature verification failed: ${err.message}` });
    }

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        // Idempotent — same logic as confirmOrder but triggered by webhook
        const exists = await Order.findOne({ stripeSessionId: session.id });
        if (!exists && session.payment_status === 'paid') {
          const bookIds = session.metadata?.bookIds?.split(',') || [];
          const books = await Book.find({ _id: { $in: bookIds } }).select('title author coverImage price');
          await Order.create({
            user: session.metadata.userId,
            books: books.map((b) => ({ book: b._id, title: b.title, author: b.author, coverImage: b.coverImage?.url || '', price: b.price })),
            totalAmount: session.amount_total / 100,
            paymentStatus: 'completed',
            paymentMethod: 'stripe',
            stripeSessionId: session.id,
            stripePaymentIntentId: session.payment_intent || '',
          });
          await User.findByIdAndUpdate(session.metadata.userId, {
            $addToSet: { purchasedBooks: { $each: bookIds } },
          });
          await Book.updateMany({ _id: { $in: bookIds } }, { $inc: { totalSales: 1 } });
          await Cart.findOneAndUpdate({ user: session.metadata.userId }, { items: [] });
        }
        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object;
        await Order.findOneAndUpdate(
          { stripePaymentIntentId: paymentIntent.id },
          { paymentStatus: 'failed' }
        );
        break;
      }

      default:
        console.log(`Unhandled Stripe event: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/orders/my ───────────────────────────────────────────────────────
exports.getMyOrders = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 10);
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      Order.find({ user: req.user.id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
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

    // Users can only see their own orders; admins can see all
    if (order.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// ─── GET /api/orders (admin) ──────────────────────────────────────────────────
exports.getAllOrders = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 20);
    const skip = (page - 1) * limit;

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

// ─── PUT /api/orders/:id/refund (admin) ───────────────────────────────────────
exports.refundOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (order.paymentStatus !== 'completed') {
      return res.status(400).json({ success: false, message: 'Only completed orders can be refunded.' });
    }

    const stripe = getStripe();

    // Issue Stripe refund
    if (order.stripePaymentIntentId) {
      await stripe.refunds.create({ payment_intent: order.stripePaymentIntentId });
    }

    // Update order status
    order.paymentStatus = 'refunded';
    order.refundedAt = new Date();
    order.refundReason = req.body.reason || 'Admin initiated refund';
    await order.save();

    // Revoke access to books
    const bookIds = order.books.map((b) => b.book);
    await User.findByIdAndUpdate(order.user, {
      $pullAll: { purchasedBooks: bookIds },
    });

    res.json({ success: true, message: 'Order refunded successfully.', order });
  } catch (error) {
    next(error);
  }
};
