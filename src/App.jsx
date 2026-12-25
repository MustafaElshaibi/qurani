import { Suspense, useEffect, useRef } from "react";
import { Navigate, Route, Routes, useLocation, useNavigationType, useParams } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import Footer from "./components/layout/Footer";
import Header from "./components/layout/Header";
import TabBar from "./components/layout/TabBar";
import Player from "./components/player/Player";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import { SkeletonRows } from "./components/ui/Message";
import Toaster from "./components/ui/Toaster";
import { useT } from "./i18n/useT";
import {
  Admin,
  ConfirmAccount,
  DeleteAccount,
  ForgotPassword,
  Home,
  Library,
  Live,
  Login,
  NotFound,
  Plan,
  Privacy,
  Profile,
  Reciter,
  Reciters,
  Register,
  ResetPassword,
  Settings,
  Surah,
  Surahs,
  loadMainPages,
} from "./pages";

const OldSearchLink = () => <Navigate to={`/reciter/${useParams().reciterId}`} replace />;

// Links in our own mails carry a one-time key. It is used only when the person presses the button.
const MailedLink = () => {
  const { pathname, search } = useLocation();
  const mailed = pathname !== "/auth/confirm" && new URLSearchParams(search).has("token_hash");
  return mailed ? <Navigate to={`/auth/confirm${search}`} replace /> : null;
};

const Loading = () => (
  <div className="shell pt-10">
    <SkeletonRows />
  </div>
);

// A new page starts at its top, with focus on the content so screen readers follow.
const usePageStart = (mainRef) => {
  const { pathname } = useLocation();
  const type = useNavigationType();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    delete document.documentElement.dataset.built; // from here on, what arrives may move
    if (type !== "POP") window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname, type, mainRef]);
  return pathname;
};

// Once the first page has settled, fetch the main pages so that opening one is immediate.
const usePagesReady = () =>
  useEffect(() => {
    const timer = setTimeout(loadMainPages, 2000);
    return () => clearTimeout(timer);
  }, []);

const App = () => {
  const { t } = useT();
  const mainRef = useRef(null);
  const pathname = usePageStart(mainRef);
  usePagesReady();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-3 focus:z-50 focus:rounded-full focus:bg-accent focus:px-5 focus:py-3 focus:text-on-accent"
      >
        {t("skip")}
      </a>
      <Header />
      <main id="content" ref={mainRef} tabIndex={-1} className="flex-1 outline-none">
        <ErrorBoundary resetKey={pathname}>
          <Suspense fallback={<Loading />}>
            <MailedLink />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/chapters" element={<Surahs />} />
              <Route path="/surah/:surahId" element={<Surah />} />
              <Route path="/reciters" element={<Reciters />} />
              <Route path="/reciter/:reciterId" element={<Reciter />} />
              <Route path="/search/:reciterId" element={<OldSearchLink />} />
              <Route path="/library/:libraryId?" element={<Library />} />
              <Route path="/plan" element={<Plan />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/live" element={<Live />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forget-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/auth/confirm" element={<ConfirmAccount />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/delete-account" element={<DeleteAccount />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <div className="dock sticky bottom-0 z-20">
        <Player />
        <TabBar />
      </div>
      <Toaster />
      <Analytics />
      <SpeedInsights />
    </div>
  );
};
export default App;
