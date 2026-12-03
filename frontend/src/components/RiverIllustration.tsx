/**
 * Decorative hero art. Light theme: sun over the river. Midnight theme: moon and
 * stars over a dark river. Same shapes, coloured by the theme tokens.
 */
export function RiverIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 480 360" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="night-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1530" />
          <stop offset="1" stopColor="#123445" />
        </linearGradient>
      </defs>
      <rect width="480" height="360" className="fill-brand dark:fill-[url(#night-sky)]" />

      {/* Stars, midnight only. */}
      <g className="hidden fill-[#e9edf5] dark:inline">
        {[
          [40, 40, 1.6], [96, 88, 1.1], [150, 30, 1.4], [210, 70, 1], [250, 24, 1.5],
          [120, 140, 1], [440, 40, 1.3], [450, 150, 1], [60, 120, 1.2], [190, 120, 1.4]
        ].map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} className="motion-safe:animate-[twinkle_3s_ease-in-out_infinite_alternate]" style={{ animationDelay: `${(x * 7) % 3000}ms` }} />
        ))}
      </g>

      <circle cx="330" cy="120" r="120" className="fill-sun opacity-[0.14] dark:fill-[#f5e6b8] dark:opacity-[0.07]" />
      <circle cx="330" cy="120" r="62" className="fill-sun dark:fill-[#f5e6b8]" />
      {/* Moon shadow turns the disc into a crescent at night. */}
      <circle cx="352" cy="104" r="54" className="hidden fill-[#0d1a35] dark:inline" />

      <g className="motion-safe:animate-[drift_9s_ease-in-out_infinite_alternate]">
        <path d="M-20 215c60-34 120-34 180 0s120 34 180 0 120-34 180 0v160H-20z" className="fill-brand-hover opacity-90 dark:fill-[#145a63] dark:opacity-100" />
      </g>
      <path d="M-20 252c60-30 120-30 180 0s120 30 180 0 120-30 180 0v130H-20z" className="fill-brand-soft opacity-35 dark:fill-[#4fc3c0] dark:opacity-25" />
      <path d="M-20 290c60-26 120-26 180 0s120 26 180 0 120-26 180 0v90H-20z" className="fill-canvas opacity-[0.92] dark:opacity-100" />

      {/* Birds by day; moonlight glints on the water at night. */}
      <g className="stroke-on-brand dark:hidden" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.55">
        <path d="M60 180c14-8 28-8 42 0" />
        <path d="M120 160c14-8 28-8 42 0" />
        <path d="M400 200c14-8 28-8 42 0" />
      </g>
      <g className="hidden stroke-[#f5e6b8] dark:inline" strokeWidth="2.5" strokeLinecap="round" opacity="0.6">
        <path d="M300 236h40M314 248h22M296 262h30" />
      </g>
    </svg>
  );
}
