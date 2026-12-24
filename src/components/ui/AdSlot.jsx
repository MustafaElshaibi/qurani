import { useEffect } from "react";

// AdSense hides the block itself when it has no ad to show.
const AdSlot = ({ slot }) => {
  useEffect(() => {
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      /* Blocked or already filled. */
    }
  }, []);
  return (
    <ins
      className="adsbygoogle mt-16 block"
      data-ad-client="ca-pub-4287607521320464"
      data-ad-slot={slot}
      data-ad-format="auto"
      data-full-width-responsive="true"
    />
  );
};
export default AdSlot;
