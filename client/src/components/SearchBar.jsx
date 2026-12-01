import { SearchIcon, XIcon } from './Icons';

export default function SearchBar({ value, onChange }) {
  return (
    <div className="search">
      <SearchIcon size={20} className="search-icon" />
      <input
        type="search"
        placeholder="Search by name"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Search contacts by name"
      />
      {value && (
        <button type="button" className="search-clear" onClick={() => onChange('')} aria-label="Clear search">
          <XIcon size={16} />
        </button>
      )}
    </div>
  );
}
