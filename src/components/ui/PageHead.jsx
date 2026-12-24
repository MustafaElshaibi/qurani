const PageHead = ({ title, intro, children }) => (
  <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pt-10 pb-8">
    <div>
      <h1 className="font-display text-4xl font-semibold">{title}</h1>
      {intro && <p className="mt-1 text-muted">{intro}</p>}
    </div>
    {children}
  </header>
);
export default PageHead;
