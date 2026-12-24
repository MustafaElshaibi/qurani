import { useMemo } from "react";
import { useSelector } from "react-redux";
import { dayOf, khatmaToday } from "../lib/study";

// The reading plan with what today asks for, or null when there is none.
export const useKhatma = () => {
  const { khatma, days } = useSelector((s) => s.study);
  const today = dayOf();
  return useMemo(() => khatma && { ...khatma, ...khatmaToday(khatma, days[today] ?? 0, today) }, [khatma, days, today]);
};
