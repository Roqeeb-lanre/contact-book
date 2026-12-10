import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import ContactTable from '../components/ContactTable';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import {
  CakeIcon, ChevronLeftIcon, ChevronRightIcon, PlusIcon, SearchIcon, StarIcon, UploadIcon, UsersIcon, XIcon,
} from '../components/Icons';
import { toneFor } from '../components/GroupChips';
import { getContacts, deleteContact, setFavorite, parseError } from '../api/contacts';
import { isBirthdayThisMonth, daysUntilBirthday } from '../utils/birthday';

const PAGE_SIZE = 10;
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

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
  const [view, setView] = useState('all'); // 'all', 'favorites', or 'group:<name>'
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
  useEffect(() => setPage(1), [search, letter, view]);

  const stats = useMemo(() => {
    const birthdays = contacts.filter((c) => isBirthdayThisMonth(c.birthday));
    const next = contacts
      .filter((c) => c.birthday)
      .map((c) => ({ c, days: daysUntilBirthday(c.birthday) }))
      .sort((a, b) => a.days - b.days)[0];
    return {
      total: contacts.length,
      favorites: contacts.filter((c) => c.favorite).length,
      birthdays: birthdays.length,
      nextBirthday: next && next.days <= 30 ? next : null,
    };
  }, [contacts]);

  // Every group in use, most used first, for the filter bar
  const groups = useMemo(() => {
    const counts = {};
    contacts.forEach((c) => (c.groups || []).forEach((g) => { counts[g] = (counts[g] || 0) + 1; }));
    return Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
  }, [contacts]);

  // If a filtered group disappears (e.g. its last contact deleted), go back to All
  useEffect(() => {
    if (view.startsWith('group:') && !groups.includes(view.slice(6))) setView('all');
  }, [groups, view]);

  const toggleFavorite = async (contact) => {
    const next = !contact.favorite;
    const flip = (value) => setContacts((list) => list.map((c) => (c._id === contact._id ? { ...c, favorite: value } : c)));
    flip(next); // show it straight away, undo if the server says no
    try {
      await setFavorite(contact._id, next);
      toast(next ? `${contact.name} added to favourites` : `${contact.name} removed from favourites`);
    } catch (err) {
      flip(!next);
      setError(parseError(err).message);
    }
  };

  const inView = (c) =>
    view === 'all' ||
    (view === 'favorites' && c.favorite) ||
    (view.startsWith('group:') && (c.groups || []).includes(view.slice(6)));
  // Letters that have contacts in the current view (the others are greyed out)
  const present = new Set(contacts.filter(inView).map((c) => letterOf(c.name)));
  const filtered = contacts.filter((c) => inView(c) && (!letter || letterOf(c.name) === letter));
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

  const isFiltering = search.trim() || letter || view !== 'all';
  const viewLabel = view === 'favorites' ? 'your favourites' : view.startsWith('group:') ? `the ${view.slice(6)} group` : '';

  return (
    <>
      <PageHeader
        title="My contacts"
        subtitle={`Welcome back, ${user.name.split(' ')[0]}. These contacts are private to your account.`}
        actions={
          <>
            <Link to="/contacts/import" className="btn">
              <UploadIcon size={18} /> Import
            </Link>
            <Link to="/contacts/new" className="btn btn-primary">
              <PlusIcon size={18} /> Add contact
            </Link>
          </>
        }
      />

      {!search.trim() && (
        <section className="stats" aria-label="Summary">
          <div className="stat">
            <span className="stat-icon stat-blue"><UsersIcon size={20} /></span>
            <div><p className="stat-label">Total contacts</p><p className="stat-value">{loading ? '–' : stats.total}</p></div>
          </div>
          <button type="button" className={`stat stat-button ${view === 'favorites' ? 'active' : ''}`} onClick={() => setView(view === 'favorites' ? 'all' : 'favorites')} aria-pressed={view === 'favorites'}>
            <span className="stat-icon stat-amber"><StarIcon size={20} /></span>
            <div><p className="stat-label">Favourites</p><p className="stat-value">{loading ? '–' : stats.favorites}</p></div>
          </button>
          <div className="stat">
            <span className="stat-icon stat-green"><CakeIcon size={20} /></span>
            <div>
              <p className="stat-label">Birthdays this month</p>
              <p className="stat-value">{loading ? '–' : stats.birthdays}</p>
              {stats.nextBirthday && (
                <Link to={`/contacts/${stats.nextBirthday.c._id}`} className="stat-note">
                  Next: {stats.nextBirthday.c.name.split(' ')[0]}, {stats.nextBirthday.days === 0 ? 'today' : stats.nextBirthday.days === 1 ? 'tomorrow' : `in ${stats.nextBirthday.days} days`}
                </Link>
              )}
            </div>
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
          <div className="views" role="group" aria-label="Show">
            <button className={view === 'all' ? 'active' : ''} onClick={() => setView('all')}>All</button>
            <button className={view === 'favorites' ? 'active' : ''} onClick={() => setView('favorites')}>
              <StarIcon size={14} filled={view === 'favorites'} /> Favourites
            </button>
            {groups.map((g) => (
              <button key={g} className={`${view === `group:${g}` ? `active chip-${toneFor(g)}` : ''}`} onClick={() => setView(view === `group:${g}` ? 'all' : `group:${g}`)}>
                {g}
              </button>
            ))}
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
                <p>
                  {view === 'favorites' && !search.trim() && !letter
                    ? 'Tap the star next to a contact to add them to your favourites.'
                    : `Nothing matches ${search.trim() ? `“${search.trim()}”` : letter ? `the letter ${letter}` : ''}${viewLabel ? ` in ${viewLabel}` : ''}.`}
                </p>
                <button className="btn" onClick={() => { setSearch(''); setLetter(''); setView('all'); }}>Clear filters</button>
              </>
            ) : (
              <>
                <span className="empty-icon"><UsersIcon size={26} /></span>
                <h2>Your contact book is empty</h2>
                <p>Add the first person you want to keep in touch with, or import the contacts from your phone.</p>
                <div className="empty-actions">
                  <Link to="/contacts/new" className="btn btn-primary"><PlusIcon size={18} /> Add contact</Link>
                  <Link to="/contacts/import" className="btn"><UploadIcon size={18} /> Import contacts</Link>
                </div>
              </>
            )}
          </div>
        ) : (
          <>
            <ContactTable contacts={visible} query={search.trim()} onDelete={setToDelete} onToggleFavorite={toggleFavorite} />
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
