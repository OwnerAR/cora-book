export function PageHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <header>
      <h1 className="text-2xl font-bold text-brand dark:text-foreground">{title}</h1>
      {subtitle && (
        <p className="mt-1 text-sm leading-relaxed text-muted dark:text-foreground/80">
          {subtitle}
        </p>
      )}
    </header>
  );
}