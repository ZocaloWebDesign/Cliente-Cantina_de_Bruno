# Propuesta para La Cantina de Bruno

Muestra de cómo podría ser su web, armada por Zócalo.
Publicada en https://propuesta-cantina-bruno.vercel.app

## Qué hay
- `propuesta/` — la página (HTML, CSS y JS, sin instalación)
- `relevamiento.md` — todo lo que juntamos del local (interno, no mandar al cliente)
- Los dos PDF: vertical (celular) y horizontal (computadora)

## Verla en tu compu
```
python3 -m http.server 5230 --directory propuesta
```
Abrir http://localhost:5230

## Modificarla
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
- Colores del cliente: bordó, verde, rojo, blanco y negro.
- Logo de Zócalo en blanco o negro según el fondo; "Zócalo" en Inter junto al logo.

## Pendiente
- Precios y carta de vinos vigentes (los actuales salen de una carta publicada meses atrás).
- Fotos de Ciro, Emilia Mernes y Graciela Borges, y permiso para la de Messi.
- Historia del local y logo en buena calidad.
- Pasar a un hosting que permita uso comercial y bajar el enlace cuando se cierre la propuesta.
