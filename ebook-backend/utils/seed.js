require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/database');
const User = require('../models/User');
const Book = require('../models/Book');
const Category = require('../models/Category');
const Order = require('../models/Order');
const Review = require('../models/Review');
const Cart = require('../models/Cart');
const Bookmark = require('../models/Bookmark');

const CATEGORIES = [
  { name: 'Fiction', description: 'Novels, short stories, and imaginative tales', icon: '📖', color: '#6366f1', sortOrder: 1 },
  { name: 'Non-Fiction', description: 'Real-world topics, true stories, and factual writing', icon: '📰', color: '#f59e0b', sortOrder: 2 },
  { name: 'Science', description: 'Scientific discoveries, research, and exploration', icon: '🔬', color: '#10b981', sortOrder: 3 },
  { name: 'Technology', description: 'Programming, AI, software engineering, and digital world', icon: '💻', color: '#3b82f6', sortOrder: 4 },
  { name: 'History', description: 'Historical events, civilizations, and biographies', icon: '🏛️', color: '#ef4444', sortOrder: 5 },
  { name: 'Business', description: 'Entrepreneurship, marketing, strategy, and economics', icon: '💼', color: '#8b5cf6', sortOrder: 6 },
  { name: 'Self-Help', description: 'Personal development, mindfulness, and productivity', icon: '✨', color: '#ec4899', sortOrder: 7 },
  { name: 'Romance', description: 'Love stories, relationships, and emotional journeys', icon: '❤️', color: '#f97316', sortOrder: 8 },
  { name: 'Mystery', description: 'Thrillers, detective stories, and suspense', icon: '🔍', color: '#64748b', sortOrder: 9 },
  { name: 'Science Fiction', description: 'Futuristic worlds, space exploration, and speculative fiction', icon: '🚀', color: '#06b6d4', sortOrder: 10 },
];

const SAMPLE_COVER = 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=550&fit=crop';
const COVERS = [
  'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=550&fit=crop',
  'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&h=550&fit=crop',
  'https://images.unsplash.com/photo-1524578271613-d550eacf6090?w=400&h=550&fit=crop',
  'https://images.unsplash.com/photo-1495640388908-05fa85288e61?w=400&h=550&fit=crop',
  'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=400&h=550&fit=crop',
  'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=550&fit=crop',
  'https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=400&h=550&fit=crop',
  'https://images.unsplash.com/photo-1519682577862-22b62b24e493?w=400&h=550&fit=crop',
];

const seed = async () => {
  await connectDB();
  console.log('\n🌱  Starting database seed...\n');

  // ── Clear all collections ──────────────────────────────────────────────────
  await Promise.all([
    User.deleteMany({}),
    Book.deleteMany({}),
    Category.deleteMany({}),
    Order.deleteMany({}),
    Review.deleteMany({}),
    Cart.deleteMany({}),
    Bookmark.deleteMany({}),
  ]);
  console.log('🗑️   Cleared existing data.');

  // ── Create categories ──────────────────────────────────────────────────────
  const categories = await Promise.all(CATEGORIES.map(c => Category.create(c)));
  console.log(`📁  Created ${categories.length} categories.`);

  const catMap = {};
  categories.forEach((c) => { catMap[c.name] = c._id; });

  // ── Create users ───────────────────────────────────────────────────────────
  const adminUser = await User.create({
    name: 'Admin User',
    email: 'admin@ebook.com',
    password: 'Admin123!',
    role: 'admin',
    isActive: true,
  });

  const testUser = await User.create({
    name: 'Jane Reader',
    email: 'user@ebook.com',
    password: 'User123!',
    role: 'user',
    isActive: true,
  });

  const testUser2 = await User.create({
    name: 'Bob Bookworm',
    email: 'bob@ebook.com',
    password: 'User123!',
    role: 'user',
    isActive: true,
  });

  console.log(`👥  Created 3 users.`);

  // ── Create books ───────────────────────────────────────────────────────────
  const BOOKS = [
    { title: 'The Midnight Library', author: 'Matt Haig', description: 'Between life and death there is a library, and within that library, the shelves go on forever. Every book provides a chance to try another life you could have lived. A dazzling novel about all the choices that go into a life well lived.', category: catMap['Fiction'], price: 12.99, originalPrice: 18.99, isFeatured: true, tags: ['bestseller', 'fantasy', 'life'] },
    { title: 'Clean Code', author: 'Robert C. Martin', description: 'A Handbook of Agile Software Craftsmanship. Even bad code can function. But if code is not clean, it can bring a development organization to its knees. Every year, countless hours and significant resources are lost because of poorly written code.', category: catMap['Technology'], price: 34.99, isFeatured: true, tags: ['programming', 'software', 'craftsmanship'] },
    { title: 'Sapiens', author: 'Yuval Noah Harari', description: 'A Brief History of Humankind. From a renowned historian comes a groundbreaking narrative of humanity\'s creation and evolution—a #1 international bestseller—that explores the ways in which biology and history have defined us.', category: catMap['History'], price: 15.99, originalPrice: 22.99, isFeatured: true, tags: ['history', 'evolution', 'society'] },
    { title: 'Atomic Habits', author: 'James Clear', description: 'An Easy & Proven Way to Build Good Habits & Break Bad Ones. No matter your goals, Atomic Habits offers a proven framework for improving every day. James Clear reveals practical strategies that will teach you exactly how to form good habits, break bad ones.', category: catMap['Self-Help'], price: 14.99, isFeatured: true, tags: ['habits', 'productivity', 'self-improvement'] },
    { title: 'Dune', author: 'Frank Herbert', description: 'Set on the desert planet Arrakis, Dune is the story of the boy Paul Atreides, who would become the mysterious man known as Muad\'Dib. He would avenge the traitorous plot against his noble family—and bring to fruition humankind\'s most ancient and unattainable dream.', category: catMap['Science Fiction'], price: 11.99, originalPrice: 16.99, tags: ['space', 'epic', 'adventure'] },
    { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', description: 'The story of the fabulously wealthy Jay Gatsby and his love for the beautiful Daisy Buchanan, of lavish parties on Long Island at a time when The New York Times championed Prohibition, corruption, and organized crime.', category: catMap['Fiction'], price: 0, isFree: true, tags: ['classic', 'american', 'tragedy'] },
    { title: 'Introduction to Machine Learning', author: 'Ethem Alpaydin', description: 'The goal of machine learning is to program computers to use example data or past experience to solve a given problem. Many successful applications of machine learning exist already, including systems that analyze past sales data to predict customer behavior.', category: catMap['Technology'], price: 42.99, tags: ['AI', 'machine learning', 'data science'] },
    { title: 'The Psychology of Money', author: 'Morgan Housel', description: 'Timeless lessons on wealth, greed, and happiness. Doing well with money is not necessarily about what you know. It is about how you behave. And behavior is hard to teach, even to really smart people.', category: catMap['Business'], price: 13.99, isFeatured: true, tags: ['finance', 'investing', 'wealth'] },
    { title: 'Project Hail Mary', author: 'Andy Weir', description: 'A lone astronaut must save the earth from disaster. A lone astronaut. An impossible mission. An ally he never imagined. Ryland Grace is the sole survivor on a desperate, last-chance mission—and if he fails, humanity and the earth itself will perish.', category: catMap['Science Fiction'], price: 16.99, originalPrice: 24.99, tags: ['space', 'survival', 'thriller'] },
    { title: 'Educated', author: 'Tara Westover', description: 'A memoir about a young girl who, kept out of school, leaves her survivalist family and goes on to earn a PhD from Cambridge University. An account of the struggle for self-invention.', category: catMap['Non-Fiction'], price: 13.99, tags: ['memoir', 'education', 'family'] },
    { title: 'The 7 Habits of Highly Effective People', author: 'Stephen R. Covey', description: 'Powerful Lessons in Personal Change. A revolutionary roadmap for living with fairness, integrity, honesty, and human dignity—principles that give us the security to adapt to change and the wisdom and power to take advantage of the opportunities that change creates.', category: catMap['Self-Help'], price: 14.99, originalPrice: 19.99, tags: ['leadership', 'habits', 'success'] },
    { title: 'The Name of the Wind', author: 'Patrick Rothfuss', description: 'This is the riveting first-person narrative of Kvothe, a legendary figure feared by some, revered by others, now living in anonymity. From his childhood in a troupe of traveling players to years spent as a near-feral orphan in a crime-ridden city.', category: catMap['Fiction'], price: 12.99, tags: ['fantasy', 'magic', 'adventure'] },
  ];

  const books = await Promise.all(
    BOOKS.map((b, i) =>
      Book.create({
        ...b,
        coverImage: { url: COVERS[i % COVERS.length], publicId: '' },
        pdfFile: { url: '', publicId: '', pages: Math.floor(Math.random() * 400) + 100 },
        totalSales: Math.floor(Math.random() * 500),
        addedBy: adminUser._id,
      })
    )
  );
  console.log(`📚  Created ${books.length} books.`);

  // ── Assign purchases to test users ────────────────────────────────────────
  const purchasedBooks1 = [books[0]._id, books[1]._id, books[3]._id, books[7]._id];
  const purchasedBooks2 = [books[2]._id, books[4]._id, books[8]._id];

  testUser.purchasedBooks = purchasedBooks1;
  testUser.wishlist = [books[5]._id, books[6]._id];
  testUser.readingProgress = [
    { book: books[0]._id, currentPage: 45, percentage: 28, lastRead: new Date() },
    { book: books[1]._id, currentPage: 120, percentage: 65, lastRead: new Date(Date.now() - 2 * 24 * 3600000) },
  ];
  await testUser.save({ validateBeforeSave: false });

  testUser2.purchasedBooks = purchasedBooks2;
  await testUser2.save({ validateBeforeSave: false });

  // ── Create orders ─────────────────────────────────────────────────────────
  const order1 = await Order.create({
    user: testUser._id,
    books: purchasedBooks1.slice(0, 2).map((id) => {
      const b = books.find((bk) => bk._id.equals(id));
      return { book: b._id, title: b.title, author: b.author, coverImage: b.coverImage.url, price: b.price };
    }),
    totalAmount: books[0].price + books[1].price,
    paymentStatus: 'completed',
    stripeSessionId: 'cs_test_seed_001',
  });

  const order2 = await Order.create({
    user: testUser._id,
    books: purchasedBooks1.slice(2).map((id) => {
      const b = books.find((bk) => bk._id.equals(id));
      return { book: b._id, title: b.title, author: b.author, coverImage: b.coverImage.url, price: b.price };
    }),
    totalAmount: books[3].price + books[7].price,
    paymentStatus: 'completed',
    stripeSessionId: 'cs_test_seed_002',
  });

  const order3 = await Order.create({
    user: testUser2._id,
    books: purchasedBooks2.map((id) => {
      const b = books.find((bk) => bk._id.equals(id));
      return { book: b._id, title: b.title, author: b.author, coverImage: b.coverImage.url, price: b.price };
    }),
    totalAmount: books[2].price + books[4].price + books[8].price,
    paymentStatus: 'completed',
    stripeSessionId: 'cs_test_seed_003',
  });

  console.log(`🛒  Created 3 orders.`);

  // ── Create reviews ─────────────────────────────────────────────────────────
  await Review.create([
    { user: testUser._id, book: books[0]._id, rating: 5, comment: 'Absolutely beautiful and thought-provoking. One of the best books I have ever read. The concept is brilliant and execution is flawless.', isVerifiedPurchase: true },
    { user: testUser._id, book: books[1]._id, rating: 5, comment: 'This book changed how I write code. Essential reading for any software developer serious about their craft. Highly recommended to everyone.', isVerifiedPurchase: true },
    { user: testUser2._id, book: books[2]._id, rating: 5, comment: 'A sweeping overview of human history that is both informative and entertaining. Harari writes with clarity and wit. A must-read for everyone curious about our origins.', isVerifiedPurchase: true },
    { user: testUser._id, book: books[3]._id, rating: 4, comment: 'Practical, clear, and immediately actionable. The concept of habit stacking alone is worth the price. Some ideas felt repetitive but overall excellent content.', isVerifiedPurchase: true },
  ]);

  console.log(`⭐  Created 4 reviews.`);

  // ── Create bookmarks ───────────────────────────────────────────────────────
  await Bookmark.create([
    { user: testUser._id, book: books[0]._id, pageNumber: 45, label: 'Interesting passage', note: 'Remember this quote about infinite possibilities', color: 'yellow' },
    { user: testUser._id, book: books[1]._id, pageNumber: 89, label: 'Code example', note: 'SOLID principles example to revisit', color: 'blue' },
  ]);

  console.log(`🔖  Created 2 bookmarks.`);

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log('\n✅  Seed completed successfully!\n');
  console.log('═══════════════════════════════════════════');
  console.log('  DEMO CREDENTIALS');
  console.log('═══════════════════════════════════════════');
  console.log('  Admin:   admin@ebook.com  /  Admin123!');
  console.log('  User:    user@ebook.com   /  User123!');
  console.log('  User 2:  bob@ebook.com    /  User123!');
  console.log('═══════════════════════════════════════════\n');

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  console.error('❌  Seed failed:', err.message);
  process.exit(1);
});