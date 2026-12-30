import Link from "next/link";

interface PanelProps {
  title: string;
  description?: string;
  /** Tautan "Lihat detail" di kanan judul. */
  href?: string;
  className?: string;
  children: React.ReactNode;
}

/** Kartu berjudul untuk grafik, daftar, dan tabel. */
export function Panel({ title, description, href, className = "", children }: PanelProps) {
  return (
    <section className={`card min-w-0 ${className}`}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-foreground">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
        </div>
        {href && (
          <Link href={href} className="shrink-0 text-xs font-semibold text-link hover:underline">
            Lihat detail
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
