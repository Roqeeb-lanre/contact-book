import { Link } from 'react-router-dom';
import Avatar from './Avatar';
import { EditIcon, MailIcon, PhoneIcon, TrashIcon } from './Icons';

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

export default function ContactRow({ contact, query, onDelete }) {
  return (
    <li className="row">
      <Link to={`/contacts/${contact._id}`} className="row-main">
        <Avatar name={contact.name} />
        <div className="row-text">
          <span className="row-name"><Highlight text={contact.name} query={query} /></span>
          <span className="row-sub row-sub-email">{contact.email || 'No email saved'}</span>
          <span className="row-sub row-sub-phone">{contact.phone}</span>
        </div>
      </Link>
      <span className="row-phone">{contact.phone}</span>
      <div className="row-actions">
        <a href={`tel:${contact.phone}`} className="icon-btn" aria-label={`Call ${contact.name}`} title="Call">
          <PhoneIcon size={17} />
        </a>
        {contact.email ? (
          <a href={`mailto:${contact.email}`} className="icon-btn" aria-label={`Email ${contact.name}`} title="Email">
            <MailIcon size={17} />
          </a>
        ) : (
          <span className="icon-btn icon-placeholder" aria-hidden="true" />
        )}
        <Link to={`/contacts/${contact._id}/edit`} className="icon-btn" aria-label={`Edit ${contact.name}`} title="Edit">
          <EditIcon size={17} />
        </Link>
        <button className="icon-btn icon-btn-danger" onClick={() => onDelete(contact)} aria-label={`Delete ${contact.name}`} title="Delete">
          <TrashIcon size={17} />
        </button>
      </div>
    </li>
  );
}
