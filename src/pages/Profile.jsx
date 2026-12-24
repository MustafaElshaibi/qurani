import { useState } from "react";
import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import Avatar from "../components/ui/Avatar";
import { Button } from "../components/ui/Button";
import PageHead from "../components/ui/PageHead";
import { useSeo } from "../hooks/useSeo";
import { useT } from "../i18n/useT";
import { toast } from "../lib/toast";
import { signOut } from "../store/accountSync";
import { selectLibraries } from "../store/librarySlice";
import { AccountLoading } from "./Account";
import { Link } from "../components/ui/Link";

const Profile = () => {
  const { t, lang, num } = useT();
  const { user, ready } = useSelector((s) => s.auth);
  const libraries = useSelector(selectLibraries);
  const [leaving, setLeaving] = useState(false);
  useSeo({ title: t("account"), noindex: true });

  if (!ready) return <AccountLoading />;
  if (!user) return <Navigate to="/login" replace />;

  const joined = user.createdAt && new Intl.DateTimeFormat(lang === "ar" ? "ar-u-ca-gregory-nu-arab" : "en", { dateStyle: "long" }).format(new Date(user.createdAt));
  const rows = [
    [t("email"), <span dir="ltr">{user.email}</span>],
    [t("joined"), joined],
    [t("savedCount"), <Link to="/library/favorites" className="text-accent hover:underline">{num(libraries[0].items.length)}</Link>],
    [t("libraryCount"), num(libraries.length - 1)],
  ].filter(([, value]) => value);

  const leave = async () => {
    setLeaving(true);
    if (!(await signOut())) toast(t("signOutFailed"));
    setLeaving(false);
  };

  return (
    <div className="shell">
      <div className="mx-auto max-w-2xl">
        <PageHead title={t("account")} />
        <div className="flex items-center gap-4 pb-6">
          <Avatar reciter={{ id: "me", name: user.displayName || user.email || "?" }} src={user.photoURL ?? null} className="size-20 text-3xl" />
          <div>
            <p className="font-display text-2xl font-semibold">{user.displayName || user.email}</p>
            <p className="text-sm text-muted">{t(user.emailVerified ? "emailVerified" : "emailUnverified")}</p>
          </div>
        </div>
        <dl className="border-t border-line">
          {rows.map(([label, value]) => (
            <div key={label} className="flex min-h-14 items-center justify-between gap-6 border-b border-line">
              <dt className="text-muted">{label}</dt>
              <dd className="min-w-0 truncate font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <Button look="quiet" disabled={leaving} onClick={leave} className="mt-8">
          {t("signOut")}
        </Button>
      </div>
    </div>
  );
};
export default Profile;
