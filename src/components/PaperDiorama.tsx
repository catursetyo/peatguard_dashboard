/**
 * Layered paper-cut landscape inspired by the reference diorama:
 * vermilion sunset sky, golden sun, sky-teal layered clouds,
 * terracotta ridges, and undulating deep ocean-blue waves.
 */

export function PaperCutBackdrop() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id="pg-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DE3522" />
          <stop offset="58%" stopColor="#F25C2A" />
          <stop offset="100%" stopColor="#FF8A3D" />
        </linearGradient>
        <linearGradient id="pg-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE17D" />
          <stop offset="100%" stopColor="#FFA933" />
        </linearGradient>
        <filter id="pg-shadow" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow
            dx="0"
            dy="8"
            stdDeviation="7"
            floodColor="#3A0A06"
            floodOpacity="0.34"
          />
        </filter>
        <filter id="pg-wave-shadow" x="-10%" y="-15%" width="120%" height="135%">
          <feDropShadow
            dx="0"
            dy="-6"
            stdDeviation="7"
            floodColor="#051D2C"
            floodOpacity="0.4"
          />
        </filter>
      </defs>

      {/* Sky paper base */}
      <rect width="1440" height="900" fill="url(#pg-sky)" />

      {/* Golden cut-paper sun */}
      <circle cx="720" cy="245" r="145" fill="url(#pg-sun)" filter="url(#pg-shadow)" />

      {/* Warm golden foreground cloud overlapping sun */}
      <path
        d="M500 345 C525 315, 570 315, 595 335 C630 295, 705 295, 740 328 C780 288, 860 282, 915 315 C955 292, 1020 295, 1060 322 C1005 338, 940 356, 875 352 C815 375, 750 370, 700 355 C640 375, 555 372, 500 345 Z"
        fill="#FFB33B"
        filter="url(#pg-shadow)"
      />

      {/* Top left layered teal clouds */}
      <g filter="url(#pg-shadow)">
        <path
          d="M-20 -10 L560 -10 C530 35, 470 55, 415 48 C385 88, 305 102, 245 80 C195 125, 105 128, 50 96 L-20 112 Z"
          fill="#1B6B93"
        />
        <path
          d="M-20 -10 L420 -10 C395 45, 320 68, 255 56 C215 108, 125 125, 55 105 L-20 135 Z"
          fill="#104F73"
        />
      </g>

      {/* Top right layered sky-blue clouds */}
      <g filter="url(#pg-shadow)">
        <path
          d="M840 -10 L1460 -10 L1460 155 C1390 165, 1320 148, 1275 118 C1210 145, 1125 136, 1075 98 C1015 115, 935 102, 885 68 C850 56, 835 28, 840 -10 Z"
          fill="#1B6B93"
        />
        <path
          d="M950 -10 L1460 -10 L1460 115 C1405 130, 1340 118, 1295 85 C1240 110, 1155 102, 1110 68 C1050 85, 985 65, 950 -10 Z"
          fill="#3895BA"
        />
      </g>

      {/* Distant crimson/vermilion mountain ridges */}
      <path
        d="M-20 490 C140 370, 290 380, 445 455 C590 365, 745 360, 885 450 C1040 355, 1220 350, 1460 440 L1460 680 L-20 680 Z"
        fill="#D63120"
        filter="url(#pg-shadow)"
      />
      <path
        d="M-20 550 C120 435, 255 465, 390 520 C540 435, 680 455, 830 535 C985 425, 1190 420, 1460 515 L1460 720 L-20 720 Z"
        fill="#B82019"
        filter="url(#pg-shadow)"
      />

      {/* Undulating deep ocean-blue paper waves */}
      <g filter="url(#pg-wave-shadow)">
        <path
          d="M-20 620 C160 555, 345 645, 530 625 C720 605, 890 525, 1095 570 C1245 602, 1355 565, 1460 545 L1460 920 L-20 920 Z"
          fill="#1B6B93"
        />
        <path
          d="M-20 622 C160 557, 345 647, 530 627 C720 607, 890 527, 1095 572 C1245 604, 1355 567, 1460 547"
          fill="none"
          stroke="#7EC4DC"
          strokeOpacity="0.6"
          strokeWidth="2"
        />
      </g>

      <g filter="url(#pg-wave-shadow)">
        <path
          d="M-20 705 C195 650, 390 745, 620 715 C845 685, 1035 615, 1265 675 C1355 698, 1415 685, 1460 672 L1460 920 L-20 920 Z"
          fill="#104F73"
        />
        <path
          d="M-20 707 C195 652, 390 747, 620 717 C845 687, 1035 617, 1265 677 C1355 700, 1415 687, 1460 674"
          fill="none"
          stroke="#7EC4DC"
          strokeOpacity="0.45"
          strokeWidth="1.75"
        />
      </g>

      <g filter="url(#pg-wave-shadow)">
        <path
          d="M-20 795 C230 745, 465 845, 735 805 C965 770, 1185 730, 1460 795 L1460 920 L-20 920 Z"
          fill="#0C3B57"
        />
        <path
          d="M-20 797 C230 747, 465 847, 735 807 C965 772, 1185 732, 1460 797"
          fill="none"
          stroke="#7EC4DC"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
      </g>
    </svg>
  );
}

/**
 * Compact sunset-to-ocean paper-cut header horizon for the dashboard top bar.
 */
export function PaperHorizonBanner() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 160"
      preserveAspectRatio="none"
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
