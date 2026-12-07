# Invite Camera Events

Plataforma web para bodas y eventos que conecta invitaciones, RSVP y recuerdos compartidos en tiempo real.

Los invitados escanean un QR desde su mesa, confirman su asistencia y suben fotos desde el celular —sin instalar ninguna app—. Las imágenes pueden moderarse y proyectarse en vivo durante el evento.

## Funcionalidades

- Invitaciones personalizadas con tokens únicos.
- Confirmación de asistencia (RSVP).
- Carga de fotos mediante QR por mesa.
- Límite configurable de fotos por mesa.
- Moderación de fotos y detección NSFW.
- Galería y slideshow en vivo.
- Control administrativo de pausa, avance y velocidad.
- Descarga individual o masiva de fotos aprobadas.
- Revelado posterior de la galería.

## Arquitectura

![Arquitectura de Invite Camera Events](docs/architecture/011026.png)

La aplicación usa Next.js como frontend y backend, Neon para persistencia, Cloudinary para almacenamiento de imágenes y Server-Sent Events (SSE) para transmitir nuevas fotos y controles del slideshow a las pantallas en vivo.

## Stack

- Next.js 16
- React 19
- TypeScript
- Neon PostgreSQL
- Cloudinary
- Server-Sent Events (SSE)
- Vercel

## Desarrollo local

```bash
npm install
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000).

## Configuración

Copiá `.env.example` como `.env.local` y completá:

```env
DATABASE_URL=
EVENT_SLUG=nuestra-boda
DEPLOYMENT_ID=evento-nuestra-boda-01
EVENT_HOSTNAME=localhost
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
ADMIN_PASSWORD=
WEDDING_CONTACT_NAME=
WEDDING_CONTACT_PHONE=
GIFT_ALIAS=
GIFT_CVU=
GIFT_HOLDER=
```

Para configurar la base de datos, generar QRs y desplegar el evento, consultá [`RUNBOOK.md`](./RUNBOOK.md). Para desplegar varios clones aislados en un mismo VPS, consultá [`deploy-guide.md`](./deploy-guide.md).

En producción, configurar las tres variables de identidad antes del build y del inicio; `EVENT_HOSTNAME` debe ser el dominio real. Cada clon requiere valores únicos y su propia contraseña de admin. La moderación automática se calcula en el servidor con NSFWJS; el score del navegador no autoriza fotos.

Los datos de Regalos se configuran con `GIFT_ALIAS`, `GIFT_CVU` y `GIFT_HOLDER` en `.env.local`, sin prefijo `NEXT_PUBLIC_`. Son opcionales: los vacíos no muestran etiquetas en la respuesta. No guardar valores reales en Git ni en ejemplos o pruebas. Se mantienen fuera del repositorio, pero aparecen públicamente en la invitación cuando están configurados. Conservar el entorno de cada instalación al desplegar.

## Scripts

```bash
npm run dev       # servidor de desarrollo
npm run build     # build de producción
npm run lint      # análisis estático
npm run db:reset  # reset y seed de la base de datos
npm run load:test # prueba de carga
```

## Despliegue

La aplicación está preparada para desplegarse en Vercel. La carga desde cámara requiere HTTPS. Para el procedimiento completo, variables de entorno y operación durante el evento, consultá [`RUNBOOK.md`](./RUNBOOK.md).
