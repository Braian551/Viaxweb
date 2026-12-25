# Viaxweb

## Regla obligatoria de reutilizacion

Para mantener arquitectura limpia y evitar errores de integracion, en este proyecto es obligatorio reutilizar utilidades y componentes existentes.

### Politica

1. No crear componentes nuevos si ya existe uno que cubre el caso.
2. No duplicar logica de transformacion de datos en paginas.
3. Para recursos R2 (imagenes, comprobantes, fotos), usar siempre `getR2ImageUrl` desde `src/utils/r2Images.js`.
4. Si un modulo necesita ajuste, primero se corrige la utilidad compartida y luego se reutiliza en todas las pantallas.

### Ejemplo obligatorio (R2)

- Correcto: `getR2ImageUrl(comprobante_url)`
- Incorrecto: construir manualmente `.../r2_proxy.php?key=...` dentro de cada pagina.

### Objetivo

- Reducir bugs por URLs mal formadas.
- Evitar comportamientos distintos entre vistas.
- Mantener codigo limpio, consistente y facil de mantener.

## Revisión de conductores

El panel de empresa muestra la vinculación y la verificación del perfil por separado. Para conductores vinculados permite consultar archivos, corregir datos de licencia y vehículo y solicitar correcciones. Al cambiar datos se suspende la disponibilidad hasta una nueva aprobación. Los archivos se actualizan desde el perfil del conductor.

Las tarjetas de revisión muestran acciones compactas con iconos y etiquetas accesibles. Los datos y archivos se consultan en una ventana con secciones independientes. Los documentos se previsualizan como imágenes o PDF dentro de la ventana y se pueden abrir o descargar con la sesión de empresa activa. La edición de datos también se realiza en una ventana. En pantallas estrechas, el estado se coloca debajo de la identidad y los botones se ajustan al espacio disponible. La aprobación permanece deshabilitada mientras falten datos o documentos.

El estado mostrado en los filtros se obtiene de la verificación actual. Una solicitud pendiente conserva ese estado aunque exista una vinculación previa. La vinculación por sí sola no indica aprobación de documentos.

## Despliegue web con GitHub Actions

El flujo compila cada cambio en `main`. Para desplegar el sitio web con autorización del usuario, ejecuta el flujo manualmente con la opción `deploy` o incluye `[deploy-web]` en el mensaje del commit publicado. La publicación usa las credenciales SSH configuradas en Actions y solo actualiza el sitio web. El flujo activa un release bajo `/srv/viax/web/current`, comprueba el dominio público y restaura el enlace anterior si la verificación falla.
