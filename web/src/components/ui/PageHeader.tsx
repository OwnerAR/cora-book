import PageBreadcrumb from "@/components/common/page-breadcrumb";

export function PageHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <header className="mb-6">
      <PageBreadcrumb pageTitle={title} />
      {subtitle && (
        <p className="mt-1 text-sm leading-relaxed text-gray-500 dark:text-gray-400">
          {subtitle}
        </p>
      )}
    </header>
  );
}