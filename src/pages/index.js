import { createElement, lazy, useState } from "react";

// A page is fetched when it is first opened. One that is already here is shown at once, which the
// build and the first showing of a ready-made page rely on.
const page = (get, name = "default") => {
  let ready = null;
  const load = () =>
    get().then((m) => {
      ready = m[name];
      return { default: ready };
    });
  const Later = lazy(load);
  const Page = () => {
    const [Shown] = useState(() => ready ?? Later);
    return createElement(Shown);
  };
  Page.load = load;
  return Page;
};

export const Home = page(() => import("./Home"));
export const Surahs = page(() => import("./Surahs"));
export const Surah = page(() => import("./Surah"));
export const Reciters = page(() => import("./Reciters"));
export const Reciter = page(() => import("./Reciter"));
export const Library = page(() => import("./Library"));
export const Live = page(() => import("./Live"));
export const Plan = page(() => import("./Plan"));
export const Settings = page(() => import("./Settings"));
export const Profile = page(() => import("./Profile"));
export const Admin = page(() => import("./Admin"));
export const NotFound = page(() => import("./NotFound"));
export const Privacy = page(() => import("./Policy"), "Privacy");
export const DeleteAccount = page(() => import("./Policy"), "DeleteAccount");
export const Login = page(() => import("./Account"), "Login");
export const Register = page(() => import("./Account"), "Register");
export const ForgotPassword = page(() => import("./Account"), "ForgotPassword");
export const ResetPassword = page(() => import("./Account"), "ResetPassword");
export const ConfirmAccount = page(() => import("./Account"), "Confirm");

export const loadMainPages = () =>
  [Home, Surahs, Surah, Reciters, Reciter, Library, Live, Plan, Settings].forEach((p) => p.load().catch(() => {}));
