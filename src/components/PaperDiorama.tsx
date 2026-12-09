"use client";
/* eslint-disable @next/next/no-img-element -- static vector SVG layers bypass Next image optimization */

import { RangkongPerchMascot } from "@/components/LoginScene";

const BASE = "/images/dashboard";

/**
 * Panoramic paper-cut sunset-to-ocean header diorama sliced from Figma node 4:2.
 * Full-width ridges/waves/seam use uniform SVG slice scaling (zero stretch at any width),
 * while discrete scenic motifs (sun, starburst, flames, trees) stay locked to native pixel ratios.
 */
export function DashboardHeaderDiorama() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      style={{
        background:
          "linear-gradient(180deg, #FDF6E7 0%, #F7E8CC 58%, #EFD8B3 100%)",
      }}
    >
      {/* Subtle warm radial sun halo centered in header */}
      <div
        className="absolute left-1/2 top-[-28px] h-[270px] w-[270px] -translate-x-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(255,222,125,0.42) 0%, rgba(255,193,94,0.14) 55%, transparent 75%)",
        }}
      />

      {/* Top sky-blue paper clouds (uniform xMidYMin slice across any width) */}
      <div className="anim-cloud-slow absolute -inset-x-[1.5%] -top-1.5 h-[46px] xl:h-[52px]">
        <img
          src={`${BASE}/header-clouds.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>

      {/* Centered 1440x232 locked-ratio sky motifs (sun, starburst) pinned to header bottom */}
      <div className="absolute bottom-0 left-1/2 h-[232px] w-[1440px] -translate-x-1/2">
        <img
          src={`${BASE}/header-starburst.svg`}
          alt=""
          width={46}
          height={46}
          className="anim-sun absolute left-[544px] top-[34px] h-[46px] w-[46px]"
        />
        <img
          src={`${BASE}/header-sun-and-smoke.svg`}
          alt=""
          width={350}
          height={158}
          className="anim-sun absolute left-[508px] top-[6px] h-[158px] w-[350px]"
        />
      </div>

      {/* Back tangerine & vermilion peat hills (full-width uniform xMidYMin slice) */}
      <div className="absolute -inset-x-[1.5%] bottom-[21px] h-[103px]">
        <img
          src={`${BASE}/header-hills-back.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>

      {/* Centered locked-ratio animated peatland fire clusters behind front crimson ridge */}
      <div className="absolute bottom-0 left-1/2 h-[232px] w-[1440px] -translate-x-1/2">
        <img
          src={`${BASE}/header-flames.svg`}
          alt=""
          width={679}
          height={115}
          className="anim-flame-a absolute left-[470px] top-[44px] h-[115px] w-[679px]"
        />
      </div>

      {/* Front dark crimson peat ridge (full-width uniform xMidYMin slice) */}
      <div className="absolute -inset-x-[1.5%] bottom-[11px] h-[93px]">
        <img
          src={`${BASE}/header-ridge-front.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>

      {/* Centered locked-ratio botanical peat trees planted on the front ridge */}
      <div className="absolute bottom-0 left-1/2 h-[232px] w-[1440px] -translate-x-1/2">
        <img
          src={`${BASE}/header-tree-1.svg`}
          alt=""
          width={47}
          height={75}
          className="absolute left-[417px] top-[88px] h-[75px] w-[47px]"
        />
        <img
          src={`${BASE}/header-tree-2.svg`}
          alt=""
          width={32}
          height={56}
          className="absolute left-[610px] top-[102px] h-[56px] w-[32px]"
        />
        <img
          src={`${BASE}/header-tree-3.svg`}
          alt=""
          width={54}
          height={86}
          className="absolute left-[917px] top-[78px] h-[86px] w-[54px]"
        />
        <img
          src={`${BASE}/header-tree-4.svg`}
          alt=""
          width={41}
          height={65}
          className="absolute left-[1209px] top-[102px] h-[65px] w-[41px]"
        />
      </div>

      {/* Layered ocean-teal water waves (full-width uniform xMidYMin slice) */}
      <div className="anim-wave-a absolute -inset-x-[2%] bottom-0 h-[82px]">
        <img
          src={`${BASE}/header-waves.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>

      {/* Curved cream cotton-paper bottom seam meeting dashboard canvas (#FCF4E4) */}
      <div className="absolute -inset-x-[1.5%] -bottom-px aspect-[1472/43] min-h-[42px]">
        <img
          src={`${BASE}/header-paper-seam.svg`}
          alt=""
          className="h-full w-full"
        />
      </div>
    </div>
  );
}

/**
 * Full-width layered ocean-wave paper-cut footer with perched Rangkong Badak mascot,
 * sliced from Figma node 4:2. Mascot sits cleanly above caption on mobile and right-aligned on desktop.
 */
export function DashboardFooterDiorama() {
  return (
    <footer className="relative mt-10 w-full overflow-hidden pt-16 sm:mt-12 sm:pt-24">
      {/* Layered animated ocean waves + reeds + bottom crimson trim (zero-stretch uniform slices) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[196px] select-none sm:h-[180px]"
      >
        {/* Wave 1 (cerulean back wave + highlight edge) */}
        <div className="anim-wave-a absolute -inset-x-[2%] bottom-[-6px] h-[165px]">
          <img
            src={`${BASE}/footer-wave-1.svg`}
            alt=""
            className="h-full w-full"
          />
          <div className="absolute inset-x-0 top-0 aspect-[1472/25.2] min-h-[25px]">
            <img
              src={`${BASE}/footer-wave-1-edge.svg`}
              alt=""
              className="h-full w-full"
            />
          </div>
        </div>

        {/* Cream sedge reed tufts tucked behind middle wave (native aspect ratio) */}
        <div className="absolute bottom-[98px] left-1/2 w-[1440px] -translate-x-1/2">
          <img
            src={`${BASE}/footer-reeds.svg`}
            alt=""
            width={518}
            height={41}
            className="ml-[280px] h-[41px] w-[518px]"
          />
        </div>

        {/* Wave 2 (mid ocean wave + highlight edge) */}
        <div className="anim-wave-b absolute -inset-x-[2%] bottom-[-6px] h-[123px]">
          <img
            src={`${BASE}/footer-wave-2.svg`}
            alt=""
            className="h-full w-full"
          />
          <div className="absolute inset-x-0 top-0 aspect-[1472/23.1] min-h-[23px]">
            <img
              src={`${BASE}/footer-wave-2-edge.svg`}
              alt=""
              className="h-full w-full"
            />
          </div>
        </div>

        {/* Wave 3 (deepest ocean wave + highlight edge) */}
        <div className="anim-wave-c absolute -inset-x-[2%] bottom-[-6px] h-[78px]">
          <img
            src={`${BASE}/footer-wave-3.svg`}
            alt=""
            className="h-full w-full"
          />
          <div className="absolute inset-x-0 top-0 aspect-[1472/19.1] min-h-[19px]">
            <img
              src={`${BASE}/footer-wave-3-edge.svg`}
              alt=""
              className="h-full w-full"
            />
          </div>
        </div>

        {/* Bottom crimson trim */}
        <div className="absolute -inset-x-[1.5%] -bottom-1.5 h-[22px]">
          <img
            src={`${BASE}/footer-crimson-trim.svg`}
            alt=""
            className="h-full w-full"
          />
        </div>
      </div>

      {/* Foreground content: Rangkong Badak mascot + footer attribution */}
      <div className="relative z-10 mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-2 px-4 pb-7 sm:flex-row-reverse sm:items-end sm:px-6 lg:px-8">
        <div className="pointer-events-none shrink-0 sm:-mb-2 sm:mr-2">
          <RangkongPerchMascot className="w-[210px] sm:w-[238px] lg:w-[266px]" />
        </div>

        <p className="text-center text-[11.5px] font-bold leading-snug text-[#D8ECF4] sm:pb-1 sm:text-left sm:text-[12.5px]">
          PEATGUARD · Sistem Peringatan Dini Kebakaran Lahan Gambut · Kelompok 6
          Teknologi Informasi ITS
        </p>
      </div>
    </footer>
  );
}

/** @deprecated Kept as alias during transition; use DashboardHeaderDiorama */
export const PaperHorizonBanner = DashboardHeaderDiorama;
