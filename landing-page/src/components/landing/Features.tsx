import { copy } from "@/lib/copy";

export function Features() {
  return (
    <section id="fitur" className="scroll-mt-20 border-b border-border py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight">{copy.features.title}</h2>
          <p className="mt-3 text-muted">{copy.features.subtitle}</p>
        </div>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {copy.features.items.map((item) => (
            <li
              key={item.title}
              className="rounded-xl border border-border bg-surface p-5 shadow-sm transition hover:border-brand/20"
            >
              <h3 className="font-semibold text-foreground">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{item.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}