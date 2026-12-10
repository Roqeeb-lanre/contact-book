import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import GroupChips from '../components/GroupChips';
import { useToast } from '../components/Toast';
import { AlertIcon, CheckIcon, FileIcon, UploadIcon } from '../components/Icons';
import { getContacts, importContacts, parseError } from '../api/contacts';
import { parseContactsFile, PHONE_RE, cleanPhone, phoneKey } from '../utils/importParsers';
import { formatBirthday } from '../utils/birthday';

const CHUNK = 1000; // the server takes up to 1000 contacts per request
const MAX_FILE_BYTES = 10 * 1024 * 1024;

// Works out, for every row in the file, whether it can be imported
function checkRows(contacts, existingKeys) {
  const seen = new Set(existingKeys);
  return contacts.map((c, i) => {
    const phone = cleanPhone(c.phone);
    let status = 'ready';
    let reason = '';
    if (!c.name) {
      status = 'invalid';
      reason = 'No name';
    } else if (!phone) {
      status = 'invalid';
      reason = 'No phone number';
    } else if (!PHONE_RE.test(phone)) {
      status = 'invalid';
      reason = 'Phone number not valid';
    } else if (seen.has(phoneKey(phone))) {
      status = 'duplicate';
      reason = existingKeys.has(phoneKey(phone)) ? 'Already in your contacts' : 'Appears twice in this file';
    } else {
      seen.add(phoneKey(phone));
    }
    return { ...c, phone, id: i, status, reason };
  });
}

export default function ImportContacts() {
  const toast = useToast();
  const fileInput = useRef(null);
  const [existingKeys, setExistingKeys] = useState(null);
  const [file, setFile] = useState(null); // { name, format }
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [error, setError] = useState('');
  const [reading, setReading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState('');
  const [result, setResult] = useState(null);
  const [dragging, setDragging] = useState(false);

  // Phone numbers you already have, so duplicates can be shown before importing
  useEffect(() => {
    getContacts()
      .then((list) => setExistingKeys(new Set(list.map((c) => phoneKey(c.phone)))))
      .catch((err) => {
        setExistingKeys(new Set()); // still let them import; the server skips duplicates anyway
        setError(parseError(err).message);
      });
  }, []);

  const counts = useMemo(() => ({
    ready: rows.filter((r) => r.status === 'ready').length,
    duplicate: rows.filter((r) => r.status === 'duplicate').length,
    invalid: rows.filter((r) => r.status === 'invalid').length,
  }), [rows]);

  const readFile = async (chosen) => {
    if (!chosen) return;
    setError('');
    setResult(null);
    if (chosen.size > MAX_FILE_BYTES) {
      setError('That file is over 10 MB. Export fewer contacts, or split the file.');
      return;
    }
    setReading(true);
    try {
      const text = await chosen.text();
      const { format, contacts } = parseContactsFile(chosen.name, text);
      if (!contacts.length) throw new Error(`No contacts were found in ${chosen.name}. Check it's a contacts export.`);
      const checked = checkRows(contacts, existingKeys || new Set());
      setFile({ name: chosen.name, format });
      setRows(checked);
      setSelected(new Set(checked.filter((r) => r.status === 'ready').map((r) => r.id)));
    } catch (err) {
      setError(err.message);
      setFile(null);
      setRows([]);
    } finally {
      setReading(false);
    }
  };

  const onPick = (e) => {
    readFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    readFile(e.dataTransfer.files?.[0]);
  };

  const toggle = (id) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const ready = rows.filter((r) => r.status === 'ready');
  const allChosen = ready.length > 0 && ready.every((r) => selected.has(r.id));
  const toggleAll = () => setSelected(allChosen ? new Set() : new Set(ready.map((r) => r.id)));

  const startOver = () => {
    setFile(null);
    setRows([]);
    setSelected(new Set());
    setResult(null);
    setError('');
  };

  const runImport = async () => {
    const chosen = rows.filter((r) => selected.has(r.id));
    if (!chosen.length) return;
    setImporting(true);
    setError('');
    const total = { added: 0, duplicates: 0, invalid: 0, invalidRows: [] };
    try {
      for (let i = 0; i < chosen.length; i += CHUNK) {
        setProgress(chosen.length > CHUNK ? `Importing ${i + 1}–${Math.min(i + CHUNK, chosen.length)} of ${chosen.length}…` : 'Importing…');
        const part = chosen.slice(i, i + CHUNK).map(({ name, phone, email, address, notes, birthday, groups }) => ({
          name, phone, email, address, notes, birthday, groups,
        }));
        const r = await importContacts(part);
        total.added += r.added;
        total.duplicates += r.duplicates;
        total.invalid += r.invalid;
        total.invalidRows.push(...r.invalidRows);
      }
      setResult(total);
      toast(`${total.added} ${total.added === 1 ? 'contact' : 'contacts'} imported`);
    } catch (err) {
      setError(
        total.added
          ? `${total.added} contacts were imported, then something went wrong: ${parseError(err).message}`
          : parseError(err).message
      );
      if (total.added) setResult(total);
    } finally {
      setImporting(false);
      setProgress('');
    }
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'My contacts', to: '/contacts' }, { label: 'Import' }]}
        title="Import contacts"
        subtitle="Add the contacts from your phone or Google in one go, instead of typing them one by one."
      />
      {error && <p className="alert">{error}</p>}

      {result ? (
        <section className="panel import-done">
          <span className="done-icon"><CheckIcon size={28} /></span>
          <h2>{result.added} {result.added === 1 ? 'contact' : 'contacts'} added</h2>
          <ul className="done-list">
            {result.duplicates > 0 && <li>{result.duplicates} skipped because they were already in your contacts</li>}
            {result.invalid > 0 && <li>{result.invalid} couldn't be imported (missing name or phone number)</li>}
          </ul>
          <div className="empty-actions">
            <Link to="/contacts" className="btn btn-primary">View my contacts</Link>
            <button className="btn" onClick={startOver}>Import another file</button>
          </div>
        </section>
      ) : !file ? (
        <div className="import-start">
          <section
            className={`panel dropzone ${dragging ? 'dragging' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            <span className="empty-icon"><UploadIcon size={26} /></span>
            <h2>Choose your contacts file</h2>
            <p className="cell-muted">A <strong>.vcf</strong> (vCard) or <strong>.csv</strong> file. You can also drag it here.</p>
            <button className="btn btn-primary" onClick={() => fileInput.current?.click()} disabled={reading || !existingKeys}>
              <FileIcon size={18} /> {reading ? 'Reading the file…' : !existingKeys ? 'Getting ready…' : 'Choose file'}
            </button>
            <p className="hint">The file is read on your device. Only the contacts you choose are saved to your account.</p>
            <input ref={fileInput} type="file" accept=".vcf,.vcard,.csv,text/vcard,text/csv" onChange={onPick} hidden />
          </section>

          <section className="panel howto">
            <h3 className="panel-title">How to get your contacts file</h3>
            <dl>
              <dt>Android (Google Contacts app)</dt>
              <dd>Open <strong>Contacts</strong> → <strong>Fix &amp; manage</strong> → <strong>Export to file</strong>. It saves a <strong>.vcf</strong> file.</dd>
              <dt>Samsung</dt>
              <dd>Open <strong>Contacts</strong> → ☰ menu → <strong>Manage contacts</strong> → <strong>Import or export contacts</strong> → <strong>Export</strong>.</dd>
              <dt>iPhone</dt>
              <dd>Open <strong>Contacts</strong> → <strong>Lists</strong>, press and hold <strong>All Contacts</strong>, then tap <strong>Export</strong>. Or select contacts and share them as a vCard.</dd>
              <dt>Google Contacts on a computer</dt>
              <dd>Go to <strong>contacts.google.com</strong> → <strong>Export</strong> → choose <strong>Google CSV</strong> or <strong>vCard</strong>.</dd>
              <dt>Your own list in Excel</dt>
              <dd>Use columns named <strong>Name</strong>, <strong>Phone</strong> and (optionally) <strong>Email</strong>, then <strong>Save As → CSV</strong>.</dd>
            </dl>
          </section>
        </div>
      ) : (
        <section className="panel">
          <div className="import-summary">
            <div className="import-file">
              <FileIcon size={18} />
              <span><strong>{file.name}</strong> · {file.format} · {rows.length} {rows.length === 1 ? 'contact' : 'contacts'} found</span>
            </div>
            <div className="import-counts">
              <span className="count count-ready"><CheckIcon size={14} /> {counts.ready} ready</span>
              {counts.duplicate > 0 && <span className="count count-dup">{counts.duplicate} {counts.duplicate === 1 ? 'duplicate' : 'duplicates'}</span>}
              {counts.invalid > 0 && <span className="count count-bad"><AlertIcon size={14} /> {counts.invalid} can't be imported</span>}
            </div>
          </div>

          <div className="import-table-wrap">
            <table className="table import-table">
              <thead>
                <tr>
                  <th scope="col" className="col-check">
                    <input type="checkbox" checked={allChosen} onChange={toggleAll} disabled={!ready.length} aria-label="Select all ready contacts" />
                  </th>
                  <th scope="col">Name</th>
                  <th scope="col" className="col-phone">Phone</th>
                  <th scope="col" className="col-email">Email</th>
                  <th scope="col" className="col-date">Birthday</th>
                  <th scope="col" className="col-status">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className={r.status !== 'ready' ? 'row-muted' : ''} onClick={() => r.status === 'ready' && toggle(r.id)}>
                    <td className="col-check" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selected.has(r.id)}
                        disabled={r.status !== 'ready'}
                        onChange={() => toggle(r.id)}
                        aria-label={`Import ${r.name || 'this row'}`}
                      />
                    </td>
                    <td>
                      <span className="cell-name-text">
                        <span className="import-name">{r.name || <span className="cell-empty">No name</span>}</span>
                        <span className="cell-sub-phone">{r.phone}</span>
                        <GroupChips groups={r.groups} max={2} />
                        <span className="cell-sub-status">
                          {r.status === 'ready'
                            ? <span className="status status-ready">Ready</span>
                            : <span className={`status ${r.status === 'duplicate' ? 'status-dup' : 'status-bad'}`}>{r.reason}</span>}
                        </span>
                      </span>
                    </td>
                    <td className="col-phone cell-phone">{r.phone || <span className="cell-empty">None</span>}</td>
                    <td className="col-email cell-email">{r.email || <span className="cell-empty">None</span>}</td>
                    <td className="col-date cell-muted">{r.birthday ? formatBirthday(r.birthday) : ''}</td>
                    <td className="col-status">
                      {r.status === 'ready' ? (
                        <span className="status status-ready">Ready</span>
                      ) : (
                        <span className={`status ${r.status === 'duplicate' ? 'status-dup' : 'status-bad'}`}>{r.reason}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <footer className="form-footer import-footer">
            <button className="btn" onClick={startOver} disabled={importing}>Choose a different file</button>
            <button className="btn btn-primary" onClick={runImport} disabled={importing || selected.size === 0}>
              <UploadIcon size={18} />
              {importing ? progress : `Import ${selected.size} ${selected.size === 1 ? 'contact' : 'contacts'}`}
            </button>
          </footer>
        </section>
      )}
    </>
  );
}
