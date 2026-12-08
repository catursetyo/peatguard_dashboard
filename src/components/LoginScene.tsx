"use client";
/* eslint-disable @next/next/no-img-element -- static vector SVG layers bypass Next image optimization */

/**
 * Animated paper-cut peatland diorama and perched Rangkong Badak mascot,
 * sliced directly from Figma node 1:2 using local downloaded SVG assets.
 */

const BASE = "/images/login";

/**
 * Full-canvas desktop diorama (left landscape + organic right cream sheet overlay).
 * Coordinates map 1:1 to the 1440x900 Figma canvas so all paper layers stay locked.
 */
export function DesktopPaperScene() {
  return (
    <div
      aria-hidden="true"
      style={{ containerType: "size" }}
      className="pointer-events-none absolute inset-0 hidden overflow-hidden select-none lg:block"
    >
      {/* Mathematically locked 1440:900 cover stage so zero layers stretch on any desktop aspect ratio */}
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{
          width: "max(100cqw, calc(100cqh * 1440 / 900))",
          height: "max(100cqh, calc(100cqw * 900 / 1440))",
        }}
      >
        {/* Cream sky base + subtle halo */}
        <img
          src={`${BASE}/cream-base.svg`}
          alt=""
          className="absolute inset-0 h-full w-full"
        />

      {/* Sun, radial starburst, and curling peat smoke */}
      <div className="anim-sun absolute inset-[15.78%_52.64%_42%_8.47%]">
        <img
          src={`${BASE}/sun-and-smoke.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>

      {/* Top layered sky-blue clouds */}
      <div className="anim-cloud-slow absolute inset-[-1.11%_75.35%_88.7%_-1.39%]">
        <img
          src={`${BASE}/cloud-top-left.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>
      <div className="anim-cloud-slower absolute inset-[-1.11%_39.93%_88.05%_36.43%]">
        <img
          src={`${BASE}/cloud-top-center.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>

      {/* Back tangerine & vermilion peat hills */}
      <div className="absolute inset-[45.58%_38.89%_15.56%_-1.39%]">
        <img
          src={`${BASE}/peat-hills-back.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>

      {/* 3 Animated peatland fire clusters + floating embers (tucked behind front ridge) */}
      <div className="anim-flame-a absolute inset-[44%_76.89%_29.67%_12%]">
        <img src={`${BASE}/fire-main.svg`} alt="" className="h-full w-full" />
      </div>
      <div className="anim-flame-b absolute inset-[48%_56.65%_29%_34.46%]">
        <img
          src={`${BASE}/fire-secondary.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>
      <div className="anim-flame-c absolute inset-[56%_90.19%_26.22%_3.24%]">
        <img src={`${BASE}/fire-left.svg`} alt="" className="h-full w-full" />
      </div>
      <div className="anim-embers absolute inset-[18.44%_57.25%_46%_6.98%]">
        <img
          src={`${BASE}/floating-embers.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>

      {/* Foreground dark crimson peat ridge */}
      <div className="absolute inset-[63.44%_38.89%_11.11%_-1.39%]">
        <img
          src={`${BASE}/peat-ridge-front.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>

      {/* Botanical peat trees & sunburst shrub */}
      <div className="absolute inset-[46.44%_64.17%_31.11%_28.06%]">
        <img src={`${BASE}/tree-red.svg`} alt="" className="h-full w-full" />
      </div>
      <div className="absolute inset-[42.22%_83.75%_21.56%_5.69%]">
        <img
          src={`${BASE}/tree-pine-left.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>
      <div className="absolute inset-[46.67%_50%_24%_41.11%]">
        <img
          src={`${BASE}/tree-pine-right.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>
      <div className="absolute inset-[54.22%_71.11%_32%_23.33%]">
        <img
          src={`${BASE}/tree-pine-small.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>
      <div className="absolute inset-[66.22%_93.75%_26.22%_1.53%]">
        <img src={`${BASE}/shrub-left.svg`} alt="" className="h-full w-full" />
      </div>

      {/* Undulating peat water waves + cream sedge tufts */}
      <div className="anim-wave-a absolute inset-[68.54%_38.89%_-2.22%_-1.39%]">
        <img src={`${BASE}/wave-1.svg`} alt="" className="h-full w-full" />
      </div>
      <div className="absolute inset-[72.67%_60.56%_20.89%_32.92%]">
        <img src={`${BASE}/reed-1a.svg`} alt="" className="h-full w-full" />
      </div>
      <div className="absolute inset-[73.33%_61.11%_20.89%_33.47%]">
        <img src={`${BASE}/reed-1b.svg`} alt="" className="h-full w-full" />
      </div>

      <div className="anim-wave-b absolute inset-[77.56%_38.89%_-2.22%_-1.39%]">
        <img src={`${BASE}/wave-2.svg`} alt="" className="h-full w-full" />
      </div>
      <div className="absolute inset-[83.56%_81.81%_10.44%_11.25%]">
        <img src={`${BASE}/reed-2a.svg`} alt="" className="h-full w-full" />
      </div>
      <div className="absolute inset-[84.22%_82.36%_10.44%_11.94%]">
        <img src={`${BASE}/reed-2b.svg`} alt="" className="h-full w-full" />
      </div>

      <div className="anim-wave-c absolute inset-[88.32%_38.89%_-2.22%_-1.39%]">
        <img src={`${BASE}/wave-3.svg`} alt="" className="h-full w-full" />
      </div>
      <div className="absolute inset-[96.77%_38.89%_-1.11%_-1.39%]">
        <img
          src={`${BASE}/wave-red-trim.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>

      {/* Organic curved double-layered right cream paper sheet + top-right cloud + bottom-right pine */}
      <div className="absolute inset-[-1.11%_-3.86%_-3.22%_51.73%]">
        <img
          src={`${BASE}/right-paper-sheet.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>
      </div>
    </div>
  );
}

/**
 * Compact responsive paper-cut diorama header for mobile & tablet (< 1024px).
 * Every hero illustration keeps its exact native SVG aspect ratio (zero stretching at any width),
 * while landscape ridges and waves use uniform slice scaling across the full width.
 */
export function MobilePaperBanner() {
  return (
    <div
      aria-hidden="true"
      className="relative h-48 w-full overflow-hidden bg-[radial-gradient(circle_at_50%_38%,#FCF4E4_0%,#F6E7CC_58%,#EED9B7_100%)] select-none sm:h-56 md:h-64 lg:hidden"
    >
      {/* Sun, radial starburst, and curling smoke (locked to exact 561:380 ratio) */}
      <div className="anim-sun absolute left-1/2 top-[5%] aspect-[561/380] h-[68%] -translate-x-[53%]">
        <img
          src={`${BASE}/sun-and-smoke.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>

      {/* Top layered sky-blue clouds (exact native ratios, anchored to corners) */}
      <div className="anim-cloud-slow absolute -left-2 -top-1 aspect-[376/113] h-[23%]">
        <img
          src={`${BASE}/cloud-top-left.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>
      <div className="anim-cloud-slower absolute -right-2 -top-1 aspect-[341/118] h-[24%]">
        <img
          src={`${BASE}/cloud-top-center.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>

      {/* Back tangerine & vermilion peat hills (uniform xMidYMin slice across width) */}
      <div className="absolute inset-x-[-2%] bottom-[8%] h-[46%]">
        <img
          src={`${BASE}/peat-hills-back.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>

      {/* 3 Animated peatland fire clusters + rising embers (exact native ratios) */}
      <div className="anim-flame-c absolute bottom-[16%] left-[3%] aspect-[95/160] h-[34%]">
        <img src={`${BASE}/fire-left.svg`} alt="" className="h-full w-full" />
      </div>
      <div className="anim-flame-a absolute bottom-[19%] left-[21%] aspect-[160/237] h-[48%] sm:left-[26%]">
        <img src={`${BASE}/fire-main.svg`} alt="" className="h-full w-full" />
      </div>
      <div className="anim-flame-b absolute bottom-[18%] right-[18%] aspect-[128/207] h-[44%] sm:right-[25%]">
        <img
          src={`${BASE}/fire-secondary.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>
      <div className="anim-embers absolute left-1/2 top-[14%] aspect-[515/320] h-[56%] -translate-x-1/2">
        <img
          src={`${BASE}/floating-embers.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>

      {/* Foreground dark crimson peat ridge */}
      <div className="absolute inset-x-[-2%] bottom-[6%] h-[30%]">
        <img
          src={`${BASE}/peat-ridge-front.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>

      {/* Botanical peat trees (strictly native aspect ratios — never squashed) */}
      <div className="absolute bottom-[13%] left-[9%] aspect-[153/326] h-[58%] sm:left-[15%]">
        <img
          src={`${BASE}/tree-pine-left.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>
      <div className="absolute bottom-[21%] left-1/2 aspect-[112/202] h-[38%] -translate-x-1/2">
        <img src={`${BASE}/tree-red.svg`} alt="" className="h-full w-full" />
      </div>
      <div className="absolute bottom-[14%] right-[9%] aspect-[128/264] h-[52%] sm:right-[15%]">
        <img
          src={`${BASE}/tree-pine-right.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>

      {/* Undulating peat water waves (uniform xMidYMin slice across width) */}
      <div className="anim-wave-a absolute inset-x-[-4%] bottom-0 h-[35%]">
        <img src={`${BASE}/wave-1.svg`} alt="" className="h-full w-full" />
      </div>
      <div className="anim-wave-b absolute inset-x-[-4%] bottom-0 h-[25%]">
        <img src={`${BASE}/wave-2.svg`} alt="" className="h-full w-full" />
      </div>

      {/* Organic curved cream cardstock bottom seam (uniform xMidYMax slice — never distorted) */}
      <svg
        viewBox="0 0 1024 64"
        preserveAspectRatio="xMidYMax slice"
        className="pointer-events-none absolute -bottom-px left-0 h-7 w-full sm:h-8"
      >
        <path
          d="M0 30 C240 4, 512 52, 792 22 C890 12, 962 18, 1024 26 L1024 64 L0 64 Z"
          fill="#E8CFA8"
        />
        <path
          d="M0 39 C252 14, 524 60, 800 30 C896 20, 966 26, 1024 34 L1024 64 L0 64 Z"
          fill="#FBF2E1"
        />
      </svg>
    </div>
  );
}

/**
 * Self-contained articulated Rangkong Badak mascot + curved perch.
 * Exact local percentages derived from Figma 1:275 + 1:266 (bounding box 460x315 at origin x=918, y=618).
 */
export function RangkongPerchMascot({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative aspect-[460/315] select-none ${className}`}
    >
      {/* Tail behind branch (gentle counterbalance sway pivoted behind perch) */}
      <img
        src={`${BASE}/rangkong-tail.svg`}
        alt=""
        className="anim-rangkong-tail absolute"
        style={{ left: "40.13%", top: "70.18%", width: "11.49%", height: "30.46%" }}
      />

      {/* Cohesive upper bird assembly pivoted at the ankles so head/neck/beak/body never detach */}
      <div className="anim-rangkong-body absolute inset-0">
        {/* Body & neck */}
        <img
          src={`${BASE}/rangkong-body.svg`}
          alt=""
          className="absolute"
          style={{ left: "31.59%", top: "15.98%", width: "21.35%", height: "58.69%" }}
        />

        {/* 4 Layered wing feathers (subtle breathing follow-through from shoulder joint) */}
        <div className="anim-rangkong-wing absolute inset-0">
          <img
            src={`${BASE}/rangkong-wing-1.svg`}
            alt=""
            className="absolute"
            style={{ left: "41.17%", top: "50.75%", width: "12.37%", height: "28.37%" }}
          />
          <img
            src={`${BASE}/rangkong-wing-2.svg`}
            alt=""
            className="absolute"
            style={{ left: "39.32%", top: "43.38%", width: "14.12%", height: "25.0%" }}
          />
          <img
            src={`${BASE}/rangkong-wing-3.svg`}
            alt=""
            className="absolute"
            style={{ left: "38.29%", top: "38.27%", width: "14.4%", height: "18.86%" }}
          />
          <img
            src={`${BASE}/rangkong-wing-4.svg`}
            alt=""
            className="absolute"
            style={{ left: "39.66%", top: "37.38%", width: "10.36%", height: "10.03%" }}
          />
        </div>

        {/* Head, ivory beak, and flame casque locked seamlessly to neck silhouette */}
        <img
          src={`${BASE}/rangkong-beak.svg`}
          alt=""
          className="absolute"
          style={{ left: "11.74%", top: "19.95%", width: "24.67%", height: "14.14%" }}
        />
        <img
          src={`${BASE}/rangkong-casque.svg`}
          alt=""
          className="absolute"
          style={{ left: "19.63%", top: "1.58%", width: "19.69%", height: "21.94%" }}
        />
        <img
          src={`${BASE}/rangkong-head.svg`}
          alt=""
          className="absolute"
          style={{ left: "34.84%", top: "16.07%", width: "12.27%", height: "15.97%" }}
        />
      </div>

      {/* Curved peatland branch & leaves (sits right across tail/feet line like Figma) */}
      <img
        src={`${BASE}/perch.svg`}
        alt=""
        className="absolute"
        style={{ left: "1.32%", top: "57.47%", width: "93.94%", height: "40.11%" }}
      />

      {/* Feet gripping top of branch */}
      <img
        src={`${BASE}/rangkong-foot-l.svg`}
        alt=""
        className="absolute"
        style={{ left: "35.15%", top: "65.9%", width: "4.11%", height: "7.84%" }}
      />
      <img
        src={`${BASE}/rangkong-foot-r.svg`}
        alt=""
        className="absolute"
        style={{ left: "41.23%", top: "68.9%", width: "3.77%", height: "7.24%" }}
      />
    </div>
  );
}
