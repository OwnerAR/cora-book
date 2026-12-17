import { copy } from "@/lib/copy";

export function FAQ() {
  return (
    <section id="faq" className="scroll-mt-20 border-t border-border bg-surface py-16 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <h2 className="text-3xl font-bold tracking-tight">{copy.faq.title}</h2>
        <dl className="mt-10 space-y-8">
          {copy.faq.items.map((item) => (
            <div key={item.q}>
              <dt className="font-semibold text-foreground">{item.q}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-muted">{item.a}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}