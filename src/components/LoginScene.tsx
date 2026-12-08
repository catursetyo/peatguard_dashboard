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
      className="pointer-events-none absolute inset-0 hidden overflow-hidden select-none lg:block"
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
  );
}

/**
 * Compact responsive paper-cut diorama header for mobile & tablet (< 1024px).
 */
export function MobilePaperBanner() {
  return (
    <div
      aria-hidden="true"
      className="relative h-48 w-full overflow-hidden bg-[#F6E7CC] select-none sm:h-60 md:h-68 lg:hidden"
    >
      {/* Left diorama stage scaled cleanly to fill 100% edge-to-edge on all mobile/tablet widths */}
      <div className="absolute inset-y-0 left-0 w-[172%]">
        <img
          src={`${BASE}/cream-base.svg`}
          alt=""
          className="absolute inset-0 h-full w-full"
        />
        <div className="anim-sun absolute inset-[12%_52.64%_42%_8.47%]">
          <img
            src={`${BASE}/sun-and-smoke.svg`}
            alt=""
            className="h-full w-full"
          />
        </div>
        <div className="anim-cloud-slow absolute inset-[-2%_75.35%_86%_-1.39%]">
          <img
            src={`${BASE}/cloud-top-left.svg`}
            alt=""
            className="h-full w-full"
          />
        </div>
        <div className="anim-cloud-slower absolute inset-[-2%_39.93%_85%_36.43%]">
          <img
            src={`${BASE}/cloud-top-center.svg`}
            alt=""
            className="h-full w-full"
          />
        </div>
        <div className="absolute inset-[45.58%_38.89%_15.56%_-1.39%]">
          <img
            src={`${BASE}/peat-hills-back.svg`}
            alt=""
            className="h-full w-full"
          />
        </div>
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
        <div className="absolute inset-[63.44%_38.89%_11.11%_-1.39%]">
          <img
            src={`${BASE}/peat-ridge-front.svg`}
            alt=""
            className="h-full w-full"
          />
        </div>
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
        <div className="anim-wave-a absolute inset-[68.54%_38.89%_-2.22%_-1.39%]">
          <img src={`${BASE}/wave-1.svg`} alt="" className="h-full w-full" />
        </div>
        <div className="anim-wave-b absolute inset-[77.56%_38.89%_-2.22%_-1.39%]">
          <img src={`${BASE}/wave-2.svg`} alt="" className="h-full w-full" />
        </div>
      </div>

      {/* Organic curved cream cardstock bottom seam meeting the mobile form panel */}
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -bottom-px left-0 h-8 w-full sm:h-10"
      >
        <path
          d="M0 58 C340 6, 720 96, 1120 42 C1260 22, 1360 32, 1440 48 L1440 120 L0 120 Z"
          fill="#E8CFA8"
        />
        <path
          d="M0 74 C360 22, 740 108, 1130 56 C1265 38, 1365 48, 1440 62 L1440 120 L0 120 Z"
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
