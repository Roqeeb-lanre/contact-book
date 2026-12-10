// Each person gets a consistent colour based on their name
const PALETTE = [
  { bg: '#DCE7FF', fg: '#2346A8' },
  { bg: '#FFE3D3', fg: '#A2431A' },
  { bg: '#D8F2E6', fg: '#1F6B4A' },
  { bg: '#EFE1FF', fg: '#6B2FA3' },
  { bg: '#FFF0C2', fg: '#7A5600' },
  { bg: '#D6F0F5', fg: '#17627A' },
];

export const colorFor = (name = '') => {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[hash % PALETTE.length];
};

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

export default function Avatar({ name, size = 'md', photo }) {
  if (photo) {
    return <img src={photo} alt="" className={`avatar avatar-${size} avatar-photo`} />;
  }
  const { bg, fg } = colorFor(name);
  return (
    <div className={`avatar avatar-${size}`} style={{ background: bg, color: fg }}>
      {initials(name)}
    </div>
  );
}
