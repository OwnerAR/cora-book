import ComponentCard from "@/components/common/component-card";

type QoraCardProps = {
  title: string;
  desc?: string;
  children: React.ReactNode;
  className?: string;
};

/** Kartu halaman bisnis — wrapper TailAdmin ComponentCard */
export function QoraCard({
  title,
  desc,
  children,
  className,
}: QoraCardProps) {
  return (
    <ComponentCard title={title} desc={desc} className={className}>
      {children}
    </ComponentCard>
  );
}