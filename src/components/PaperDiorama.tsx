/**
 * Compact sunset-to-ocean paper-cut header horizon for the dashboard top bar.
 */
export function PaperHorizonBanner() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 160"
      preserveAspectRatio="xMidYMax slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id="pg-hdr-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DE3522" />
          <stop offset="55%" stopColor="#F25C2A" />
          <stop offset="100%" stopColor="#D63120" />
        </linearGradient>
        <linearGradient id="pg-hdr-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE17D" />
          <stop offset="100%" stopColor="#FFB33B" />
        </linearGradient>
        <filter id="pg-hdr-drop" x="-5%" y="-20%" width="110%" height="150%">
          <feDropShadow
            dx="0"
            dy="4"
            stdDeviation="4"
            floodColor="#380804"
            floodOpacity="0.3"
          />
        </filter>
      </defs>

      <rect width="1440" height="160" fill="url(#pg-hdr-sky)" />

      {/* Sun peeking behind mid ridge */}
      <circle cx="720" cy="112" r="76" fill="url(#pg-hdr-sun)" filter="url(#pg-hdr-drop)" />

      {/* Left & right cut-paper blue clouds */}
      <path
        d="M-10 -5 L320 -5 C295 32, 235 46, 175 36 C130 62, 55 62, -10 42 Z"
        fill="#104F73"
        filter="url(#pg-hdr-drop)"
      />
      <path
        d="M1080 -5 L1450 -5 L1450 54 C1390 66, 1320 55, 1275 34 C1215 52, 1135 42, 1080 -5 Z"
        fill="#1B6B93"
        filter="url(#pg-hdr-drop)"
      />
      <path
        d="M1180 -5 L1450 -5 L1450 38 C1395 48, 1335 38, 1295 20 C1245 34, 1205 22, 1180 -5 Z"
        fill="#3895BA"
      />

      {/* Crimson silhouette ridge */}
      <path
        d="M-10 128 C210 74, 410 112, 620 96 C830 80, 1060 66, 1260 102 C1340 116, 1400 105, 1450 96 L1450 165 L-10 165 Z"
        fill="#B82019"
      />

      {/* Deep ocean-teal foreground wave seamlessly meeting page canvas (#0C3B57) */}
      <path
        d="M-10 132 C220 104, 430 144, 710 126 C980 108, 1215 138, 1450 118 L1450 165 L-10 165 Z"
        fill="#104F73"
      />
      <path
        d="M-10 133 C220 105, 430 145, 710 127 C980 109, 1215 139, 1450 119"
        fill="none"
        stroke="#7EC4DC"
        strokeOpacity="0.5"
        strokeWidth="1.5"
      />
      <path
        d="M-10 145 C280 128, 560 156, 860 140 C1120 126, 1310 148, 1450 136 L1450 165 L-10 165 Z"
        fill="#0C3B57"
      />
    </svg>
  );
}
