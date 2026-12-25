import { Link } from "../components/ui/Link";
import PageHead from "../components/ui/PageHead";
import { useSeo } from "../hooks/useSeo";
import { useT } from "../i18n/useT";
import { pages, parts, updatedOn } from "../content/policy";

const link = "font-medium text-accent underline underline-offset-4 hover:no-underline";

const Text = ({ children }) =>
  parts(children).map((p, i) => {
    if (typeof p === "string") return p;
    if (p.href.startsWith("/")) return <Link key={i} to={p.href} className={link}>{p.text}</Link>;
    return (
      <a key={i} href={p.href} className={link} {...(p.href.startsWith("https:") && { target: "_blank", rel: "noreferrer" })}>
        <bdi>{p.text}</bdi>
      </a>
    );
  });

const Block = ({ block, i }) => {
  if (Array.isArray(block)) return <p><Text>{block[i]}</Text></p>;
  const List = block.steps ? "ol" : "ul";
  return (
    <List className={`${block.steps ? "list-decimal" : "list-disc"} space-y-2.5 ps-6 marker:text-muted`}>
      {(block.steps ?? block.list).map((item) => (
        <li key={item[0]} className="ps-1"><Text>{item[i]}</Text></li>
      ))}
    </List>
  );
};

const Page = ({ page }) => {
  const { t, lang } = useT();
  const i = lang === "ar" ? 1 : 0;
  useSeo({ title: page.title[i], description: page.description[i], path: page.path });
  return (
    <div className="shell">
      <article className="mx-auto max-w-2xl leading-relaxed">
        <PageHead title={page.title[i]} intro={t("updatedOn", { date: updatedOn(lang) })} />
        <p className="text-lg leading-relaxed">{page.intro[i]}</p>
        {page.sections.map((s) => (
          <section key={s.id} id={s.id} className="mt-10 space-y-4">
            <h2 className="font-display text-2xl font-semibold">{s.title[i]}</h2>
            {s.body.map((block, n) => (
              <Block key={n} block={block} i={i} />
            ))}
          </section>
        ))}
      </article>
    </div>
  );
};

export const Privacy = () => <Page page={pages.privacy} />;
export const DeleteAccount = () => <Page page={pages.delete} />;
