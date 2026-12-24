import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import { FaFacebook } from "react-icons/fa6";
import { FcGoogle } from "react-icons/fc";
import { Button } from "../components/ui/Button";
import { Message, SkeletonRows } from "../components/ui/Message";
import { useSeo } from "../hooks/useSeo";
import { useT } from "../i18n/useT";
import { accountsEnabled } from "../services/firebase";
import { errorCleared, loginWithEmail, loginWithProvider, registerWithEmail, resetPassword } from "../store/authSlice";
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
const Frame = ({ title, intro, children }) => {
  const { t } = useT();
  const dispatch = useDispatch();
  const { user, ready } = useSelector((s) => s.auth);
  useSeo({ title, noindex: true });
  useEffect(() => {
    dispatch(errorCleared());
  }, [dispatch]);

  if (!accountsEnabled) return <Message title={title} action={<Button to="/">{t("goHome")}</Button>}>{t("accountsOff")}</Message>;
  if (ready && user) return <Navigate to="/" replace />;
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

const Providers = () => {
  const { t } = useT();
  const dispatch = useDispatch();
  const busy = useSelector((s) => s.auth.busy);
  return (
    <>
      <div className="space-y-3">
        <Button look="quiet" disabled={busy} className="w-full" onClick={() => dispatch(loginWithProvider("google"))}>
          <FcGoogle className="text-xl" /> {t("withGoogle")}
        </Button>
        <Button look="quiet" disabled={busy} className="w-full" onClick={() => dispatch(loginWithProvider("facebook"))}>
          <FaFacebook className="text-xl text-[#1877f2]" /> {t("withFacebook")}
        </Button>
      </div>
      <p className="my-6 flex items-center gap-4 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        {t("or")}
      </p>
    </>
  );
};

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
      <Providers />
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
  const submit = (e) => {
    e.preventDefault();
    const { email, password, confirm } = values(e);
    const found = {
      email: validEmail(email) ? null : t("err_badEmail"),
      password: strong(password) ? null : t("passwordRule"),
      confirm: password === confirm ? null : t("passwordMismatch"),
    };
    setErrors(found);
    if (!Object.values(found).some(Boolean)) dispatch(registerWithEmail({ email, password }));
  };
  return (
    <Frame title={t("register")} intro={t("signInIntro")}>
      <Providers />
      <form onSubmit={submit} noValidate className="space-y-5">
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
    // Never reveal whether an email has an account.
    const result = await dispatch(resetPassword(email));
    if (resetPassword.fulfilled.match(result) || result.payload === "badLogin") {
      dispatch(errorCleared());
      setSent(true);
    }
  };
  return (
    <Frame title={t("resetTitle")} intro={t("resetIntro")}>
      {sent ? (
        <p role="status" className="rounded-xl bg-sunken p-4">
          {t("resetSent")}
        </p>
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

export const AccountLoading = () => (
  <div className="shell pt-12">
    <SkeletonRows count={3} />
  </div>
);
