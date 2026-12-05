import mongoose from 'mongoose';

export const ORDER_STATUSES = ['processing', 'shipped', 'delivered', 'cancelled'];

// Which status changes are allowed (e.g. a delivered order can't go back to processing)
export const STATUS_TRANSITIONS = {
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

// Each line stores a copy of the title and price at the time of purchase,
// so later edits to the book don't change past orders.
const orderItemSchema = new mongoose.Schema(
  {
    book: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
    title: { type: String, required: true },
    author: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const req = (label) => ({ type: String, required: [true, `${label} is required`], trim: true, maxlength: 120 });

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: {
      type: [orderItemSchema],
      validate: { validator: (v) => v.length > 0, message: 'Order must contain at least one book' },
    },
    total: { type: Number, required: true, min: 0 },
    shippingAddress: {
      fullName: req('Full name'),
      address: req('Address'),
      city: req('City'),
      postalCode: { ...req('Postal code'), maxlength: 20 },
      country: req('Country'),
    },
    status: { type: String, enum: ORDER_STATUSES, default: 'processing', index: true },
  },
  { timestamps: true },
);

export default mongoose.model('Order', orderSchema);
