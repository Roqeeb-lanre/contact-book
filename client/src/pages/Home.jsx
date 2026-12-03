import { Link } from 'react-router-dom';
import Avatar from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import {
  EditIcon, MailIcon, PhoneIcon, PlusIcon, SearchIcon, ShieldIcon, TrashIcon, UserPlusIcon, UsersIcon,
} from '../components/Icons';

const PREVIEW = [
  { name: 'Adaeze Uchenna', phone: '+234 814 206 4473', email: 'adaeze.uchenna@example.com' },
  { name: 'Babatunde Adeleke', phone: '+234 805 386 7723', email: 'babatunde.adeleke@example.com' },
  { name: 'Hauwa Mohammed', phone: '+234 812 438 6604', email: 'hauwa.mohammed@example.com' },
  { name: 'Ikechukwu Anyanwu', phone: '+234 808 990 2315', email: '' },
];

const FEATURES = [
  { icon: UserPlusIcon, title: 'Add contacts', text: 'Save a name, phone number and email in a few seconds.' },
  { icon: UsersIcon, title: 'See everyone', text: 'All your contacts in one sorted list, with A–Z filters and pages.' },
  { icon: SearchIcon, title: 'Search by name', text: 'Type part of a name and the list narrows as you type.' },
  { icon: EditIcon, title: 'Edit details', text: 'Changed number? Update it and the change is saved straight away.' },
  { icon: TrashIcon, title: 'Delete safely', text: 'Remove contacts you no longer need, with a check before anything is deleted.' },
  { icon: ShieldIcon, title: 'Private to you', text: 'Each account has its own list. Nobody else can see your contacts.' },
];

const STEPS = [
  { title: 'Create your account', text: 'Sign up with your name, email and a password. It is free.' },
  { title: 'Add your contacts', text: 'Save the people you know: family, friends, classmates and clients.' },
  { title: 'Find anyone, anytime', text: 'Log in from any browser and search your list in seconds.' },
];

export default function Home() {
  const { user } = useAuth();

  return (
    <main>
      {/* Hero */}
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-text">
            <h1>Keep every contact in one safe place.</h1>
            <p className="hero-lead">
              Contactly is a free online contact book for saving the people you know. Add, find, edit and delete
              contacts from any browser, and keep your list private to your own account.
            </p>
            <div className="hero-ctas">
              {user ? (
                <Link to="/contacts" className="btn btn-primary btn-lg">Go to my contacts</Link>
              ) : (
                <>
                  <Link to="/register" className="btn btn-primary btn-lg">Create free account</Link>
                  <Link to="/login" className="btn btn-lg">Log in</Link>
                </>
              )}
            </div>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="mock">
              <div className="mock-bar"><span /><span /><span /></div>
              <div className="mock-body">
                <div className="mock-head">
                  <p>My contacts</p>
                  <span className="mock-btn"><PlusIcon size={14} /> Add contact</span>
                </div>
                <div className="mock-search"><SearchIcon size={14} /> Search contacts by name</div>
                {PREVIEW.map((c) => (
                  <div key={c.name} className="mock-row">
                    <Avatar name={c.name} size="sm" />
                    <div className="mock-name">
                      <p>{c.name}</p>
                      <span>{c.email || 'No email'}</span>
                    </div>
                    <span className="mock-phone">{c.phone}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mock-chip mock-chip-1"><PhoneIcon size={14} /> Tap to call</div>
            <div className="mock-chip mock-chip-2"><ShieldIcon size={14} /> Only visible to you</div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="section">
        <div className="container">
          <div className="section-head">
            <h2>Everything you need to manage your contacts</h2>
            <p>Simple tools that do exactly what you expect, on your laptop or your phone.</p>
          </div>
          <div className="feature-grid">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <article key={title} className="feature">
                <span className="feature-icon"><Icon size={20} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How it works (a real sequence, so the steps are numbered) */}
      <section id="how-it-works" className="section section-alt">
        <div className="container">
          <div className="section-head">
            <h2>How it works</h2>
            <p>Get started in under a minute.</p>
          </div>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li key={s.title} className="step">
                <span className="step-num">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Call to action */}
      <section className="section">
        <div className="container">
          <div className="cta-band">
            <div>
              <h2>{user ? `Welcome back, ${user.name.split(' ')[0]}.` : 'Start your contact book today.'}</h2>
              <p>{user ? 'Your contacts are waiting for you.' : 'Free to use. Your contacts stay private to your account.'}</p>
            </div>
            <Link to={user ? '/contacts' : '/register'} className="btn btn-gold btn-lg">
              {user ? 'Open my contacts' : 'Create free account'}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
