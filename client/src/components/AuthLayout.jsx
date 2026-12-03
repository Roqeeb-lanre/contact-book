import { CheckIcon } from './Icons';

// Two-panel card used by the login and sign-up pages
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <main className="container auth-page">
      <div className="auth">
        <aside className="auth-side">
          <h2>Every contact you need, in one private place.</h2>
          <ul className="auth-points">
            <li><CheckIcon size={18} /> Save names, phone numbers and emails</li>
            <li><CheckIcon size={18} /> Find anyone in seconds with search</li>
            <li><CheckIcon size={18} /> Your list is private to your account</li>
          </ul>
        </aside>
        <section className="auth-main">
          <h1>{title}</h1>
          <p className="page-sub">{subtitle}</p>
          {children}
          <p className="auth-footer">{footer}</p>
        </section>
      </div>
    </main>
  );
}
