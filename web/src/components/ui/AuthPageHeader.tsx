/** Judul halaman login/daftar — tanpa breadcrumb dashboard TailAdmin. */
export function AuthPageHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <header className="mb-6 text-center lg:text-start">
      <h1 className="text-xl font-semibold text-gray-800 dark:text-white/90">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-1 text-sm leading-relaxed text-gray-500 dark:text-gray-400">
          {subtitle}
        </p>
      )}
    </header>
  );
}