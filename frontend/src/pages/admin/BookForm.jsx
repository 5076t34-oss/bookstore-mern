import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';

const EMPTY = { title: '', author: '', genre: 'Fiction', price: '', stock: '0', publishedYear: '', coverImage: '', description: '' };

/** Create (/admin/books/new) or edit (/admin/books/:id/edit) a book. */
export default function BookForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    api.getGenres().then(setGenres).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    api
      .getBook(id)
      .then((b) => {
        // Inputs work with strings, so convert numbers (and missing values) for the form
        setForm(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, b[k] == null ? '' : String(b[k])])));
        setLoading(false);
      })
      .catch((err) => { setError(err.message); setLoading(false); });
  }, [id, isEdit]);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setFieldErrors({});

    // Convert form strings back to the types the API expects; empty optional fields are left out
    const payload = {
      ...form,
      price: form.price === '' ? undefined : Number(form.price),
      stock: form.stock === '' ? 0 : Number(form.stock),
      publishedYear: form.publishedYear === '' ? undefined : Number(form.publishedYear),
    };

    try {
      const saved = isEdit ? await api.updateBook(id, payload) : await api.createBook(payload);
      navigate(`/books/${saved._id}`);
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fields ?? {});
      setSaving(false);
    }
  }

  if (loading) return <p className="muted">Loading…</p>;

  const field = (name, label, props = {}) => (
    <label>
      {label}
      <input name={name} value={form[name]} onChange={update} {...props} />
      {fieldErrors[name] && <span className="field-error">{fieldErrors[name]}</span>}
    </label>
  );

  return (
    <section className="form-page">
      <Link to="/admin/books" className="back-link">← All books</Link>
      <h1>{isEdit ? 'Edit book' : 'Add a book'}</h1>

      <form onSubmit={handleSubmit} className="book-form" noValidate>
        {field('title', 'Title *', { required: true })}
        {field('author', 'Author *', { required: true })}
        <div className="form-row">
          <label>
            Genre
            <select name="genre" value={form.genre} onChange={update}>
              {genres.map((g) => <option key={g}>{g}</option>)}
            </select>
          </label>
          {field('publishedYear', 'Year published', { type: 'number', min: 0 })}
        </div>
        <div className="form-row">
          {field('price', 'Price (USD) *', { type: 'number', min: 0, step: '0.01', required: true })}
          {field('stock', 'Copies in stock', { type: 'number', min: 0, step: 1 })}
        </div>
        {field('coverImage', 'Cover image URL', { type: 'url', placeholder: 'https://…' })}
        <label>
          Description
          <textarea name="description" rows={5} value={form.description} onChange={update} />
          {fieldErrors.description && <span className="field-error">{fieldErrors.description}</span>}
        </label>

        {error && <p className="alert" role="alert">{error}</p>}

        <div className="form-actions">
          <button className="btn-primary" disabled={saving}>{saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add book'}</button>
          <Link to="/admin/books">Cancel</Link>
        </div>
      </form>
    </section>
  );
}
