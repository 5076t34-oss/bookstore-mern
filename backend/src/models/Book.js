import mongoose from 'mongoose';

export const GENRES = [
  'Fiction', 'Non-Fiction', 'Science', 'Technology', 'History',
  'Biography', 'Fantasy', 'Mystery', 'Romance', 'Self-Help', 'Children',
];

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 200 },
    author: { type: String, required: [true, 'Author is required'], trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    genre: { type: String, enum: { values: GENRES, message: '{VALUE} is not a valid genre' }, default: 'Fiction' },
    price: { type: Number, required: [true, 'Price is required'], min: [0, 'Price cannot be negative'] },
    stock: { type: Number, default: 0, min: [0, 'Stock cannot be negative'] },
    publishedYear: { type: Number, min: 0, max: new Date().getFullYear() + 1 },
    coverImage: { type: String, trim: true, default: '' },
  },
  { timestamps: true }, // adds createdAt / updatedAt automatically
);

// Speeds up the common "filter by genre, sort by price" query
bookSchema.index({ genre: 1, price: 1 });

export default mongoose.model('Book', bookSchema);
