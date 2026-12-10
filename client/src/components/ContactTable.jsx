import { Link, useNavigate } from 'react-router-dom';
import Avatar from './Avatar';
import GroupChips from './GroupChips';
import { EditIcon, PhoneIcon, StarIcon, TrashIcon } from './Icons';
import { COLUMN_OPTIONS, DEFAULT_COLUMNS } from './ColumnPicker';
import { formatBirthday, daysUntilBirthday } from '../utils/birthday';
import { agoLabel } from '../utils/dates';

const formatDate = (d) =>
  new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

const cityOf = (address = '') => {
  const parts = address.split(',').map((p) => p.trim()).filter(Boolean);
  const last = parts[parts.length - 1] || '';
  return /^nigeria$/i.test(last) && parts.length > 1 ? parts[parts.length - 2] : last;
};

// Wraps the part of the name that matches the search in <mark>
const Highlight = ({ text, query }) => {
  if (!query) return text;
  const i = text.toLowerCase().indexOf(query.toLowerCase());
  if (i === -1) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  );
};

const Empty = ({ children }) => <span className="cell-empty">{children}</span>;

const CELLS = {
  phone: { className: 'cell-phone col-phone', render: (c) => c.phone },
  email: { className: 'col-email', render: (c) => (c.email ? <span className="cell-email">{c.email}</span> : <Empty>No email</Empty>) },
  added: { className: 'col-date cell-muted', render: (c) => formatDate(c.createdAt) },
  lastContact: { className: 'col-extra cell-muted', render: (c) => (c.lastContactedAt ? agoLabel(c.lastContactedAt) : <Empty>Never</Empty>) },
  birthday: {
    className: 'col-extra cell-muted',
    render: (c) => {
      if (!c.birthday) return <Empty>None</Empty>;
      const d = daysUntilBirthday(c.birthday);
      return <span title={formatBirthday(c.birthday)}>{formatBirthday(c.birthday).replace(/ \d{4}$/, '')}{d <= 7 ? <span className="soon-dot" title={`In ${d} days`} /> : null}</span>;
    },
  },
  city: { className: 'col-extra', render: (c) => cityOf(c.address) || <Empty>None</Empty> },
  company: {
    className: 'col-extra',
    render: (c) => (c.customFields || []).find((f) => /^(company|organi[sz]ation)$/i.test(f.label))?.value || <Empty>None</Empty>,
  },
};

export default function ContactTable({ contacts, query, onDelete, onToggleFavorite, columns = DEFAULT_COLUMNS }) {
  const navigate = useNavigate();
  const stop = (e) => e.stopPropagation();

  return (
    <table className="table">
      <thead>
        <tr>
          <th scope="col" className="col-star"><span className="sr-only">Favourite</span></th>
          <th scope="col">Name</th>
          {columns.map((k) => (
            <th key={k} scope="col" className={CELLS[k].className.split(' ').filter((x) => x.startsWith('col-')).join(' ')}>
              {COLUMN_OPTIONS.find((o) => o.key === k).label}
            </th>
          ))}
          <th scope="col" className="col-actions"><span className="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        {contacts.map((c) => (
          <tr key={c._id} onClick={() => navigate(`/contacts/${c._id}`)}>
            <td className="col-star" onClick={stop}>
              <button
                className={`star-btn ${c.favorite ? 'on' : ''}`}
                onClick={() => onToggleFavorite(c)}
                aria-pressed={!!c.favorite}
                aria-label={c.favorite ? `Remove ${c.name} from favourites` : `Add ${c.name} to favourites`}
                title={c.favorite ? 'Remove from favourites' : 'Add to favourites'}
              >
                <StarIcon size={17} filled={!!c.favorite} />
              </button>
            </td>
            <td>
              <Link to={`/contacts/${c._id}`} className="cell-name" onClick={stop}>
                <Avatar name={c.name} photo={c.photo} size="sm" />
                <span className="cell-name-text">
                  <span><Highlight text={c.name} query={query} /></span>
                  <span className="cell-sub-phone">{c.phone}</span>
                  <GroupChips groups={c.groups} max={2} />
                </span>
              </Link>
            </td>
            {columns.map((k) => <td key={k} className={CELLS[k].className}>{CELLS[k].render(c)}</td>)}
            <td className="col-actions" onClick={stop}>
              <div className="row-actions">
                <a href={`tel:${c.phone}`} className="icon-btn" aria-label={`Call ${c.name}`} title="Call">
                  <PhoneIcon size={16} />
                </a>
                <Link to={`/contacts/${c._id}/edit`} className="icon-btn" aria-label={`Edit ${c.name}`} title="Edit">
                  <EditIcon size={16} />
                </Link>
                <button className="icon-btn icon-btn-danger" onClick={() => onDelete(c)} aria-label={`Delete ${c.name}`} title="Delete">
                  <TrashIcon size={16} />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
