import Image from "next/image";
import Link from "next/link";
import type { Event } from "@/lib/db";
import { getUploadWindowState } from "@/lib/upload-window";

export function PublicEventHome({ event, image }: { event: Event; image: string }) {
  const uploadWindow = getUploadWindowState(event);
  const canUpload = uploadWindow.canStartNewUpload && Boolean(event.public_qr_token);
  const buttonClass = "flex min-h-12 items-center justify-center rounded-sm px-5 py-3 text-base focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink";
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#161e23] px-4 py-6 sm:px-6 sm:py-12">
      <article className="w-full min-w-0 max-w-3xl overflow-hidden rounded-sm bg-cream">
        <Image src={image} alt="" width={1600} height={963} sizes="(max-width: 800px) 100vw, 768px" preload
          className="aspect-[1200/630] w-full object-cover" />
        <div className="px-5 py-7 text-center sm:px-10 sm:py-9">
          <h1 className="break-words font-serif text-4xl leading-tight text-ink sm:text-5xl" style={{ textWrap: "balance" }}>{event.name}</h1>
          <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-ink/70 sm:text-lg">
            Compartí tus fotos de la fiesta y reviví los mejores momentos.
          </p>
          <nav aria-label="Fotos del evento" className="mt-6 grid gap-3 sm:grid-cols-2">
            {canUpload ? <a href={`/upload?qr=${encodeURIComponent(event.public_qr_token ?? "")}`} className={`${buttonClass} bg-ink text-ivory`}>Cargar fotos</a>
              : <button type="button" disabled className={`${buttonClass} bg-ink/15 text-ink/60`}>Cargar fotos</button>}
            <Link href="/galeria" prefetch={false} className={`${buttonClass} border border-ink/30 text-ink`}>Ver galería</Link>
          </nav>
          {!canUpload && <p role="status" className="mt-3 text-sm leading-relaxed text-ink/70">
            {event.public_qr_token ? uploadWindow.message : "Pedile el QR del evento al organizador para cargar fotos."}
          </p>}
        </div>
      </article>
    </main>
  );
}
