import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import SearchBar from '../components/SearchBar';
import ContactRow from '../components/ContactRow';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../components/Toast';
import { PlusIcon } from '../components/Icons';
import { getContacts, deleteContact, parseError } from '../api/contacts';

const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '#'];

const letterOf = (name) => {
  const ch = name.trim().charAt(0).toUpperCase();
  return ch >= 'A' && ch <= 'Z' ? ch : '#';
};

export default function ContactList() {
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const toast = useToast();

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

  // Group contacts under their first letter
  const groups = useMemo(() => {
    const map = {};
    contacts.forEach((c) => {
      const l = letterOf(c.name);
      (map[l] ||= []).push(c);
    });
    return ALPHABET.filter((l) => map[l]).map((l) => ({ letter: l, items: map[l] }));
  }, [contacts]);

  const present = new Set(groups.map((g) => g.letter));

  const jumpTo = (letter) =>
    document.getElementById(`letter-${letter}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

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

  return (
    <section>
      <div className="list-head">
        <div>
          <h1 className="display">Contacts</h1>
          {!loading && !error && (
            <p className="muted">
              {search
                ? `${contacts.length} ${contacts.length === 1 ? 'match' : 'matches'} for “${search.trim()}”`
                : `${contacts.length} ${contacts.length === 1 ? 'person' : 'people'} saved`}
            </p>
          )}
        </div>
        <SearchBar value={search} onChange={setSearch} />
      </div>

      {error && <p className="alert">{error}</p>}

      {loading ? (
        <ul className="book skeleton" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => <li key={i} className="row"><span className="sk-avatar" /><span className="sk-line" /></li>)}
        </ul>
      ) : contacts.length === 0 && !error ? (
        <div className="empty">
          {search ? (
            <>
              <h2>No one called “{search.trim()}”</h2>
              <p>Check the spelling, or add them as a new contact.</p>
              <button className="btn" onClick={() => setSearch('')}>Clear search</button>
            </>
          ) : (
            <>
              <h2>Your contact book is empty</h2>
              <p>Add the first person you want to keep in touch with.</p>
              <Link to="/contacts/new" className="btn btn-primary"><PlusIcon size={18} /> Add contact</Link>
            </>
          )}
        </div>
      ) : (
        <div className="book-layout">
          <nav className="az-rail" aria-label="Jump to letter">
            {ALPHABET.map((l) => (
              <button key={l} onClick={() => jumpTo(l)} disabled={!present.has(l)}>
                {l}
              </button>
            ))}
          </nav>
          <div className="book">
            {groups.map(({ letter, items }) => (
              <section key={letter} id={`letter-${letter}`} className="letter-group">
                <h2 className="letter">{letter}</h2>
                <ul className="rows">
                  {items.map((c) => (
                    <ContactRow key={c._id} contact={c} query={search.trim()} onDelete={setToDelete} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        name={toDelete?.name}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
    </section>
  );
}
