const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Book title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    author: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
      maxlength: [100, 'Author name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
      set: (v) => parseFloat(parseFloat(v || 0).toFixed(2)),
    },
    originalPrice: {
      type: Number,
      min: [0, 'Original price cannot be negative'],
      set: (v) => (v !== undefined && v !== '' && v !== null ? parseFloat(parseFloat(v).toFixed(2)) : undefined),
    },
    coverImage: {
      url: { type: String, required: [true, 'Cover image URL is required'] },
      publicId: { type: String, default: '' },
    },
    pdfFile: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      pages: { type: Number, default: 0, min: 0 },
      sizeBytes: { type: Number, default: 0 },
    },
    isbn: {
      type: String,
      trim: true,
      default: '',
    },
    language: {
      type: String,
      default: 'English',
      trim: true,
    },
    publisher: {
      type: String,
      trim: true,
      default: '',
    },
    publishedDate: {
      type: Date,
    },
    tags: {
      type: [String],
      default: [],
    },
    rating: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0, min: 0 },
    },
    totalSales: {
      type: Number,
      default: 0,
      min: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isFree: {
      type: Boolean,
      default: false,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    previewPages: {
      type: Number,
      default: 10,
      min: 0,
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────
bookSchema.index({ title: 'text', author: 'text', description: 'text', tags: 'text' });
bookSchema.index({ category: 1 });
bookSchema.index({ price: 1 });
bookSchema.index({ 'rating.average': -1 });
bookSchema.index({ totalSales: -1 });
bookSchema.index({ isFeatured: 1 });
bookSchema.index({ isPublished: 1 });
bookSchema.index({ createdAt: -1 });

// ─── Virtual: reviews ─────────────────────────────────────────────────────────
bookSchema.virtual('reviews', {
  ref: 'Review',
  localField: '_id',
  foreignField: 'book',
  options: { sort: { createdAt: -1 } },
});

// ─── Virtual: discount percentage ────────────────────────────────────────────
bookSchema.virtual('discountPercentage').get(function () {
  if (!this.originalPrice || this.originalPrice <= this.price) return 0;
  return Math.round((1 - this.price / this.originalPrice) * 100);
});

// ─── Pre-save: sync isFree with price ────────────────────────────────────────
bookSchema.pre('save', function (next) {
  if (this.price === 0) this.isFree = true;
  next();
});

module.exports = mongoose.model('Book', bookSchema);