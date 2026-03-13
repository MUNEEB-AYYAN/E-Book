const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
    },
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: [true, 'Book is required'],
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5'],
    },
    comment: {
      type: String,
      required: [true, 'Review comment is required'],
      trim: true,
      minlength: [10, 'Comment must be at least 10 characters'],
      maxlength: [1000, 'Comment cannot exceed 1000 characters'],
    },
    isVerifiedPurchase: {
      type: Boolean,
      default: false,
    },
    helpfulVotes: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// ─── Compound unique index: one review per user per book ──────────────────────
reviewSchema.index({ user: 1, book: 1 }, { unique: true });
reviewSchema.index({ book: 1, createdAt: -1 });

// ─── Static: recalculate and persist book rating ──────────────────────────────
reviewSchema.statics.recalculateBookRating = async function (bookId) {
  const Book = mongoose.model('Book');

  const agg = await this.aggregate([
    { $match: { book: new mongoose.Types.ObjectId(bookId) } },
    {
      $group: {
        _id: '$book',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (agg.length > 0) {
    await Book.findByIdAndUpdate(bookId, {
      'rating.average': Math.round(agg[0].avgRating * 10) / 10,
      'rating.count': agg[0].count,
    });
  } else {
    await Book.findByIdAndUpdate(bookId, {
      'rating.average': 0,
      'rating.count': 0,
    });
  }
};

// ─── Hooks: keep book rating in sync ─────────────────────────────────────────
reviewSchema.post('save', async function () {
  await this.constructor.recalculateBookRating(this.book);
});

reviewSchema.post('findOneAndDelete', async function (doc) {
  if (doc) await doc.constructor.recalculateBookRating(doc.book);
});

reviewSchema.post('deleteMany', async function () {
  // Bulk delete - caller should recalculate if needed
});

module.exports = mongoose.model('Review', reviewSchema);
