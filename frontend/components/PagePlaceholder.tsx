type Props = {
  title: string;
  summary: string;
  comingIn: string;
};

/** Placeholder used by routes that are not built yet. */
export default function PagePlaceholder({ title, summary, comingIn }: Props) {
  return (
    <section aria-labelledby="page-title" className="space-y-3">
      <h1 id="page-title" className="text-2xl font-semibold">
        {title}
      </h1>
      <p className="text-muted">{summary}</p>
      <p className="inline-block rounded bg-brand-50 px-2 py-1 text-sm text-brand-900">
        Coming in {comingIn}
      </p>
    </section>
  );
}
