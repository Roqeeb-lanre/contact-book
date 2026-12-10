// Small coloured labels showing which groups a contact is in.
// Each group name always gets the same colour.
const TONES = ['blue', 'green', 'amber', 'purple', 'teal', 'rose'];

export const toneFor = (group = '') => {
  let hash = 0;
  for (const ch of group.toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[hash % TONES.length];
};

export default function GroupChips({ groups = [], max = 3 }) {
  if (!groups.length) return null;
  const shown = groups.slice(0, max);
  const more = groups.length - shown.length;
  return (
    <span className="chips">
      {shown.map((g) => (
        <span key={g} className={`chip chip-${toneFor(g)}`}>{g}</span>
      ))}
      {more > 0 && <span className="chip chip-more">+{more}</span>}
    </span>
  );
}
