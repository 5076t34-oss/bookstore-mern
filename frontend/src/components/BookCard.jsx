import { Link } from 'react-router-dom';
import BookCover from './BookCover.jsx';
import { formatPrice } from '../utils/format.js';

export default function BookCard({ book }) {
  return (
    <Link to={`/books/${book._id}`} className="book-card">
      <BookCover book={book} />
      <div className="book-card-body">
        <h3>{book.title}</h3>
        <p className="muted">{book.author}</p>
        <div className="book-card-footer">
          <span className="price">{formatPrice(book.price)}</span>
          {book.stock === 0 && <span className="badge badge-out">Out of stock</span>}
        </div>
      </div>
    </Link>
  );
}
