# Instalación cumple-rodolfo

- Rama: `cumple-rodolfo`.
- Dominio: `cumple-rodolfo.sheratan.tech`.
- Directorio confirmado: `/srv/cumple-rodolfo`.
- Base y rol PostgreSQL exclusivos: `cumple_rodolfo`.
- Slug: `cumple-rodolfo`; deployment ID: `cumple-rodolfo-vps-01`.
- Servicio: `cumple-rodolfo`, usuario `qr-cumple-rodolfo`.
- Puerto privado: `127.0.0.1:3102`.
- Node 22.23.5 propio: `/opt/cumple-rodolfo/node-v22.23.5-linux-x64`.
- Cloudinary compartido; los recursos se separan por el slug del evento.

El servicio usa `--hostname localhost` y
`NODE_OPTIONS=--dns-result-order=ipv4first` para mantener IPv4 local y
reescrituras internas correctas detrás de HTTPS.

La primera publicación se prepara en `/home/adminn/cumple-rodolfo-deploy/app`.
Se compila antes de instalar el servicio; el titular ejecuta después
`sudo bash /home/adminn/cumple-rodolfo-deploy/install.sh`.
El instalador crea únicamente los recursos nuevos, ejecuta las migraciones
contra la nueva base y solicita su propio certificado con Certbot. Rechaza
directorios, usuarios, bases, puertos o configuraciones existentes. No usarlo
para actualizaciones posteriores ni modificar servicios de la boda.

Las contraseñas se generan para esta instalación y no se guardan en Git.
El entorno queda en `.env.local`, permisos 640 y grupo exclusivo del servicio.
El archivo `.deploy/REVISION` registra la revisión instalada.

Después de instalar, entrar a `/admin` y completar el setup con la fecha real,
el contacto y el modo de acceso. Para mostrar la invitación en `/`, elegir
**Invitaciones**. En modo **QR público**, `/` muestra una portada breve con
nombre, imagen y accesos a carga y galería; respeta la ventana de carga,
las pausas y el revelado. Sin evento configurado o durante su eliminación,
la portada responde 404. El enlace compartido incluye vista previa con
foto de cumpleaños, título y descripción propios de esta rama.
Los textos, horarios e imágenes son genéricos y deben revisarse antes de
compartir invitaciones reales. Las fotos de stock están documentadas en
[cumple-rodolfo-photos.md](cumple-rodolfo-photos.md).

En futuras actualizaciones, conservar el entorno y respaldar esta base con
`pg_dump -Fc` antes de migrar. Conservar el código/build anterior y reiniciar
solo `cumple-rodolfo`. Cambiar de rama no revierte la base de datos.
