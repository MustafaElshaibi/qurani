import { FaGithub, FaXTwitter } from "react-icons/fa6";
import { useT } from "../../i18n/useT";
import { Link } from "../ui/Link";

const link = "inline-grid size-11 place-items-center rounded-full text-lg hover:bg-sunken";

const Footer = () => {
  const { t } = useT();
  return (
    <footer className="mt-20 border-t border-line">
      <div className="shell flex flex-wrap items-center justify-between gap-4 py-8 text-sm text-muted">
        <p>
          {t("credits")} {t("madeBy")}.{" "}
          <Link to="/privacy" className="inline-flex min-h-11 items-center font-medium text-accent hover:underline">
            {t("privacy")}
          </Link>
        </p>
        <div className="flex">
          <a href="https://github.com/MustafaElshaibi" target="_blank" rel="noreferrer" aria-label="GitHub" className={link}>
            <FaGithub />
          </a>
          <a href="https://x.com/MustafaElshaibi" target="_blank" rel="noreferrer" aria-label="X" className={link}>
            <FaXTwitter />
          </a>
        </div>
      </div>
    </footer>
  );
};
export default Footer;
