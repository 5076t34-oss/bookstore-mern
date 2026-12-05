// Shows the cover image, or a generated coloured placeholder when there is none.
const COLORS = ['#7c3aed', '#2563eb', '#0d9488', '#ea580c', '#db2777', '#4f46e5', '#65a30d', '#b45309'];

function colorFor(text) {
  let hash = 0;
  for (const ch of text) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[hash % COLORS.length];
}

export default function BookCover({ book, large = false }) {
  const cls = `cover ${large ? 'cover-lg' : ''}`;
  if (book.coverImage) {
    return <img className={cls} src={book.coverImage} alt={`Cover of ${book.title}`} />;
  }
  return (
    <div className={cls} style={{ background: colorFor(book.title) }} aria-hidden="true">
      <span className="cover-title">{book.title}</span>
      <span className="cover-author">{book.author}</span>
    </div>
  );
}
