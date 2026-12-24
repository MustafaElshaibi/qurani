import { Button } from "../components/ui/Button";
import { Message } from "../components/ui/Message";
import { useSeo } from "../hooks/useSeo";
import { useT } from "../i18n/useT";

const NotFound = () => {
  const { t } = useT();
  useSeo({ title: t("notFound"), noindex: true });
  return (
    <Message title={t("notFound")} action={<Button to="/">{t("goHome")}</Button>}>
      {t("notFoundBody")}
    </Message>
  );
};
export default NotFound;
