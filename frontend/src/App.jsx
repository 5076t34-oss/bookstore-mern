import { Routes, Route, Link, NavLink } from 'react-router-dom';
import BookList from './pages/BookList.jsx';
import BookDetails from './pages/BookDetails.jsx';
import CartPage from './pages/CartPage.jsx';
import NotFound from './pages/NotFound.jsx';
import { useCart } from './cart/CartContext.jsx';

export default function App() {
  const { count } = useCart();

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="logo">📚 Bookstore</Link>
          <nav>
            <NavLink to="/" end>Browse</NavLink>
            <NavLink to="/cart" className="cart-link" aria-label={`Cart, ${count} items`}>
              🛒 Cart
              {count > 0 && <span className="cart-count">{count}</span>}
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<BookList />} />
          <Route path="/books/:id" element={<BookDetails />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="site-footer container">MERN Online Bookstore · portfolio project</footer>
    </>
  );
}
