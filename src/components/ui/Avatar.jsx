import { useEffect, useRef, useState } from "react";
import { useStoredInfo } from "../../hooks/useReciterInfo";

const initial = (name = "") => name.trim().replace(/^(ال|al[- ])/i, "").charAt(0).toUpperCase();

// Reciter photo, or the first letter of the name when there is none.
// Photos are only looked up once the avatar comes near the screen.
const Avatar = ({ reciter, src, className = "size-12 text-lg" }) => {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  const [broken, setBroken] = useState(null);
  const info = useStoredInfo(reciter.id, near && src === undefined);
  const url = src ?? info?.img;

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "300px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return (
    <span
      ref={ref}
      className={`relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-sunken font-display font-semibold text-teal ${className}`}
    >
      <span aria-hidden="true">{initial(reciter.name)}</span>
      {url && url !== broken && (
        <img
          src={url}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setBroken(url)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </span>
  );
};
export default Avatar;
