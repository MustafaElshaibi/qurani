import { useState } from "react";
import { useReciterProfiles } from "../../hooks/useQuran";

const initial = (name = "") => name.trim().replace(/^(ال|شيخ |al[- ]|shaik |sheikh )/i, "").charAt(0).toUpperCase();

// Inks for reciters without a photo, picked by id so that each one keeps its own.
const INKS = ["#0f3a68", "#0b5563", "#1f5b45", "#6d2c1b", "#3a3270", "#7a4a06"];

// The star that closes a verse in a printed mushaf, holding the first letter of the name.
const Star = ({ id, letter }) => (
  <svg viewBox="0 0 48 48" className="absolute inset-0 size-full" aria-hidden="true">
    <rect width="48" height="48" fill={INKS[Number(id) % INKS.length] ?? INKS[0]} />
    <g fill="none" stroke="#ffc64d" strokeOpacity="0.55">
      <rect x="9.5" y="9.5" width="29" height="29" />
      <rect x="9.5" y="9.5" width="29" height="29" transform="rotate(45 24 24)" />
      <circle cx="24" cy="24" r="22" strokeOpacity="0.25" />
    </g>
    <text x="24" y="25" textAnchor="middle" dominantBaseline="central" fontSize="17" fill="#ffffff" className="font-display font-semibold">
      {letter}
    </text>
  </svg>
);

// A photo of the reciter, or the star when there is none. `src` shows a given picture instead.
const Avatar = ({ reciter, src, className = "size-12 text-lg" }) => {
  const profile = useReciterProfiles()[reciter.id];
  const [broken, setBroken] = useState(null);
  const url = src === undefined ? profile?.photo : src;
  return (
    <span className={`relative inline-grid shrink-0 overflow-hidden rounded-full bg-sunken ${className}`}>
      <Star id={reciter.id} letter={initial(reciter.name)} />
      {url && url !== broken && (
        <img
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setBroken(url)}
          style={src === undefined ? { objectPosition: profile.photo_focus } : undefined}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </span>
  );
};
export default Avatar;
