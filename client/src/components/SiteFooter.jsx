import { Link } from 'react-router-dom';
import LogoMark from './LogoMark';
import { useAuth } from '../context/AuthContext';

export default function SiteFooter() {
  const { user } = useAuth();
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <Link to="/" className="logo logo-light">
            <LogoMark size={34} />
            Contactly
          </Link>
          <p>A simple, private place to save the people you keep in touch with.</p>
        </div>
        <div className="footer-links">
          <p className="footer-heading">Website</p>
          <Link to="/">Home</Link>
          <Link to={{ pathname: '/', hash: '#features' }}>Features</Link>
          <Link to={{ pathname: '/', hash: '#how-it-works' }}>How it works</Link>
        </div>
        <div className="footer-links">
          <p className="footer-heading">Account</p>
          {user ? (
            <Link to="/contacts">My contacts</Link>
          ) : (
            <>
              <Link to="/login">Log in</Link>
              <Link to="/register">Create an account</Link>
            </>
          )}
        </div>
      </div>
      <div className="container footer-bottom">
        <p>© {new Date().getFullYear()} Contactly. Built with MongoDB, Express, React and Node.js by Roqeeb Ojetola.</p>
      </div>
    </footer>
  );
}
