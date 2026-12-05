import { Routes, Route, Link } from 'react-router-dom';
import BookList from './pages/BookList.jsx';
import BookDetails from './pages/BookDetails.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="logo">📚 Bookstore</Link>
          <nav>
            <Link to="/">Browse</Link>
          </nav>
        </div>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<BookList />} />
          <Route path="/books/:id" element={<BookDetails />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="site-footer container">MERN Online Bookstore · portfolio project</footer>
    </>
  );
}
