import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { FcGoogle } from "react-icons/fc";
import { Button } from "../components/ui/Button";
import { Message, SkeletonRows } from "../components/ui/Message";
import { useSeo } from "../hooks/useSeo";
import { useT } from "../i18n/useT";
import { accountsEnabled, loadSignInOptions } from "../services/supabase";
import { watchAccount } from "../store/accountSync";
import { choosePassword, confirmLink, errorCleared, loginWithEmail, loginWithGoogle, registerWithEmail, resetPassword } from "../store/authSlice";
import { toast } from "../lib/toast";
import { Link } from "../components/ui/Link";

const Field = ({ label, error, hint, id, ...props }) => (
  <div>
    <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
      {label}
    </label>
    <input
      id={id}
      name={id}
      dir="ltr"
      aria-invalid={Boolean(error)}
      aria-describedby={error || hint ? `${id}-note` : undefined}
      className="h-12 w-full rounded-xl border border-line bg-surface px-4 text-base aria-invalid:border-danger"
      {...props}
    />
    {(error || hint) && (
      <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? "text-danger" : "text-muted"}`}>
        {error || hint}
      </p>
    )}
  </div>
);

// Shared frame for sign-in, sign-up and password reset.
const Frame = ({ title, intro, signedIn = false, children }) => {
  const { t } = useT();
  const dispatch = useDispatch();
  const { user, ready } = useSelector((s) => s.auth);
  useSeo({ title, noindex: true });
  useEffect(() => {
    dispatch(errorCleared());
    if (accountsEnabled) watchAccount().catch(() => {});
  }, [dispatch]);

  if (!accountsEnabled) return <Message title={title} action={<Button to="/">{t("goHome")}</Button>}>{t("accountsOff")}</Message>;
  if (ready && user && !signedIn) return <Navigate to="/" replace />;
  return (
    <div className="shell">
      <div className="mx-auto max-w-sm pt-12">
        <h1 className="font-display text-3xl font-semibold">{title}</h1>
        <p className="mt-2 mb-8 text-muted">{intro}</p>
        {children}
      </div>
    </div>
  );
};

// Shown only where the project has Google sign-in switched on.
const Google = () => {
  const { t } = useT();
  const dispatch = useDispatch();
  const busy = useSelector((s) => s.auth.busy);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (accountsEnabled) loadSignInOptions().then((o) => setOn(o.google)).catch(() => {});
  }, []);
  if (!on) return null;
  return (
    <>
      <Button look="quiet" disabled={busy} className="w-full" onClick={() => dispatch(loginWithGoogle())}>
        <FcGoogle className="text-xl" /> {t("withGoogle")}
      </Button>
      <p className="my-6 flex items-center gap-4 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        {t("or")}
      </p>
    </>
  );
};

const Done = ({ children }) => (
  <p role="status" className="rounded-xl bg-sunken p-4 leading-relaxed">
    {children}
  </p>
);

const Failure = () => {
  const { t } = useT();
  const error = useSelector((s) => s.auth.error);
  return (
    <p role="alert" className="text-sm text-danger empty:hidden">
      {error && t(`err_${error}`)}
    </p>
  );
};

const validEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const strong = (p) => p.length >= 8 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p);
const values = (e) => Object.fromEntries(new FormData(e.currentTarget));

export const Login = () => {
  const { t } = useT();
  const dispatch = useDispatch();
  const busy = useSelector((s) => s.auth.busy);
  const [emailError, setEmailError] = useState(null);
  const submit = (e) => {
    e.preventDefault();
    const { email, password } = values(e);
    if (!validEmail(email)) return setEmailError(t("err_badEmail"));
    setEmailError(null);
    dispatch(loginWithEmail({ email, password }));
  };
  return (
    <Frame title={t("signIn")} intro={t("signInIntro")}>
      <Google />
      <form onSubmit={submit} noValidate className="space-y-5">
        <Field id="email" type="email" autoComplete="email" label={t("email")} error={emailError} />
        <Field id="password" type="password" autoComplete="current-password" label={t("password")} />
        <Failure />
        <Button type="submit" disabled={busy} className="w-full">
          {t("signIn")}
        </Button>
      </form>
      <p className="mt-4 text-sm">
        <Link to="/forget-password" className="inline-flex min-h-11 items-center text-accent hover:underline">
          {t("forgot")}
        </Link>
      </p>
      <p className="border-t border-line pt-4 text-sm text-muted">
        {t("noAccount")}{" "}
        <Link to="/register" className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
          {t("register")}
        </Link>
      </p>
    </Frame>
  );
};

export const Register = () => {
  const { t } = useT();
  const dispatch = useDispatch();
  const busy = useSelector((s) => s.auth.busy);
  const [errors, setErrors] = useState({});
  const [sentTo, setSentTo] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    const { name, email, password, confirm } = values(e);
    const found = {
      name: name.trim() ? null : t("nameNeeded"),
      email: validEmail(email) ? null : t("err_badEmail"),
      password: strong(password) ? null : t("passwordRule"),
      confirm: password === confirm ? null : t("passwordMismatch"),
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    const result = await dispatch(registerWithEmail({ name: name.trim(), email, password }));
    if (registerWithEmail.fulfilled.match(result) && !result.payload.signedIn) setSentTo(email);
  };
  if (sentTo)
    return (
      <Frame title={t("checkInbox")}>
        <Done>{t("confirmSent", { email: sentTo })}</Done>
      </Frame>
    );
  return (
    <Frame title={t("register")} intro={t("signInIntro")}>
      <Google />
      <form onSubmit={submit} noValidate className="space-y-5">
        <Field id="name" dir="auto" autoComplete="name" maxLength={60} label={t("yourName")} error={errors.name} />
        <Field id="email" type="email" autoComplete="email" label={t("email")} error={errors.email} />
        <Field id="password" type="password" autoComplete="new-password" label={t("password")} error={errors.password} hint={t("passwordRule")} />
        <Field id="confirm" type="password" autoComplete="new-password" label={t("confirmPassword")} error={errors.confirm} />
        <Failure />
        <Button type="submit" disabled={busy} className="w-full">
          {t("register")}
        </Button>
      </form>
      <p className="mt-6 border-t border-line pt-4 text-sm text-muted">
        {t("haveAccount")}{" "}
        <Link to="/login" className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
          {t("signIn")}
        </Link>
      </p>
    </Frame>
  );
};

export const ForgotPassword = () => {
  const { t } = useT();
  const dispatch = useDispatch();
  const busy = useSelector((s) => s.auth.busy);
  const [emailError, setEmailError] = useState(null);
  const [sent, setSent] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const { email } = values(e);
    if (!validEmail(email)) return setEmailError(t("err_badEmail"));
    setEmailError(null);
    if (resetPassword.fulfilled.match(await dispatch(resetPassword(email)))) setSent(true);
  };
  return (
    <Frame title={t("resetTitle")} intro={t("resetIntro")}>
      {sent ? (
        <Done>{t("resetSent")}</Done>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-5">
          <Field id="email" type="email" autoComplete="email" label={t("email")} error={emailError} />
          <Failure />
          <Button type="submit" disabled={busy} className="w-full">
            {t("resetSend")}
          </Button>
        </form>
      )}
      <p className="mt-4 text-sm">
        <Link to="/login" className="inline-flex min-h-11 items-center text-accent hover:underline">
          {t("signIn")}
        </Link>
      </p>
    </Frame>
  );
};

// Where the link in the password email leads. The link itself signs the person in.
export const ResetPassword = () => {
  const { t } = useT();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, ready, busy } = useSelector((s) => s.auth);
  const [errors, setErrors] = useState({});
  const submit = async (e) => {
    e.preventDefault();
    const { password, confirm } = values(e);
    const found = { password: strong(password) ? null : t("passwordRule"), confirm: password === confirm ? null : t("passwordMismatch") };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    if (choosePassword.fulfilled.match(await dispatch(choosePassword(password)))) {
      toast(t("passwordChanged"));
      navigate("/profile", { replace: true });
    }
  };
  if (accountsEnabled && !ready) return <AccountLoading />;
  return (
    <Frame title={t("newPassword")} signedIn>
      {user ? (
        <form onSubmit={submit} noValidate className="space-y-5">
          <Field id="password" type="password" autoComplete="new-password" label={t("newPassword")} error={errors.password} hint={t("passwordRule")} />
          <Field id="confirm" type="password" autoComplete="new-password" label={t("confirmPassword")} error={errors.confirm} />
          <Failure />
          <Button type="submit" disabled={busy} className="w-full">
            {t("save")}
          </Button>
        </form>
      ) : (
        <>
          <Done>{t("err_linkExpired")}</Done>
          <Button to="/forget-password" className="mt-5">
            {t("resetSend")}
          </Button>
        </>
      )}
    </Frame>
  );
};

const LINK_TYPES = ["signup", "email", "magiclink", "recovery", "invite", "email_change"];

// For email links that carry a one-time code. It is used on a press, not on opening, because
// mail scanners open links too and would spend the code.
export const Confirm = () => {
  const { t } = useT();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const busy = useSelector((s) => s.auth.busy);
  const type = LINK_TYPES.find((x) => x === params.get("type"));
  const token = params.get("token_hash");
  const user = useSelector((s) => s.auth.user);
  const [confirmed, setConfirmed] = useState(false);
  const go = async () => setConfirmed(confirmLink.fulfilled.match(await dispatch(confirmLink({ token_hash: token, type }))));
  // The next page sends signed-out people away, so wait until the account is here.
  useEffect(() => {
    if (confirmed && user) navigate(type === "recovery" ? "/reset-password" : "/profile", { replace: true });
  }, [confirmed, user, type, navigate]);
  return (
    <Frame title={t("confirmTitle")} signedIn>
      {token && type ? (
        <div className="space-y-5">
          <p className="text-muted">{t("confirmBody")}</p>
          <Failure />
          <Button onClick={go} disabled={busy || confirmed} className="w-full">
            {t("confirmAction")}
          </Button>
        </div>
      ) : (
        <Done>{t("err_linkExpired")}</Done>
      )}
    </Frame>
  );
};

export const AccountLoading = () => (
  <div className="shell pt-12">
    <SkeletonRows count={3} />
  </div>
);
