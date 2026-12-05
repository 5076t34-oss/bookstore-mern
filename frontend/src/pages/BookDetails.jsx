import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import BookCover from '../components/BookCover.jsx';
import QuantityInput from '../components/QuantityInput.jsx';
import { useCart } from '../cart/CartContext.jsx';
import { formatPrice } from '../utils/format.js';

export default function BookDetails() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [error, setError] = useState(null);
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const cart = useCart();

  useEffect(() => {
    const controller = new AbortController();
    setBook(null);
    setError(null);
    setQty(1);
    setJustAdded(false);
    api
      .getBook(id, controller.signal)
      .then(setBook)
      .catch((err) => { if (err.name !== 'AbortError') setError(err); });
    return () => controller.abort();
  }, [id]);

  if (error) {
    const notFound = error.status === 404 || error.status === 400;
    return (
      <section>
        <p className="alert">{notFound ? 'This book does not exist.' : `Couldn't load book: ${error.message}`}</p>
        <Link to="/">← Back to all books</Link>
      </section>
    );
  }
  if (!book) return <p className="muted">Loading…</p>;

  const inStock = book.stock > 0;
  const inCart = cart.qtyOf(book._id);
  const remaining = book.stock - inCart; // copies you can still add
  const canAddMore = remaining > 0;

  function handleAdd() {
    cart.add(book, Math.min(qty, remaining));
    setQty(1);
    setJustAdded(true);
  }

  return (
    <article className="details">
      <Link to="/" className="back-link">← All books</Link>
      <div className="details-grid">
        <BookCover book={book} large />
        <div>
          <span className="badge">{book.genre}</span>
          <h1>{book.title}</h1>
          <p className="muted details-author">by {book.author}{book.publishedYear ? ` · ${book.publishedYear}` : ''}</p>
          <p className="details-price">{formatPrice(book.price)}</p>
          <p className={inStock ? 'stock-in' : 'stock-out'}>
            {inStock ? `In stock (${book.stock} available)` : 'Out of stock'}
          </p>
          {inStock && (
            <div className="add-to-cart">
              {canAddMore ? (
                <>
                  <QuantityInput value={qty} max={remaining} onChange={setQty} />
                  <button className="btn-primary" onClick={handleAdd}>Add to cart</button>
                </>
              ) : (
                <p className="muted">You have all available copies in your cart.</p>
              )}
            </div>
          )}
          {inCart > 0 && (
            <p className="cart-note" role="status">
              {justAdded ? '✓ Added. ' : ''}{inCart} in your cart · <Link to="/cart">View cart →</Link>
            </p>
          )}
          {book.description && <p className="details-desc">{book.description}</p>}
        </div>
      </div>
    </article>
  );
}
