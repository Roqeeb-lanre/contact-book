import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="empty">
      <h2>This page doesn't exist</h2>
      <p>The link may be wrong, or the page was moved.</p>
      <Link to="/" className="btn btn-primary">Go to contacts</Link>
    </div>
  );
}
