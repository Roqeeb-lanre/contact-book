import { Link, useLocation } from 'react-router-dom';
import { BookIcon, PlusIcon } from './Icons';

export default function Navbar() {
  const { pathname } = useLocation();
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark"><BookIcon size={20} /></span>
          Contact Book
        </Link>
        {pathname !== '/contacts/new' && (
          <Link to="/contacts/new" className="btn btn-accent">
            <PlusIcon size={18} />
            <span>Add contact</span>
          </Link>
        )}
      </div>
    </header>
  );
}
