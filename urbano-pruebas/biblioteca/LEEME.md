# Biblioteca

Piezas de texto que comparten varias unidades, para escribirlas una sola vez.

Una unidad cita una pieza en cualquiera de sus textos (identidad, contexto, prompt de la guía…) así:

    {{biblioteca:andersen/ficha}}

El intermediario la sustituye por el contenido de `biblioteca/andersen/ficha.md`, tal cual, antes de dársela a la app (`GET /unidad`, `GET /grupo`) o al modelo (`POST /`). El modelo recibe el mismo prompt que si estuviera escrito entero, y el historial guarda la misma huella. Si la pieza no existe, el intermediario da error en vez de mandar la cita sin sustituir.

## Andersen

- `andersen/ficha.md`: los 30 hechos (lo que va dentro de `<fuentes>`).
- `andersen/temas.md`: los cuatro temas del personaje.
- `andersen/monologos.md`: los tres monólogos.

Las usan las unidades `andersen-original`, `-claude`, `-deepseek`, `-cuentos` y `-cuentos-deepseek` (publicadas y de trabajo). Un cambio aquí llega a todas en unos 30 segundos, sin publicar nada.
