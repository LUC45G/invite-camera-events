import { ExternalLink } from "lucide-react";
import { CollapsibleSection } from "@/components/CollapsibleSection";

export function AdminQuickLinks({ accessMode, publicToken }: { accessMode: "invitations" | "public_qr"; publicToken: string | null }) {
  const uploadUrl = accessMode === "public_qr" && publicToken ? `/upload?qr=${encodeURIComponent(publicToken)}` : "/upload";
  const links = [
    { href: "/live", label: "Abrir proyección" },
    { href: "/galeria", label: "Abrir galería" },
    { href: "/", label: "Abrir portada" },
    { href: uploadUrl, label: "Cargar fotos" },
  ];
  return (
    <CollapsibleSection title="Accesos rápidos" defaultOpen={true}>
      <p className="mb-3 text-sm text-ink/65">Se abren en otra pestaña.</p>
      <nav aria-label="Páginas del evento" className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 lg:grid-cols-4">
        {links.map((link) => <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer"
          className="flex min-h-11 min-w-0 items-center justify-between gap-2 rounded-sm border border-ink/20 bg-ivory px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--codex-green)]">
          <span>{link.label}<span className="sr-only"> (abre en otra pestaña)</span></span>
          <ExternalLink aria-hidden="true" className="h-4 w-4 shrink-0" />
        </a>)}
      </nav>
      {accessMode === "invitations" && <p className="mt-2 text-sm text-ink/65">Para cargar fotos se requiere el QR de una familia.</p>}
    </CollapsibleSection>
  );
}
