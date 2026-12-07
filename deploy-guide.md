# Deploy de un evento por clon en un VPS

## Instalación boda-migueydani

La rama local `boda-migueydani`, basada en `option-2`, se publica por SSH sin
subirla al repositorio público. El código se instala en `/srv/boda-migueydani`
y el dominio es `boda.migueydani.sheratan.tech`.

Esta rama usa PostgreSQL directo mediante Postgres.js, no el transporte HTTP de
Neon. El VPS ya tiene PostgreSQL 16: usar la base y el rol exclusivos
`boda_migueydani`, conectados por `127.0.0.1:5432`. Cloudinary conserva las
credenciales locales, copiadas por SSH a `.env.local` con permisos 600.
La instalación comienza vacía; no se importan datos de Neon.

Node 22.23.5 se instaló para compilar en
`/home/adminn/.local/opt/boda-migueydani/node-v22.23.5-linux-x64`.
La activación copia ese runtime a `/opt/boda-migueydani/node-v22.23.5-linux-x64`
para el usuario exclusivo `qr-boda-migueydani`. No cambiar `/usr/bin/node` ni el
PATH global de otras aplicaciones. El servicio se llama `boda-migueydani` y
escucha en `127.0.0.1:3101`. El entorno queda con permisos 640 y grupo exclusivo
del servicio; `adminn` conserva su propiedad y acceso para futuros despliegues.
El proxy de este VPS es Nginx; los ejemplos de Caddy de abajo son genéricos.

Para evitar reescrituras externas por la normalización de loopback de Next,
el servicio debe usar `--hostname localhost --port 3101` junto con
`Environment=NODE_OPTIONS=--dns-result-order=ipv4first`. Así sigue escuchando
solo en IPv4 local y las URLs internas coinciden detrás de HTTPS.

Código transferido como archivo de una revisión local, con secretos y archivos
de trabajo excluidos. Cambiar la rama local no modifica el servidor: cada
publicación debe transferir explícitamente la revisión elegida y recompilarla.
La rama elegida debe incluir el driver PostgreSQL directo de esta instalación.
El registro remoto de la revisión está en `.deploy/REVISION`.

La preparación del primer despliegue deja archivos revisables en `.deploy/`.
El titular activa con `sudo bash /srv/boda-migueydani/.deploy/install-service.sh`
y luego `sudo certbot --nginx -d boda.migueydani.sheratan.tech`.
El instalador es exclusivo para la primera activación y rechaza recursos ya
existentes; no reutilizarlo para actualizar la app.

Para futuras actualizaciones, comprobar el árbol local limpio, conservar la
revisión activa y detener únicamente `boda-migueydani` antes de sustituir código
o `.next`. Conservar `.env.local` y `.deploy/`. Ejecutar `npm ci`, `npm run
db:migrate` y `npm run build` con el runtime aislado y reiniciar solo ese servicio.
Verificar `/admin`, APIs, logs y disponibilidad de las otras aplicaciones.

Antes de cada actualización, guardar un `pg_dump -Fc` de esta base y conservar
el código anterior. Cambiar la rama o el código no revierte migraciones.
El acceso SSH y todos los secretos permanecen fuera de Git.

Este proyecto funciona como una instalación independiente por evento. Cada evento tiene su propio clon, proceso de Next.js, puerto, contraseña de admin y subdominio. Neon y Cloudinary pueden ser compartidos.

La base compartida es el registro de instalaciones: `EVENT_SLUG` identifica el evento, `DEPLOYMENT_ID` identifica el clon y `EVENT_HOSTNAME` identifica el subdominio. Neon impide duplicar esas identidades mediante índices únicos.

Este procedimiento todavía no se puede probar de punta a punta desde este entorno porque no es el VPS real. El proxy, HTTPS, DNS, systemd y la cámara deben verificarse en el primer despliegue real.

## Servicios compartidos

- Una base Neon compartida para todos los eventos.
- Una cuenta Cloudinary compartida.
- Un dominio base, por ejemplo `eventos.example.com`.

Usar Linux con systemd, Caddy y Node.js 22.18 o posterior (los scripts usan TypeScript nativo). Instalar Node de forma accesible para el usuario de servicio; comprobar `node --version` y `command -v npm`. El ejemplo asume npm en `/usr/bin/npm`; ajustar `ExecStart` si la ruta real difiere.

Cloudinary separa los archivos por evento:

```text
weddings/{slug}/table
weddings/{slug}/public
weddings/{slug}/test/{testRunId}
```

El VPS guarda código, builds y logs. Las fotos permanecen en Cloudinary.

## Crear una instalación nueva

Usar un directorio, usuario de servicio y puerto propios:

```bash
sudo mkdir -p /srv/qr-wedding
sudo useradd --system --user-group --no-create-home --home-dir /srv/qr-wedding/daniela-miguel --shell /usr/sbin/nologin qr-daniela-miguel
sudo install -d -o qr-daniela-miguel -g qr-daniela-miguel /srv/qr-wedding/daniela-miguel
sudo -u qr-daniela-miguel -H git clone <repo-url> /srv/qr-wedding/daniela-miguel
cd /srv/qr-wedding/daniela-miguel
sudo -u qr-daniela-miguel -H npm ci
```

Crear `.env.local`:

```env
DATABASE_URL="<neon-database-url-compartida>"
EVENT_SLUG="daniela-miguel"
DEPLOYMENT_ID="daniela-miguel-vps-01"
EVENT_HOSTNAME="daniela-miguel.eventos.example.com"
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME="<cloud-name>"
CLOUDINARY_API_KEY="<api-key>"
CLOUDINARY_API_SECRET="<api-secret>"
ADMIN_PASSWORD="<contraseña-unica-del-evento>"
WEDDING_CONTACT_NAME=""
WEDDING_CONTACT_PHONE=""
```

`EVENT_SLUG` debe usar minúsculas, números y guiones. `DEPLOYMENT_ID` debe ser único por clon y conservarse al reiniciar. `EVENT_HOSTNAME` debe ser el subdominio exacto, sin protocolo ni puerto. No reutilizar estos valores ni la contraseña de otro evento.

Crear el archivo con `sudoedit /srv/qr-wedding/daniela-miguel/.env.local`. Luego asignar su propietario y permisos:

```bash
sudo chown qr-daniela-miguel:qr-daniela-miguel .env.local
sudo chmod 600 .env.local
```

En producción las tres variables de identidad son obligatorias, tanto al compilar como al iniciar. El host se normaliza a minúsculas y también se valida para las APIs. Los puertos de Next escuchan solo en `127.0.0.1`: el acceso externo pasa por Caddy.

## Migrar y registrar

```bash
sudo -u qr-daniela-miguel -H npm run db:migrate
sudo -u qr-daniela-miguel -H npm run build
```

La migración permite varios eventos en la misma base, elimina la antigua restricción de un solo evento y vincula un evento existente al clon cuando coincide el slug y todavía no tenía despliegue asignado.

Si otro evento ya usa el slug, el identificador de despliegue o el subdominio, la base rechaza la operación. No forzar el alta cambiando registros manualmente.

La migración no elimina registros duplicados para resolver conflictos. Si detecta números de familia o hosts duplicados en datos anteriores, se detiene para poder corregirlos sin borrar contenido. No ejecutar una versión antigua del runner contra la base compartida: todos los clones deben usar esta versión o una posterior.

## Primer ingreso al admin

Levantar el proceso en un puerto propio:

```bash
sudo -u qr-daniela-miguel -H npm run start -- --hostname 127.0.0.1 --port 3101
```

Abrir `https://daniela-miguel.eventos.example.com/admin`. En un clon nuevo aparece el setup inicial porque todavía no existe un evento registrado con esa combinación de slug, despliegue y host.

Esta ejecución manual sirve para comprobar el proceso. Detenerla con Ctrl+C antes de activar systemd, para dejar libre el puerto 3101.

Si se elige `public_qr` / single-event:

- no se crea invitación;
- la página principal muestra nombre, foto y accesos a carga y galería, sin invitación ni RSVP;
- siguen disponibles carga, galería y `/live`;
- el QR público se crea desde el admin.

Si se elige `invitations`, la página principal muestra la invitación y el setup crea las familias/QR iniciales.

## Reverse proxy y HTTPS

Ejemplo de Caddy:

```caddyfile
daniela-miguel.eventos.example.com {
    reverse_proxy 127.0.0.1:3101
}
```

Cada subdominio debe aparecer una sola vez y apuntar al puerto de un solo clon. El DNS debe apuntar al VPS. HTTPS es obligatorio para la cámara.

`proxy.ts` valida el host configurado y permite estas rutas limpias:

```text
/       -> /{slug}
/upload -> /{slug}/upload
/live   -> /{slug}/live
/galeria -> /{slug}/galeria
```

Las URLs de QR que usan `/{slug}/...` continúan funcionando.

## Proceso aislado

Crear un servicio systemd por evento:

```ini
[Unit]
Description=QR Wedding Daniela Miguel
After=network.target

[Service]
Type=simple
User=qr-daniela-miguel
WorkingDirectory=/srv/qr-wedding/daniela-miguel
Environment=NODE_ENV=production
ExecStart=/usr/bin/npm run start -- --hostname 127.0.0.1 --port 3101
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Guardar como `/etc/systemd/system/qr-wedding-daniela-miguel.service` y activar:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now qr-wedding-daniela-miguel
```

Reiniciar o reconstruir un evento solo debe usar su propio directorio, puerto y servicio. `npm run db:reset` está limitado al `EVENT_SLUG`, `DEPLOYMENT_ID` y `EVENT_HOSTNAME` configurados; no debe usarse `TRUNCATE` global.

Para actualizar un clon, detener solo su servicio, actualizar su repositorio, ejecutar `npm ci`, `npm run db:migrate` y `npm run build` como su usuario, y reiniciar solo ese servicio. No borrar su `.env.local`. Revisar `journalctl -u qr-wedding-daniela-miguel` si falla.

El reset es exclusivamente de desarrollo: elimina los recursos del evento en Cloudinary antes de borrar sus referencias y crea el evento de ejemplo del script. Si falla la limpieza, conserva los datos para reintentar. Para un evento real nuevo usar otro clon y el setup inicial; no usar reset para migrar producción.

## Moderación y archivos

Cada finalización verifica en Cloudinary que exista el recurso esperado. El servidor descarga una miniatura de ese recurso y ejecuta NSFWJS con el modelo MobileNetV2 incluido en el paquete. El score del navegador no determina la aprobación. Se aprueba automáticamente solo si el score de servidor es menor a `0.7`; si no, o si falla la clasificación, queda pendiente.

El modelo se carga una vez por proceso y la inferencia se procesa de una imagen por vez para limitar el consumo de CPU y memoria. No requiere configurar un servicio de clasificación pago. Medir tiempos y capacidad con el VPS real y comprobar los límites de la API de Cloudinary antes del evento.

### Precarga administrativa

En `/admin`, «Precargar fotos» acepta JPEG, PNG y WebP de hasta 10 MB y 40 megapíxeles. La carga administrativa está disponible fuera de la ventana de invitados, usa la misma carpeta `public` o `table`, no consume sus cupos y registra las fotos como aprobadas. NSFW se calcula en servidor, pero es informativo: puntajes altos o análisis no disponible no impiden su proyección. El administrador puede rechazarlas o eliminarlas después. La galería conserva su fecha de revelado.

Este flujo envía cada archivo a `POST /api/admin/photos/upload` en el servidor de la app. Antes del deploy, comprobar el límite de cuerpo del proxy o del hosting: debe admitir 10 MB más el multipart. En Nginx, configurar `client_max_body_size 11m;` en el servidor virtual de esta instalación (o en una ubicación específica que conserve la misma configuración de proxy), validar con `nginx -t` y recargar según los permisos del titular. No cambiar los límites globales ni los servidores virtuales de otras apps. Sin este ajuste, el proxy puede responder 413 antes de que la app procese una foto válida.

Si se compila en staging y después se mueve `.next` al directorio de producción, ejecutar antes del traslado `node scripts/prepare-build.mjs .next /srv/<proyecto>/node_modules` desde staging. Turbopack puede crear aliases de dependencias externas como `sharp` con enlaces relativos que se rompen al cambiar la profundidad del build. El script fija esos enlaces a las dependencias de esta instalación y rechaza destinos ajenos. Probar una copia física del build a la profundidad de producción y el endpoint de precarga, no solo el build dentro de staging. No compartir un build entre instalaciones ni sus directorios node_modules.

Las fotos de prueba no entran en la galería ni en el feed real. La limpieza conserva referencias si Cloudinary no confirma todos los borrados. El ZIP devuelve error si no pudo descargar alguna foto, para evitar entregar una copia incompleta como exitosa.

## Agregar otro evento

Repetir el procedimiento con otro directorio, puerto, servicio, slug, host y contraseña. Se puede reutilizar `DATABASE_URL` y Cloudinary porque las relaciones y carpetas se separan por slug.

Antes de iniciar el segundo clon:

```bash
grep -E '^(EVENT_SLUG|DEPLOYMENT_ID|EVENT_HOSTNAME)=' /srv/qr-wedding/daniela-miguel/.env.local
grep -E '^(EVENT_SLUG|DEPLOYMENT_ID|EVENT_HOSTNAME)=' /srv/qr-wedding/otro-evento/.env.local
```

Un reset, borrado o reinicio del primer clon no debe ejecutar comandos sobre el directorio, servicio o evento del segundo.

## Verificación del primer deploy real

1. El subdominio nuevo abre `/admin` y muestra setup inicial.
2. En `public_qr`, `/` muestra la portada; cargar fotos respeta ventana/pausa y galería respeta revelado.
3. `/upload`, `/live` y `/galeria` funcionan para ese slug.
4. El QR de prueba permite subir y limpiar una foto.
5. Un segundo clon no ve fotos, sesiones, RSVP, QR ni configuración del primero.
6. Reiniciar o resetear el primero conserva disponible el segundo.
7. Registrar un slug, despliegue o subdominio duplicado se rechaza.
8. La cámara funciona desde un celular con HTTPS real.

También verificar logs, certificados, backups de Neon y límites de Cloudinary. Este entorno no puede validar proxy, DNS, systemd, HTTPS ni cámara real.
