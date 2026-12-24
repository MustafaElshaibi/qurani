// The mushaf's eight-pointed star, repeated into a frame. It turns only while the recitation plays.
const STEPS = [0, 11.25, 22.5, 33.75];

const StarRing = ({ turning, children }) => (
  <div className="relative grid place-items-center">
    <svg
      viewBox="0 0 200 200"
      className="star-ring absolute size-[132%] text-gold"
      style={{ animationPlayState: turning ? "running" : "paused" }}
      fill="none"
      stroke="currentColor"
      strokeWidth="0.7"
      aria-hidden="true"
    >
      {STEPS.map((a) => (
        <g key={a} opacity={a % 22.5 ? 0.4 : 0.9}>
          <rect x="32" y="32" width="136" height="136" transform={`rotate(${a} 100 100)`} />
          <rect x="32" y="32" width="136" height="136" transform={`rotate(${a + 45} 100 100)`} />
        </g>
      ))}
    </svg>
    <span className="relative">{children}</span>
  </div>
);
export default StarRing;
