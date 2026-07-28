interface RobinhoodLogoProps {
  className?: string;
}

/** Robinhood Network logo badge — green feather icon + "robinhood" wordmark */
export function BaseLogo({ className }: RobinhoodLogoProps) {
  return (
    <svg
      viewBox="0 0 120 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Robinhood Network"
      role="img"
    >
      {/* Green circle badge */}
      <rect width="24" height="24" rx="4" fill="#00C805" />
      {/* Feather icon (simplified) */}
      <path
        d="M12 4 C12 4 7 9 7 14 C7 17 9 19 12 19 C14 19 17 17 17 14 C17 9 12 4 12 4 Z"
        fill="white"
        opacity="0.9"
      />
      <line x1="12" y1="19" x2="12" y2="14" stroke="#00C805" strokeWidth="1.5" />
      {/* Wordmark */}
      <text
        x="30"
        y="18"
        fill="currentColor"
        fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
        fontSize="14"
        fontWeight="700"
        letterSpacing="-0.3"
      >
        robinhood
      </text>
    </svg>
  );
}
