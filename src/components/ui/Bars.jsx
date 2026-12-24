// Four page edges rising and falling: this recitation is playing.
const Bars = () => (
  <span className="flex h-4 items-end gap-[3px]" aria-hidden="true">
    {[0.55, 1, 0.7, 0.9].map((h, i) => (
      <span key={i} className="bar w-[3px] bg-current" style={{ height: `${h * 100}%`, animationDelay: `${i * -0.35}s` }} />
    ))}
  </span>
);
export default Bars;
