import { useT } from "../../i18n/useT";
import { Button } from "./Button";

export const Message = ({ title, children, action }) => (
  <div className="py-14 text-center">
    {title && <h1 className="font-display text-2xl font-semibold">{title}</h1>}
    {children && <p className="mx-auto mt-2 max-w-md text-muted">{children}</p>}
    {action && <div className="mt-5 flex justify-center">{action}</div>}
  </div>
);

export const LoadError = ({ message, onRetry }) => {
  const { t } = useT();
  return <Message action={<Button onClick={onRetry}>{t("retry")}</Button>}>{message ?? t("dataError")}</Message>;
};

export const SkeletonRows = ({ count = 8, className = "h-16" }) => {
  const { t } = useT();
  return (
    <div role="status" aria-label={t("loading")} className="space-y-2">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`skeleton ${className}`} />
      ))}
    </div>
  );
};
