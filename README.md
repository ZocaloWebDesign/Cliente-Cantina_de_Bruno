# La Cantina de Bruno — Zócalo

Dos cosas distintas en este repo:

- **`web/`** — la web del restaurante (HTML, CSS y JS, sin instalación). **Todavía no está publicada.**
- **`propuesta/`** — la presentación de venta para el cliente (no es la web: son 17 hojas
  que muestran cómo sería). Publicada en https://propuesta-cantina-bruno.vercel.app

## Qué hay
- `web/` — la web del restaurante
- `web02/` — segundo diseño de la web (editorial, reserva por WhatsApp), en desarrollo: es la que se va ajustando
- `propuesta/` — la presentación (de ahí salen los PDF)
- `relevamiento.md` — todo lo que juntamos del local (interno, no mandar al cliente)
- Los dos PDF: vertical (celular) y horizontal (computadora)

## Verla en tu compu
```
python3 -m http.server 5230 --directory web          # la web
python3 -m http.server 5231 --directory propuesta    # la presentación
```
Abrir http://localhost:5230 (web) o http://localhost:5231 (presentación)

## La web (`web/`)
- Textos y estructura en `web/index.html`, estilos en `web/estilo.css`, menú y movimiento en `web/app.js`.
- Fotos en `web/fotos/` en `.webp`; platos destacados (PNG sin fondo) en `web/fotos/platos/`, fotos de la carta en `web/fotos/carta/`.
- El scroll suave usa Lenis (`web/lenis/`, ya incluido, no hay que instalar nada).
- Tiene `<meta name="robots" content="noindex,nofollow">`: **sacarlo antes de publicarla
  en el dominio final**, si no Google no la va a mostrar.
- Para publicarla: subir el contenido de `web/` a un hosting que permita uso comercial.

## Modificar la propuesta
1. `git pull` antes de empezar.
2. Textos en `propuesta/index.html`, estilos en `estilo.css`, carta y movimiento en `app.js`.
   Al cambiar CSS o JS, subir el número `?v=` en `index.html`.
3. `git add -A && git commit -m "qué cambiaste" && git push`

**El push no actualiza la web publicada.** Para publicar hay que desplegar `propuesta/`
al proyecto de Vercel `propuesta-cantina-bruno`:
```
cd propuesta && vercel link --project propuesta-cantina-bruno && vercel deploy --prod
```

## PDF
No se regeneran solos. Con el servidor local andando, imprimir desde Chrome sin
encabezados `?vertical` (celular) y `?pdf` (computadora).

## Reglas acordadas
- Colores: los del logo — verde #027526, rojo #FD0200, negro #1A1915 y blanco — con una sola variante de cada uno.
- Logo de Zócalo en blanco o negro según el fondo; "Zócalo" en Inter junto al logo.

## Pendiente
- Precios y carta de vinos vigentes (los actuales salen de una carta publicada meses atrás).
- Fotos de Ciro, Emilia Mernes y Graciela Borges, y permiso para la de Messi.
- Historia del local y logo en buena calidad.
- Publicar `web/` en un hosting que permita uso comercial (y sacarle el `noindex`).
- Bajar el enlace de la propuesta en Vercel cuando se cierre.
