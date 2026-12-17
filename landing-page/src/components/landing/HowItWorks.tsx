import { copy } from "@/lib/copy";

export function HowItWorks() {
  return (
    <section className="border-b border-border bg-surface py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 className="text-3xl font-bold tracking-tight">{copy.how.title}</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {copy.how.steps.map((step, i) => (
            <li key={step.title} className="relative">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-sm font-bold text-primary-foreground">
                {i + 1}
              </span>
              <h3 className="mt-4 font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}