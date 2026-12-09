import { PageHeader } from "@/components/ui/PageHeader";
import { PageContainer } from "@/components/layout/PageContainer";
import { Alert } from "@/components/ui/Alert";
import { guide, type GuideSection } from "@/lib/guide";

function SectionBlock({ section }: { section: GuideSection }) {
  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5">
      <h2 className="text-lg font-semibold text-zinc-900">{section.title}</h2>
      {section.intro && (
        <p className="mt-2 text-sm text-zinc-600 leading-relaxed">{section.intro}</p>
      )}
      {section.steps && section.steps.length > 0 && (
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-zinc-800">
          {section.steps.map((step) => (
            <li key={step} className="leading-relaxed">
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
    <PageContainer>
      <PageHeader title={guide.pageTitle} subtitle={guide.pageSubtitle} />
      <div className="mt-6 flex flex-col gap-6">
        <SectionBlock section={guide.mulaiCepat} />
        <SectionBlock section={guide.panduanKasir} />
        {showAdmin && <SectionBlock section={guide.panduanAdmin} />}
      </div>
    </PageContainer>
  );
}