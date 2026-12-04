// A small ferry on a green tile: the Ferry Deck logo mark.
const BrandMark = ({ size = 30 }) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox="0 0 32 32"
    className="brandMark"
  >
    <rect width="32" height="32" rx="7" fill="var(--green)" />
    <path d="M7 20h18l-3 4H10z" fill="#ffffff" />
    <path d="M11 20v-5h10v5" fill="none" stroke="#ffffff" strokeWidth="2" />
    <path d="M15 15v-4h3" fill="none" stroke="#ffffff" strokeWidth="2" />
  </svg>
);

export default BrandMark;
