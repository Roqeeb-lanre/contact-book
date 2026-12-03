import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import ContactTable from '../components/ContactTable';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import {
  ChevronLeftIcon, ChevronRightIcon, ClockIcon, MailIcon, PlusIcon, SearchIcon, UsersIcon, XIcon,
} from '../components/Icons';
import { getContacts, deleteContact, parseError } from '../api/contacts';

const PAGE_SIZE = 10;
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const WEEK = 7 * 24 * 60 * 60 * 1000;

const letterOf = (name) => {
  const ch = name.trim().charAt(0).toUpperCase();
  return ch >= 'A' && ch <= 'Z' ? ch : '#';
};

export default function ContactList() {
  const { user } = useAuth();
  const toast = useToast();
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState('');
  const [letter, setLetter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Fetch contacts; wait 300 ms after the user stops typing before searching
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = await getContacts(search.trim());
        if (!cancelled) {
          setContacts(data);
          setError('');
        }
      } catch (err) {
        if (!cancelled) setError(parseError(err).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, search ? 300 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search]);

  // Go back to page 1 whenever the filters change
  useEffect(() => setPage(1), [search, letter]);

  const stats = useMemo(() => {
    const now = Date.now();
    return {
      total: contacts.length,
      withEmail: contacts.filter((c) => c.email).length,
      thisWeek: contacts.filter((c) => now - new Date(c.createdAt).getTime() < WEEK).length,
    };
  }, [contacts]);

  const present = useMemo(() => new Set(contacts.map((c) => letterOf(c.name))), [contacts]);
  const filtered = letter ? contacts.filter((c) => letterOf(c.name) === letter) : contacts;
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const from = filtered.length ? (current - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(current * PAGE_SIZE, filtered.length);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteContact(toDelete._id);
      setContacts((list) => list.filter((c) => c._id !== toDelete._id));
      toast(`${toDelete.name} deleted`);
      setToDelete(null);
    } catch (err) {
      setError(parseError(err).message);
    } finally {
      setDeleting(false);
    }
  };
  const cancelDelete = useCallback(() => setToDelete(null), []);

  const isFiltering = search.trim() || letter;

  return (
    <>
      <PageHeader
        title="My contacts"
        subtitle={`Welcome back, ${user.name.split(' ')[0]}. These contacts are private to your account.`}
        actions={
          <Link to="/contacts/new" className="btn btn-primary">
            <PlusIcon size={18} /> Add contact
          </Link>
        }
      />

      {!search.trim() && (
        <section className="stats" aria-label="Summary">
          <div className="stat">
            <span className="stat-icon stat-blue"><UsersIcon size={20} /></span>
            <div><p className="stat-label">Total contacts</p><p className="stat-value">{loading ? '–' : stats.total}</p></div>
          </div>
          <div className="stat">
            <span className="stat-icon stat-green"><MailIcon size={20} /></span>
            <div><p className="stat-label">With email</p><p className="stat-value">{loading ? '–' : stats.withEmail}</p></div>
          </div>
          <div className="stat">
            <span className="stat-icon stat-amber"><ClockIcon size={20} /></span>
            <div><p className="stat-label">Added this week</p><p className="stat-value">{loading ? '–' : stats.thisWeek}</p></div>
          </div>
        </section>
      )}

      {error && <p className="alert">{error}</p>}

      <section className="panel">
        <div className="toolbar">
          <div className="search">
            <SearchIcon size={18} className="search-icon" />
            <input
              type="search"
              placeholder="Search contacts by name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search contacts by name"
            />
            {search && (
              <button type="button" className="search-clear" onClick={() => setSearch('')} aria-label="Clear search">
                <XIcon size={14} />
              </button>
            )}
          </div>
          <div className="letters" role="group" aria-label="Filter by first letter">
            <button className={!letter ? 'active' : ''} onClick={() => setLetter('')}>All</button>
            {LETTERS.map((l) => (
              <button
                key={l}
                className={letter === l ? 'active' : ''}
                disabled={!present.has(l)}
                onClick={() => setLetter(letter === l ? '' : l)}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="table-skeleton" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => <div key={i} className="sk-row"><span className="sk-avatar" /><span className="sk-line" /></div>)}
          </div>
        ) : visible.length === 0 ? (
          <div className="empty">
            {isFiltering ? (
              <>
                <h2>No matching contacts</h2>
                <p>Nothing matches {search.trim() ? `“${search.trim()}”` : `the letter ${letter}`}. Try another search.</p>
                <button className="btn" onClick={() => { setSearch(''); setLetter(''); }}>Clear filters</button>
              </>
            ) : (
              <>
                <span className="empty-icon"><UsersIcon size={26} /></span>
                <h2>Your contact book is empty</h2>
                <p>Add the first person you want to keep in touch with.</p>
                <Link to="/contacts/new" className="btn btn-primary"><PlusIcon size={18} /> Add contact</Link>
              </>
            )}
          </div>
        ) : (
          <>
            <ContactTable contacts={visible} query={search.trim()} onDelete={setToDelete} />
            <footer className="pager">
              <span className="cell-muted">Showing {from}–{to} of {filtered.length}</span>
              <div className="pager-buttons">
                <button className="btn btn-sm" onClick={() => setPage(current - 1)} disabled={current === 1}>
                  <ChevronLeftIcon size={16} /> Previous
                </button>
                <span className="pager-count">Page {current} of {pages}</span>
                <button className="btn btn-sm" onClick={() => setPage(current + 1)} disabled={current === pages}>
                  Next <ChevronRightIcon size={16} />
                </button>
              </div>
            </footer>
          </>
        )}
      </section>

      <ConfirmDialog open={!!toDelete} name={toDelete?.name} busy={deleting} onConfirm={confirmDelete} onCancel={cancelDelete} />
    </>
  );
}
