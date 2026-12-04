import { Link } from 'react-router-dom';
import LogoMark from './LogoMark';

// Simple footer: the menu at the top already has all the links
export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <Link to="/" className="logo logo-light">
            <LogoMark size={30} />
            Contactly
          </Link>
          <p>A simple, private place to save the people you keep in touch with.</p>
        </div>
        <p className="footer-copy">
          © {new Date().getFullYear()} Contactly. Built with MongoDB, Express, React and Node.js by Roqeeb Ojetola.
        </p>
      </div>
    </footer>
  );
}
