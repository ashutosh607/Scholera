export function PrepPackIllustration({ className = "w-40 h-28" }) {
  return (
    <svg
      viewBox="0 0 184 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Restrained matte contact shadow */}
      <ellipse cx="94" cy="112" rx="66" ry="8" fill="#DFE4E9" />

      {/* Bottom isometric navy textbook */}
      <path
        d="M30 82L94 60L148 80L84 102L30 82Z"
        fill="#2F3B4B"
      />
      <path
        d="M30 82L84 102V109L30 89V82Z"
        fill="#2F3B4B"
      />
      <path
        d="M84 102L148 80V87L84 109V102Z"
        fill="#DDEBF7"
        stroke="#2F3B4B"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Second layered academic book (mid blue) */}
      <path
        d="M36 66L98 44L148 64L86 86L36 66Z"
        fill="#B3CCE0"
      />
      <path
        d="M36 66L86 86V93L36 73V66Z"
        fill="#2F3B4B"
      />
      <path
        d="M86 86L148 64V71L86 93V86Z"
        fill="#FFFFFF"
        stroke="#2F3B4B"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Top pale-blue study folder */}
      <path
        d="M42 52L102 32L146 50L86 70L42 52Z"
        fill="#DDEBF7"
      />
      <path
        d="M42 52L86 70V75L42 57V52Z"
        fill="#B3CCE0"
      />

      {/* Angled white layered document card with CS201 · WEEK 14 Graph Diagram */}
      <g transform="rotate(8 122 44)">
        <rect
          x="84"
          y="10"
          width="70"
          height="74"
          rx="6"
          fill="#FFFFFF"
          stroke="#DFE4E9"
          strokeWidth="1.5"
        />
        <rect x="84" y="10" width="70" height="16" rx="6" fill="#F4F4F4" />
        <text
          x="94"
          y="21"
          fill="#2F3B4B"
          fontSize="7.5"
          fontWeight="700"
          fontFamily="Manrope, system-ui, sans-serif"
          letterSpacing="0.4"
        >
          CS201 · WEEK 14
        </text>
        {/* Graph algorithm nodes & weighted-style edges */}
        <line x1="104" y1="42" x2="132" y2="38" stroke="#B3CCE0" strokeWidth="1.8" />
        <line x1="104" y1="42" x2="112" y2="66" stroke="#2F3B4B" strokeWidth="1.8" />
        <line x1="132" y1="38" x2="138" y2="64" stroke="#2F3B4B" strokeWidth="1.8" />
        <line x1="112" y1="66" x2="138" y2="64" stroke="#B3CCE0" strokeWidth="1.8" />
        <line x1="104" y1="42" x2="138" y2="64" stroke="#DFE4E9" strokeWidth="1.4" />
        <circle cx="104" cy="42" r="4.5" fill="#2F3B4B" />
        <circle cx="132" cy="38" r="4.5" fill="#B3CCE0" stroke="#2F3B4B" strokeWidth="1.2" />
        <circle cx="112" cy="66" r="4.5" fill="#2F3B4B" />
        <circle cx="138" cy="64" r="4.5" fill="#2F3B4B" />
      </g>
    </svg>
  );
}

export function EmptyCourseIllustration({ className = "w-32 h-24" }) {
  return (
    <svg
      viewBox="0 0 132 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <ellipse cx="66" cy="88" rx="44" ry="6" fill="#DFE4E9" />
      <path
        d="M22 32C22 28.6863 24.6863 26 28 26H48L54 34H100C103.314 34 106 36.6863 106 40V76C106 79.3137 103.314 82 100 82H28C24.6863 82 22 79.3137 22 76V32Z"
        fill="#DDEBF7"
        stroke="#2F3B4B"
        strokeWidth="1.5"
      />
      <rect
        x="38"
        y="18"
        width="54"
        height="48"
        rx="4"
        fill="#FFFFFF"
        stroke="#2F3B4B"
        strokeWidth="1.5"
      />
      <line x1="48" y1="30" x2="82" y2="30" stroke="#2F3B4B" strokeWidth="2" strokeLinecap="round" />
      <line x1="48" y1="38" x2="76" y2="38" stroke="#718397" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="48" y1="45" x2="68" y2="45" stroke="#718397" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M22 46C22 43.7909 23.7909 42 26 42H102C104.209 42 106 43.7909 106 46V76C106 79.3137 103.314 82 100 82H28C24.6863 82 22 79.3137 22 76V46Z"
        fill="#FFFFFF"
        stroke="#2F3B4B"
        strokeWidth="1.5"
      />
      <rect x="52" y="58" width="28" height="8" rx="2" fill="#DDEBF7" stroke="#2F3B4B" strokeWidth="1.2" />
    </svg>
  );
}
