const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema(
  {
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Virtual: item count ──────────────────────────────────────────────────────
cartSchema.virtual('itemCount').get(function () {
  return this.items.length;
});

// ─── Method: check if book is already in cart ──────────────────────────────────
cartSchema.methods.hasBook = function (bookId) {
  return this.items.some((item) => item.book.toString() === bookId.toString());
};

// ─── Method: remove a book from cart ──────────────────────────────────────────
cartSchema.methods.removeBook = function (bookId) {
  this.items = this.items.filter((item) => item.book.toString() !== bookId.toString());
};

module.exports = mongoose.model('Cart', cartSchema);
