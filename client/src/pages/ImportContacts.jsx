import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import GroupChips from '../components/GroupChips';
import { useToast } from '../components/Toast';
import Avatar from '../components/Avatar';
import { AlertIcon, CheckIcon, FileIcon, NoteIcon, UploadIcon } from '../components/Icons';
import { getContacts, importContacts, parseError } from '../api/contacts';
import { parseContactsFile, parsePastedText, PHONE_RE, cleanPhone, phoneKey } from '../utils/importParsers';
import { formatBirthday } from '../utils/birthday';
import { resizeDataUrl } from '../utils/photo';

const CHUNK = 1000; // the server takes up to 1000 contacts per request
const MAX_CHUNK_CHARS = 1_500_000; // and up to 2 MB per request, so photos are sent in smaller batches
const MAX_FILE_BYTES = 25 * 1024 * 1024;

// Step-by-step guides, one per platform
const PLATFORMS = [
  { key: 'android', name: 'Android', file: '.vcf', steps: ['Open the Contacts app (by Google).', 'Tap Fix & manage → Export to file.', 'Choose the account, then save. You get a .vcf file.', 'Choose that file below (or send it to your computer first).'] },
  { key: 'samsung', name: 'Samsung', file: '.vcf', steps: ['Open Contacts and tap the ☰ menu.', 'Tap Manage contacts → Import or export contacts → Export.', 'Pick Internal storage and tap Export. You get a .vcf file.', 'Choose that file below.'] },
  { key: 'iphone', name: 'iPhone', file: '.vcf', steps: ['Open Contacts and tap Lists at the top left.', 'Press and hold All Contacts (or iCloud), then tap Export.', 'Save to Files, or AirDrop it to your computer.', 'Choose the .vcf file below. Photos come too.'] },
  { key: 'icloud', name: 'iCloud', file: '.vcf', steps: ['On a computer, go to icloud.com/contacts and sign in.', 'Select all contacts (Cmd/Ctrl + A).', 'Click the ⋯ menu → Export vCard.', 'Choose the downloaded .vcf file below.'] },
  { key: 'google', name: 'Google', file: '.csv or .vcf', steps: ['Go to contacts.google.com on a computer.', 'Click Export (on the left, or the ⋯ menu).', 'Choose Google CSV or vCard, then Export.', 'Choose the downloaded file below. Labels become groups.'] },
  { key: 'outlook', name: 'Outlook', file: '.csv', steps: ['Go to outlook.com → People (or Outlook on your computer).', 'Click Manage contacts → Export contacts.', 'Choose All contacts and the CSV format, then Export.', 'Choose the .csv file below. Categories become groups.'] },
  { key: 'yahoo', name: 'Yahoo', file: '.csv', steps: ['Open Yahoo Mail and click the Contacts icon.', 'Click the ⋯ menu → Export.', 'Choose Yahoo CSV, then Export Now.', 'Choose the .csv file below.'] },
  { key: 'telegram', name: 'Telegram', file: '.json', steps: ['Open Telegram Desktop → Settings → Advanced.', 'Click Export Telegram data.', 'Tick only Contacts list, choose the Machine-readable JSON format, then Export.', 'Choose the result.json file below.'] },
  { key: 'sheet', name: 'Excel / Sheets', file: '.csv', steps: ['Put names in a column called Name and numbers in a column called Phone.', 'Optional columns: Email, Address, Birthday (YYYY-MM-DD), Notes, Groups, Company.', 'Save As (Excel) or Download (Google Sheets) → CSV.', 'Choose the .csv file below.'] },
  { key: 'paste', name: 'Paste a list', file: 'text', steps: ['Copy names and numbers from anywhere: WhatsApp, a document, an email.', 'Paste them below, one person per line.', 'For example: Chioma Okafor, 0803 123 4567', 'Contactly finds the name, phone and email on each line.'] },
];
const guessPlatform = () => {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (/iPhone|iPad/.test(ua)) return 'iphone';
  if (/Samsung/i.test(ua)) return 'samsung';
  if (/Android/.test(ua)) return 'android';
  return 'google';
};

// Groups rows into requests that stay under the server's size limit
const chunksOf = (rows) => {
  const out = [];
  let cur = [];
  let size = 0;
  rows.forEach((r) => {
    const len = JSON.stringify(r).length + 1;
    if (cur.length && (cur.length >= CHUNK || size + len > MAX_CHUNK_CHARS)) {
      out.push(cur);
      cur = [];
      size = 0;
    }
    cur.push(r);
    size += len;
  });
  if (cur.length) out.push(cur);
  return out;
};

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
  const [platform, setPlatform] = useState(guessPlatform);
  const [pasted, setPasted] = useState('');
  const guide = PLATFORMS.find((p) => p.key === platform);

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

  // Shrinks any photos that came in the file, so they are small enough to save
  const shrinkPhotos = async (contacts) => {
    const out = [];
    for (const c of contacts) out.push(c.photo ? { ...c, photo: await resizeDataUrl(c.photo) } : c);
    return out;
  };

  const showRows = (name, format, contacts) => {
    const checked = checkRows(contacts, existingKeys || new Set());
    setFile({ name, format });
    setRows(checked);
    setSelected(new Set(checked.filter((r) => r.status === 'ready').map((r) => r.id)));
  };

  const readPasted = () => {
    setError('');
    setResult(null);
    const contacts = parsePastedText(pasted);
    if (!contacts.length) {
      setError('Paste at least one line with a name and a phone number.');
      return;
    }
    showRows('Pasted list', 'Text list', contacts);
  };

  const readFile = async (chosen) => {
    if (!chosen) return;
    setError('');
    setResult(null);
    if (chosen.size > MAX_FILE_BYTES) {
      setError('That file is over 25 MB. Export fewer contacts, or split the file.');
      return;
    }
    setReading(true);
    try {
      const text = await chosen.text();
      const parsed = parseContactsFile(chosen.name, text);
      if (!parsed.contacts.length) throw new Error(`No contacts were found in ${chosen.name}. Check it's a contacts export.`);
      const contacts = await shrinkPhotos(parsed.contacts);
      const checked = checkRows(contacts, existingKeys || new Set());
      setFile({ name: chosen.name, format: parsed.format });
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
      const batches = chunksOf(chosen.map(({ name, phone, email, address, notes, birthday, groups, customFields, photo }) => ({
        name, phone, email, address, notes, birthday, groups, customFields, ...(photo && { photo }),
      })));
      let sent = 0;
      for (const part of batches) {
        setProgress(batches.length > 1 ? `Importing ${sent + 1}–${sent + part.length} of ${chosen.length}…` : 'Importing…');
        sent += part.length;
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
        subtitle="Bring in your contacts from your phone, Google, iCloud, Outlook, Yahoo, Telegram or a spreadsheet, instead of typing them one by one."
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
        <>
          <section className="panel platform-picker" aria-label="Where are your contacts?">
            <h2 className="panel-title">Where are your contacts now?</h2>
            <div className="platforms" role="tablist">
              {PLATFORMS.map((p) => (
                <button key={p.key} role="tab" aria-selected={platform === p.key} className={`platform ${platform === p.key ? 'on' : ''}`} onClick={() => setPlatform(p.key)}>
                  {p.name}
                </button>
              ))}
            </div>
            <ol className="platform-steps">
              {guide.steps.map((step) => <li key={step}>{step}</li>)}
            </ol>
          </section>

          {platform === 'paste' ? (
            <section className="panel paste-box">
              <label htmlFor="paste" className="panel-title"><NoteIcon size={16} /> Paste names and numbers</label>
              <textarea id="paste" rows={8} value={pasted} onChange={(e) => setPasted(e.target.value)}
                placeholder={'Chioma Okafor, 0803 123 4567\nMusa Abdullahi - +234 805 111 2222 - musa@example.com\nNgozi Eze 08029991111'} />
              <div className="paste-actions">
                <span className="cell-muted small">{pasted.split('\n').filter((l) => l.trim()).length} lines</span>
                <button className="btn btn-primary" onClick={readPasted} disabled={!pasted.trim() || !existingKeys}>Check the list</button>
              </div>
            </section>
          ) : (
            <section
              className={`panel dropzone ${dragging ? 'dragging' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
            >
              <span className="empty-icon"><UploadIcon size={26} /></span>
              <h2>Choose your {guide.name} file</h2>
              <p className="cell-muted">Expected: <strong>{guide.file}</strong>. Any .vcf, .csv, Telegram .json or .txt list works, and the format is detected for you. You can also drag it here.</p>
              <button className="btn btn-primary" onClick={() => fileInput.current?.click()} disabled={reading || !existingKeys}>
                <FileIcon size={18} /> {reading ? 'Reading the file…' : !existingKeys ? 'Getting ready…' : 'Choose file'}
              </button>
              <p className="hint">The file is read on your device. Only the contacts you choose are saved to your account.</p>
              <input ref={fileInput} type="file" accept=".vcf,.vcard,.csv,.json,.txt,text/vcard,text/csv,application/json,text/plain" onChange={onPick} hidden />
            </section>
          )}
        </>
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
                      <span className="cell-name import-person">
                      {r.name && <Avatar name={r.name} photo={r.photo} size="sm" />}
                      <span className="cell-name-text">
                        <span className="import-name">{r.name || <span className="cell-empty">No name</span>}</span>
                        {r.customFields?.find((f) => f.label === 'Company') && (
                          <span className="cell-muted small">{r.customFields.find((f) => f.label === 'Company').value}</span>
                        )}
                        <span className="cell-sub-phone">{r.phone}</span>
                        <GroupChips groups={r.groups} max={2} />
                        <span className="cell-sub-status">
                          {r.status === 'ready'
                            ? <span className="status status-ready">Ready</span>
                            : <span className={`status ${r.status === 'duplicate' ? 'status-dup' : 'status-bad'}`}>{r.reason}</span>}
                        </span>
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
            <button className="btn" onClick={startOver} disabled={importing}>{file.format === 'Text list' && file.name === 'Pasted list' ? 'Edit the list' : 'Choose a different file'}</button>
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
