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
- `andersen/ficha-larga.md`: la ficha larga corregida. La usan `andersen-objetivo` y `andersen-objetivo-corto`.

Fuentes de los datos 40 a 42 de la ficha larga (añadidos el 27 dic 2026):

- 40, la madre: su autobiografía, *El cuento de mi vida* («que yo no fui capaz de mitigar»), y la carta a Henriette Wulff del 16 de diciembre de 1833, en andersen.sdu.dk/liv/tidstavle/vis_e.html?aar=1833.
- 41, la familia de alcurnia: *El cuento de mi vida*, en los recuerdos del colegio.
- 42, La sirenita: publicada el 7 de abril de 1837, en andersen.sdu.dk/liv/tidstavle/vis_e.html?aar=1837.

## Edith Cowan

- `edith-cowan/ficha.md`: los 26 datos de la unidad `edith-cowan`. Fuentes: Ciudad de Greater Geraldton y ABC (la estatua), Parlamento de Australia Occidental, Australian Dictionary of Biography, biblioteca de Geraldton, National Museum of Australia y CBS (el billete). Los enlaces están en el doc «La receta en tres ciudades».
