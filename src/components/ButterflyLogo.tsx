import React from 'react';

interface ButterflyLogoProps {
  className?: string;
  size?: number;
  animated?: boolean;
  living?: boolean;
}

export const ButterflyLogo: React.FC<ButterflyLogoProps> = ({
  className = '',
  size = 36,
  animated = false,
  living = false,
}) => {
  const rootAnim = living
    ? 'animate-butterfly-living'
    : animated
      ? 'animate-butterfly-arrive'
      : '';
  const leftWingAnim = living
    ? 'animate-wing-living-left'
    : animated
      ? 'animate-wing-left'
      : undefined;
  const rightWingAnim = living
    ? 'animate-wing-living-right'
    : animated
      ? 'animate-wing-right'
      : undefined;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${rootAnim} ${className}`.trim()}
      aria-hidden="true"
    >
      {/* Left wing pair */}
      <g className={leftWingAnim}>
        <path
          d="M30.5 31C24.5 18 10 14.5 8 26.5C6.5 36.5 18.5 40.5 29.5 34.5Z"
          fill="#C88D6F"
          fillOpacity="0.76"
          stroke="#4B3832"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M29.8 35.5C19 37.5 10.5 48 18 53C24.5 57.2 29.5 47 30.8 38.5Z"
          fill="#C49BB0"
          fillOpacity="0.82"
          stroke="#4B3832"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M27.5 31.5C21.5 26 15.5 25.5 12.5 28"
          stroke="#FAF7F2"
          strokeOpacity="0.78"
          strokeWidth="1"
          strokeLinecap="round"
        />
      </g>

      {/* Right wing pair */}
      <g className={rightWingAnim}>
        <path
          d="M33.5 31C39.5 18 54 14.5 56 26.5C57.5 36.5 45.5 40.5 34.5 34.5Z"
          fill="#C88D6F"
          fillOpacity="0.76"
          stroke="#4B3832"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M34.2 35.5C45 37.5 53.5 48 46 53C39.5 57.2 34.5 47 33.2 38.5Z"
          fill="#C49BB0"
          fillOpacity="0.82"
          stroke="#4B3832"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M36.5 31.5C42.5 26 48.5 25.5 51.5 28"
          stroke="#FAF7F2"
          strokeOpacity="0.78"
          strokeWidth="1"
          strokeLinecap="round"
        />
      </g>

      {/* Body & antennae */}
      <rect x="31" y="25" width="2" height="17" rx="1" fill="#4B3832" />
      <path
        d="M31.5 25C30 19.5 27.5 16.5 25 16"
        stroke="#4B3832"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M32.5 25C34 19.5 36.5 16.5 39 16"
        stroke="#4B3832"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <circle cx="25" cy="16" r="1.1" fill="#B87962" />
      <circle cx="39" cy="16" r="1.1" fill="#B87962" />
    </svg>
  );
};
