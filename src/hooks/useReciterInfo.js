import { useEffect, useState } from "react";
import { getStoredInfo } from "../services/reciterInfo";

export const useStoredInfo = (reciterId, enabled = true) => {
  const [state, setState] = useState({ id: null, info: null });
  useEffect(() => {
    if (!enabled || !reciterId) return;
    let live = true;
    getStoredInfo(reciterId).then((info) => live && setState({ id: reciterId, info }));
    return () => {
      live = false;
    };
  }, [reciterId, enabled]);
  return state.id === reciterId ? state.info : null;
};
