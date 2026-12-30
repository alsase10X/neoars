# Pantalla de inicio: «Habla con Andersen»

Prueba de diseño de la pantalla que se abre al escanear el QR de una estatua. Un solo HTML con CSS y JavaScript, sin librerías.

- En la web: [alsase10x.github.io/neoars/urbano-pruebas/inicio/](https://alsase10x.github.io/neoars/urbano-pruebas/inicio/)
- Los tres puntos abren el panel para jugar con el fondo, la textura y el idioma. La combinación queda en la dirección.

| Parámetro | Valores |
| --- | --- |
| `figura` | `sentado` (de fábrica), `de-pie` |
| `fondo` | `bronce` (de fábrica), `aurora`, `atardecer`, `noche`, `oro`, `niebla` |
| `textura` | `grano` (de fábrica), `lisa`, `ondas` |
| `idioma` | `es` (de fábrica), `en` |
| `ajustes` | `0`: el panel enseña solo el idioma, como lo vería el visitante |

## Cómo está hecho

- **Fondo:** degradados que se mueven, dibujados en un canvas. Con «reducir movimiento» se quedan quietos.
- **Estatua:** imagen WebP con fondo transparente. Un filtro SVG le aplica en directo los cuatro tonos del fondo elegido (`duo`).
- **Otra estatua:** su imagen recortada en esta carpeta y una línea en `FIGURAS`. El nombre del título está en el HTML.
- **Otro fondo:** una línea en `FONDOS`.

## Pendiente

- «Hablar» y «Cuéntame un cuento» todavía no hacen nada.
- `andersen-de-pie.webp` sale de una captura de pantalla: es provisional, y no es una estatua real.
- Comprobar el origen y los derechos de la foto de `andersen-sentado.webp`, hecha a partir de `visor-3d/modelos/andersen2d/andersen-2d.png`.
