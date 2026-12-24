import { useMemo } from "react";
import { useSelector } from "react-redux";
import { strings } from "./strings";

const formats = {
  eng: new Intl.NumberFormat("en"),
  ar: new Intl.NumberFormat("ar-u-nu-arab"),
};

export const useT = () => {
  const lang = useSelector((s) => s.settings.lang);
  return useMemo(() => {
    const num = (n) => formats[lang].format(n);
    const t = (key, values) => {
      const text = strings[key]?.[lang === "ar" ? 1 : 0] ?? key;
      if (!values) return text;
      return text.replace(/\{(\w+)\}/g, (_, k) => (typeof values[k] === "number" ? num(values[k]) : (values[k] ?? "")));
    };
    // Clock digits follow the language too: 1:05 / ١:٠٥
    const digits = (s) => (lang === "ar" ? s.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]) : s);
    return { t, num, digits, lang, isArabic: lang === "ar" };
  }, [lang]);
};
