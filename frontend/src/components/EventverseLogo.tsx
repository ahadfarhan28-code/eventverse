export const EventverseLogo = () => (
  <svg viewBox="0 0 480 80" width="300" height="64" xmlns="http://www.w3.org/2000/svg">

    {/* Icon box — solid purple like mobile, no dark bg, no border */}
    <rect x="4" y="4" width="72" height="72" rx="16" fill="#7c3aed" />

    {/* Drop shadow effect */}
    <rect x="7" y="7" width="72" height="72" rx="16" fill="#5b21b6" opacity="0.3" />
    <rect x="4" y="4" width="72" height="72" rx="16" fill="#7c3aed" />

    {/* "V" text — matches mobile fontWeight 900 */}
    <text
      x="40"
      y="56"
      fontFamily="Arial Black, Arial"
      fontSize="46"
      fontWeight="900"
      fill="#ffffff"
      textAnchor="middle"
      letterSpacing="-2"
    >V</text>

    {/* Separator line — same as before */}
    <line x1="92" y1="8" x2="92" y2="72" stroke="#e5e7eb" strokeWidth="1" opacity="0.4" />

    {/* "Event" white + "verse" purple — matches mobile exactly */}
    <text x="108" y="46" fontFamily="Arial" fontSize="38" fontWeight="800" letterSpacing="0.5">
      <tspan fill="#ffffff">Event</tspan><tspan fill="#7c3aed">verse</tspan>
    </text>

    {/* Tagline — matches mobile "Event Services Provider" */}
    <text
      x="109"
      y="63"
      fontFamily="Arial"
      fontSize="11"
      fontWeight="600"
      fill="rgba(255,255,255,0.55)"
      letterSpacing="2"
    >EVENT SERVICES PROVIDER</text>

  </svg>
);