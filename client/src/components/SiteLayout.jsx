import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';

// Header + page + footer, used by every page of the website
export default function SiteLayout() {
  const { pathname, hash } = useLocation();

  // Scroll to a section (e.g. /#features) or to the top when the page changes
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="site">
      <SiteHeader />
      <div className="site-main">
        <Outlet />
      </div>
      <SiteFooter />
    </div>
  );
}

// Wraps logged-in pages in the normal page width
export function PageContainer() {
  return (
    <main className="container page">
      <Outlet />
    </main>
  );
}
