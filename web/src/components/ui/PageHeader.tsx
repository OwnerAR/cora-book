export function PageHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <header>
      <h1 className="text-2xl font-bold text-zinc-900">{title}</h1>
      {subtitle && (
        <p className="mt-1 text-sm text-zinc-600 leading-relaxed">{subtitle}</p>
      )}
    </header>
  );
}