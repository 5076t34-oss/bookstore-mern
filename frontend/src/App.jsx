import { Routes, Route, Link, NavLink } from 'react-router-dom';
import BookList from './pages/BookList.jsx';
import BookDetails from './pages/BookDetails.jsx';
import CartPage from './pages/CartPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import AdminBooks from './pages/admin/AdminBooks.jsx';
import BookForm from './pages/admin/BookForm.jsx';
import AdminOrders from './pages/admin/AdminOrders.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import MyOrdersPage from './pages/MyOrdersPage.jsx';
import OrderDetailsPage from './pages/OrderDetailsPage.jsx';
import NotFound from './pages/NotFound.jsx';
import RequireAuth from './auth/RequireAuth.jsx';
import { useCart } from './cart/CartContext.jsx';
import { useAuth } from './auth/AuthContext.jsx';

export default function App() {
  const { count } = useCart();
  const { user, isAdmin, logout } = useAuth();

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="logo">📚 Bookstore</Link>
          <nav>
            <NavLink to="/" end>Browse</NavLink>
            {isAdmin && <NavLink to="/admin/books">Books admin</NavLink>}
            {isAdmin && <NavLink to="/admin/orders">Orders admin</NavLink>}
            {user && <NavLink to="/orders">My orders</NavLink>}
            <NavLink to="/cart" className="cart-link" aria-label={`Cart, ${count} items`}>
              🛒 Cart
              {count > 0 && <span className="cart-count">{count}</span>}
            </NavLink>
            {user ? (
              <span className="user-menu">
                <span className="muted">Hi, {user.name.split(' ')[0]}</span>
                <button className="link-btn" onClick={logout}>Log out</button>
              </span>
            ) : (
              <NavLink to="/login">Log in</NavLink>
            )}
          </nav>
        </div>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<BookList />} />
          <Route path="/books/:id" element={<BookDetails />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/admin/books" element={<RequireAuth admin><AdminBooks /></RequireAuth>} />
          <Route path="/admin/books/new" element={<RequireAuth admin><BookForm /></RequireAuth>} />
          <Route path="/admin/books/:id/edit" element={<RequireAuth admin><BookForm /></RequireAuth>} />
          <Route path="/checkout" element={<RequireAuth><CheckoutPage /></RequireAuth>} />
          <Route path="/orders" element={<RequireAuth><MyOrdersPage /></RequireAuth>} />
          <Route path="/orders/:id" element={<RequireAuth><OrderDetailsPage /></RequireAuth>} />
          <Route path="/admin/orders" element={<RequireAuth admin><AdminOrders /></RequireAuth>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="site-footer container">MERN Online Bookstore · portfolio project</footer>
    </>
  );
}
