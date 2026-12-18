import { PageHeader } from "@/components/ui/PageHeader";
import { AppPage } from "@/components/layout/AppPage";
import { Alert } from "@/components/ui/qora-alert";
import { guide, type GuideSection } from "@/lib/guide";

function SectionBlock({ section }: { section: GuideSection }) {
  return (
    <section className="rounded-xl border border-border bg-surface p-5">
      <h2 className="text-lg font-semibold text-foreground">{section.title}</h2>
      {section.intro && (
        <p className="mt-2 text-sm leading-relaxed text-muted dark:text-foreground/85">
          {section.intro}
        </p>
      )}
      {section.steps && section.steps.length > 0 && (
        <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm text-foreground marker:text-brand dark:marker:text-brand">
          {section.steps.map((step) => (
            <li key={step} className="leading-relaxed text-foreground/95">
              {step}
            </li>
          ))}
        </ol>
      )}
      {section.tips && section.tips.length > 0 && (
        <div className="mt-4 space-y-2">
          {section.tips.map((tip) => (
            <Alert key={tip} variant="info">
              {tip}
            </Alert>
          ))}
        </div>
      )}
    </section>
  );
}

type GuideViewProps = {
  showAdmin: boolean;
};

export function GuideView({ showAdmin }: GuideViewProps) {
  return (
    <AppPage>
      <PageHeader title={guide.pageTitle} subtitle={guide.pageSubtitle} />
      <div className="mt-6 flex flex-col gap-6">
        <SectionBlock section={guide.mulaiCepat} />
        <SectionBlock section={guide.panduanKasir} />
        {showAdmin && <SectionBlock section={guide.panduanAdmin} />}
        {showAdmin && <SectionBlock section={guide.pusatPayzone} />}
      </div>
    </AppPage>
  );
}