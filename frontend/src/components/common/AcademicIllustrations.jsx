export function PrepPackIllustration({ className = "w-24 h-20" }) {
  return (
    <svg
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Solid warm shadow */}
      <ellipse cx="60" cy="84" rx="44" ry="6" fill="#E3DCD2" />
      {/* Back teal book */}
      <rect
        x="24"
        y="22"
        width="54"
        height="58"
        rx="4"
        fill="#355E58"
        stroke="#302C28"
        strokeWidth="1.5"
      />
      <rect x="29" y="27" width="44" height="6" rx="2" fill="#DCE8E2" />
      {/* Middle ochre notebook */}
      <rect
        x="36"
        y="16"
        width="54"
        height="58"
        rx="4"
        fill="#D9B66F"
        stroke="#302C28"
        strokeWidth="1.5"
      />
      <line x1="46" y1="30" x2="78" y2="30" stroke="#302C28" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="46" y1="38" x2="72" y2="38" stroke="#302C28" strokeWidth="1.5" strokeLinecap="round" />
      {/* Front paper sheet */}
      <rect
        x="48"
        y="28"
        width="50"
        height="50"
        rx="4"
        fill="#FFFFFF"
        stroke="#302C28"
        strokeWidth="1.5"
      />
      {/* Small binary tree academic diagram on sheet */}
      <circle cx="73" cy="41" r="4" fill="#A5482D" />
      <line x1="70" y1="44" x2="62" y2="54" stroke="#302C28" strokeWidth="1.5" />
      <line x1="76" y1="44" x2="84" y2="54" stroke="#302C28" strokeWidth="1.5" />
      <circle cx="61" cy="56" r="3.5" fill="#355E58" />
      <circle cx="85" cy="56" r="3.5" fill="#D9B66F" stroke="#302C28" strokeWidth="1" />
      <line x1="58" y1="67" x2="88" y2="67" stroke="#E3DCD2" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function EmptyCourseIllustration({ className = "w-28 h-24" }) {
  return (
    <svg
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <ellipse cx="60" cy="84" rx="42" ry="6" fill="#E3DCD2" />
      {/* Folder back */}
      <path
        d="M20 30C20 26.6863 22.6863 24 26 24H46L52 32H94C97.3137 32 100 34.6863 100 38V74C100 77.3137 97.3137 80 94 80H26C22.6863 80 20 77.3137 20 74V30Z"
        fill="#F3E0D4"
        stroke="#302C28"
        strokeWidth="1.5"
      />
      {/* Paper peeking out */}
      <rect
        x="34"
        y="18"
        width="52"
        height="46"
        rx="3"
        fill="#FFFFFF"
        stroke="#302C28"
        strokeWidth="1.5"
      />
      <line x1="44" y1="30" x2="76" y2="30" stroke="#A5482D" strokeWidth="2" strokeLinecap="round" />
      <line x1="44" y1="38" x2="70" y2="38" stroke="#8D8073" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="44" y1="45" x2="64" y2="45" stroke="#8D8073" strokeWidth="1.5" strokeLinecap="round" />
      {/* Folder front */}
      <path
        d="M20 44C20 41.7909 21.7909 40 24 40H96C98.2091 40 100 41.7909 100 44V74C100 77.3137 97.3137 80 94 80H26C22.6863 80 20 77.3137 20 74V44Z"
        fill="#FAF7F0"
        stroke="#302C28"
        strokeWidth="1.5"
      />
      <rect x="48" y="56" width="24" height="8" rx="2" fill="#DCE8E2" stroke="#355E58" strokeWidth="1.2" />
    </svg>
  );
}
