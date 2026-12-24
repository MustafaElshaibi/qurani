import { useEffect, useState } from "react";
import { onToast } from "../../lib/toast";

const Toaster = () => {
  const [message, setMessage] = useState(null);
  useEffect(() => onToast((text) => setMessage({ text, id: Date.now() })), []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [message]);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-40 z-50 flex justify-center px-4 md:bottom-28">
      {message && <p key={message.id} className="rise rounded-full bg-ink px-5 py-3 text-sm text-ground">{message.text}</p>}
    </div>
  );
};
export default Toaster;
