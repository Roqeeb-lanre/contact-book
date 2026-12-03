import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="notfound">
      <p className="notfound-code">404</p>
      <h1>This page doesn't exist</h1>
      <p className="page-sub">The link may be wrong, or the page was moved.</p>
      <Link to="/" className="btn btn-primary">Go to the home page</Link>
    </div>
  );
}
