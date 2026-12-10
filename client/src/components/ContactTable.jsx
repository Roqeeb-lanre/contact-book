import { Link, useNavigate } from 'react-router-dom';
import Avatar from './Avatar';
import GroupChips from './GroupChips';
import { EditIcon, PhoneIcon, StarIcon, TrashIcon } from './Icons';

const formatDate = (d) =>
  new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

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

export default function ContactTable({ contacts, query, onDelete, onToggleFavorite }) {
  const navigate = useNavigate();
  const stop = (e) => e.stopPropagation();

  return (
    <table className="table">
      <thead>
        <tr>
          <th scope="col" className="col-star"><span className="sr-only">Favourite</span></th>
          <th scope="col">Name</th>
          <th scope="col" className="col-phone">Phone</th>
          <th scope="col" className="col-email">Email</th>
          <th scope="col" className="col-date">Added</th>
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
            <td className="cell-phone col-phone">{c.phone}</td>
            <td className="col-email">
              {c.email ? <span className="cell-email">{c.email}</span> : <span className="cell-empty">No email</span>}
            </td>
            <td className="col-date cell-muted">{formatDate(c.createdAt)}</td>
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
