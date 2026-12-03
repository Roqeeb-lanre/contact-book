// The Contactly logo: a "C" wrapped around a person (a contact)
export default function LogoMark({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true" className="logo-mark">
      <rect width="80" height="80" rx="20" fill="#F2B134" />
      <path d="M58 24 A24 24 0 1 0 58 56" fill="none" stroke="#16213E" strokeWidth="11" strokeLinecap="round" />
      <circle cx="42" cy="40" r="7.5" fill="#16213E" />
    </svg>
  );
}
