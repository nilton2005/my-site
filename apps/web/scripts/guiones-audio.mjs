// Guiones completos para recorrido guiado de más de 3 minutos.
// Cada segmento se sintetiza por separado en PCM para obtener marcas de tiempo exactas al milisegundo
// y apuntar con precisión al elemento textual o de laboratorio mencionado.

export const GUIONES = {
  "prueba-5s": {
    slug: "prueba-5s",
    idioma: "es",
    voz: "Sulafat",
    estilo: "calm, warm, unhurried editorial narrator speaking in clear Latin American Spanish, peaceful radio essay",
    texto: "Hola, bienvenido a mi diario técnico. Aquí abrimos las herramientas por dentro, paso a paso y sin prisa.",
  },
  "donde-guarda-git": {
    slug: "donde-guarda-git",
    idioma: "es",
    voz: "Sulafat",
    estilo: "calm, warm, unhurried editorial narrator speaking in clear Latin American Spanish, peaceful radio essay, steady pacing",
    segmentos: [
      {
        texto:
          "Cuando ejecutas git add hola punto j s en tu terminal, parece que el archivo simplemente entra a Git. Pero, ¿a dónde va exactamente?",
        bloque: { tag: "p", texto: "git add hola.js" },
        apuntar: { dentro: "code", texto: "git add hola.js" },
      },
      {
        texto:
          "Si abres la carpeta oculta punto git, encontrarás el directorio objects lleno de subcarpetas de dos caracteres y archivos con nombres de treinta y ocho.",
        bloque: { tag: "p", texto: "git add hola.js" },
        apuntar: { dentro: "code", texto: "objects/" },
      },
      {
        texto:
          "La respuesta corta es esta: Git es una base de datos clave-valor. El valor es el contenido de tu archivo, y la clave es un hash.",
        bloque: { tag: "p", texto: "base de datos clave-valor" },
        apuntar: { dentro: "strong", texto: "Git es una base de datos clave-valor" },
        accion: "huella:0",
      },
      {
        texto:
          "Mira la prensa en la mesa de ensayo: la etiqueta hola punto j s se queda fuera, y solo la hoja con el contenido pasa por la prensa.",
        bloque: { sel: "[data-lab-huella]" },
        apuntar: { sel: ".mesa-escena" },
        accion: "huella:1",
      },
      {
        texto:
          "En realidad, Git separa el nombre y el contenido en dos piezas. El contenido va a un objeto de tipo blob; el nombre lo guardará después un tree.",
        bloque: { tag: "p", texto: "objeto de tipo" },
        apuntar: { dentro: "strong", texto: "blob" },
      },
      {
        texto:
          "Por eso, si ejecutas c p hola punto j s copia punto j s para duplicar el archivo con otro nombre, el contenido no cambia en absoluto.",
        bloque: { tag: ".codigo", texto: "cp hola.js copia.js" },
        apuntar: { dentro: ".line", texto: "cp hola.js copia.js" },
        accion: "huella:2",
      },
      {
        texto:
          "Y al pedirle el hash a ambos archivos con git hash-object, obtienes exactamente la misma huella que empieza por ocho cuatro siete dos: Git no guarda nada nuevo.",
        bloque: { tag: ".codigo", texto: "cp hola.js copia.js" },
        apuntar: { dentro: ".line", texto: "8472c73b5ad6a5727750f015fbff152a72ecea74" },
      },
      {
        texto:
          "Para calcular esa clave, Git no pasa tu texto solo. Antes le antepone una cabecera con la palabra blob, el tamaño de veintiún bytes y un byte nulo.",
        bloque: { tag: ".codigo", texto: "blob 21\\0" },
        apuntar: { dentro: ".line", texto: "blob 21\\0" },
      },
      {
        texto:
          "De hecho, puedes comprobarlo sin usar Git: pasa esa cadena completa por sha1sum en tu terminal y obtendrás exactamente los mismos cuarenta caracteres.",
        bloque: { tag: ".codigo", texto: "sha1sum" },
        apuntar: { dentro: ".line", texto: "sha1sum" },
      },
      {
        texto:
          "Un detalle importante si trabajas en Windows: los saltos de línea C R L F agregan un byte extra y cambian el hash; por eso usamos printf en el ejemplo.",
        bloque: { sel: ".nota" },
        apuntar: { sel: ".nota" },
      },
      {
        texto:
          "Por dentro, SHA uno sigue tres pasos claros. Primero el relleno: completa el mensaje de veintinueve bytes hasta formar un bloque exacto de quinientos doce bits.",
        bloque: { tag: "ol", texto: "Relleno." },
        apuntar: { dentro: "li", texto: "Relleno." },
      },
      {
        texto:
          "Segundo, las rondas: toma cinco palabras de treinta y dos bits, de la A a la E, y las mezcla con el bloque durante ochenta rondas seguidas.",
        bloque: { tag: "ol", texto: "Rondas." },
        apuntar: { dentro: "li", texto: "Rondas." },
      },
      {
        texto:
          "Tercero, el resultado: al terminar, suma esas cinco palabras a los valores iniciales. Juntas suman ciento sesenta bits, es decir, cuarenta caracteres hexadecimales.",
        bloque: { tag: "ol", texto: "Resultado." },
        apuntar: { dentro: "li", texto: "Resultado." },
      },
      {
        texto:
          "Además de ser determinista, este algoritmo tiene efecto avalancha: basta cambiar el más mínimo detalle del contenido para que la huella resultante sea irreconocible.",
        bloque: { tag: "p", texto: "efecto avalancha" },
        apuntar: { dentro: "strong", texto: "efecto avalancha" },
      },
      {
        texto:
          "Fíjate en esta línea: cambiamos la h minúscula por una H mayúscula en Hola, y treinta y ocho de los cuarenta caracteres del hash cambian de golpe.",
        bloque: { tag: ".codigo", texto: "1205862a36ce6a8828b9e4072113870b3be8df7b" },
        apuntar: { dentro: ".line", texto: "Hola" },
        accion: "huella:3",
      },
      {
        texto:
          "Si en algún momento quieres leer más sobre el origen de SHA uno sin interrumpir la lectura, puedes abrir la nota desplegable de historia aquí en el texto.",
        bloque: { tag: "p", texto: "curiosidad" },
        apuntar: { dentro: ".dato-boton", texto: "historia" },
      },
      {
        texto:
          "Hasta aquí solo calculamos el hash. Al añadir la bandera guion w a git hash-object, Git finalmente escribe el objeto comprimido dentro de tu repositorio.",
        bloque: { tag: ".codigo", texto: "ls .git/objects/84/" },
        apuntar: { dentro: ".line", texto: "git hash-object -w hola.js" },
      },
      {
        texto:
          "En lugar de amontonar miles de archivos en un solo lugar, Git divide el espacio en doscientas cincuenta y seis carpetas posibles, desde cero cero hasta efe efe.",
        bloque: { tag: "p", texto: "256 carpetas posibles" },
        apuntar: { dentro: "code", texto: "00" },
      },
      {
        texto:
          "En el segundo ensayo puedes verlo paso a paso. El primer carácter de nuestra huella es ocho, así que Git abre la repisa número ocho del mueble.",
        bloque: { sel: "[data-lab-cajones]" },
        apuntar: { sel: ".huella .uno" },
        accion: "cajones:2",
      },
      {
        texto:
          "Y el segundo carácter es cuatro, que señala el cajón cuatro. Allí dentro, en la carpeta ocho cuatro, queda guardado el archivo con los treinta y ocho dígitos restantes.",
        bloque: { sel: "[data-lab-cajones]" },
        apuntar: { sel: ".huella .dos" },
        accion: "cajones:3",
      },
      {
        texto:
          "Antes de seguir, vale la pena detenerse en esta pregunta: ¿quién decide en qué carpeta va cada objeto para que todas se llenen casi por igual?",
        bloque: { sel: ".pausa" },
        apuntar: { sel: ".pausa .pregunta" },
      },
      {
        texto:
          "Aquí tienes el mapa completo en tres pasos: tu archivo solo aporta contenido, el hash firma la cabecera más ese texto, y el guardado lo ubica en su carpeta.",
        bloque: { sel: ".tabla" },
        apuntar: { sel: ".tabla" },
      },
      {
        texto:
          "Cuando termines de probar los comandos en tu propia máquina, el siguiente artículo abre ese archivo comprimido con git cat-file para ver qué hay exactamente adentro.",
        bloque: { tag: "p", texto: "git cat-file" },
        apuntar: { dentro: "code", texto: "git cat-file" },
      },
    ],
  },
  "where-git-stores-your-code": {
    slug: "where-git-stores-your-code",
    idioma: "en",
    voz: "Sulafat",
    estilo: "calm, warm, unhurried editorial narrator speaking in clear natural English, peaceful radio essay, steady pacing",
    segmentos: [
      {
        texto:
          "When you run git add hola dot j s in your terminal, it feels like the file simply enters Git. But where does it actually go?",
        bloque: { tag: "p", texto: "git add hola.js" },
        apuntar: { dentro: "code", texto: "git add hola.js" },
      },
      {
        texto:
          "If you peek inside the hidden dot git folder, you'll find an objects directory filled with two-character folders and files with thirty-eight-character names.",
        bloque: { tag: "p", texto: "git add hola.js" },
        apuntar: { dentro: "code", texto: "objects/" },
      },
      {
        texto:
          "The short answer is this: Git is a key-value database. The value is the content of your file, and the key is a cryptographic hash.",
        bloque: { tag: "p", texto: "key-value database" },
        apuntar: { dentro: "strong", texto: "Git is a key-value database" },
        accion: "huella:0",
      },
      {
        texto:
          "Look at the press on the workbench: the hola dot j s name tag stays behind on the table, while only the content sheet goes through the press.",
        bloque: { sel: "[data-lab-huella]" },
        apuntar: { sel: ".mesa-escena" },
        accion: "huella:1",
      },
      {
        texto:
          "In fact, Git splits the name and the content into separate pieces. The content goes into an object of type blob; the name will live later in a tree.",
        bloque: { tag: "p", texto: "object of type" },
        apuntar: { dentro: "strong", texto: "blob" },
      },
      {
        texto:
          "That's why when you run c p hola dot j s copia dot j s to duplicate the file under a new name, the content itself has not changed at all.",
        bloque: { tag: ".codigo", texto: "cp hola.js copia.js" },
        apuntar: { dentro: ".line", texto: "cp hola.js copia.js" },
        accion: "huella:2",
      },
      {
        texto:
          "And when you ask git hash-object for both hashes, you get the exact same fingerprint starting with eight four seven two: Git stores nothing new.",
        bloque: { tag: ".codigo", texto: "cp hola.js copia.js" },
        apuntar: { dentro: ".line", texto: "8472c73b5ad6a5727750f015fbff152a72ecea74" },
      },
      {
        texto:
          "To compute that key, Git doesn't hash your text alone. It prepends a short header with the word blob, the size of twenty-one bytes, and a null byte.",
        bloque: { tag: ".codigo", texto: "blob 21\\0" },
        apuntar: { dentro: ".line", texto: "blob 21\\0" },
      },
      {
        texto:
          "You can verify this even without Git: pipe that exact string into sha1sum in your shell and the same forty hexadecimal characters come right out.",
        bloque: { tag: ".codigo", texto: "sha1sum" },
        apuntar: { dentro: ".line", texto: "sha1sum" },
      },
      {
        texto:
          "One quick note if you're on Windows: C R L F line endings add an extra byte and change the hash, which is why the example uses printf.",
        bloque: { sel: ".nota" },
        apuntar: { sel: ".nota" },
      },
      {
        texto:
          "Under the hood, SHA one follows three steady steps. First, padding: it expands the twenty-nine-byte message to fill one complete five-hundred-twelve-bit block.",
        bloque: { tag: "ol", texto: "Padding." },
        apuntar: { dentro: "li", texto: "Padding." },
      },
      {
        texto:
          "Second, rounds: it takes five thirty-two-bit words, labeled A through E, and mixes them with that block over eighty consecutive rounds.",
        bloque: { tag: "ol", texto: "Rounds." },
        apuntar: { dentro: "li", texto: "Rounds." },
      },
      {
        texto:
          "Third, the result: once the block finishes, those five words are added back to their starting values, yielding one hundred sixty bits, or forty hex characters.",
        bloque: { tag: "ol", texto: "Result." },
        apuntar: { dentro: "li", texto: "Result." },
      },
      {
        texto:
          "Beyond being deterministic, SHA one has a strong avalanche effect: the tiniest edit to the input produces a completely different fingerprint.",
        bloque: { tag: "p", texto: "avalanche effect" },
        apuntar: { dentro: "strong", texto: "avalanche effect" },
      },
      {
        texto:
          "Look closely at this command: we only change lowercase h to uppercase H in Hola, and thirty-eight out of the forty characters flip immediately.",
        bloque: { tag: ".codigo", texto: "1205862a36ce6a8828b9e4072113870b3be8df7b" },
        apuntar: { dentro: ".line", texto: "Hola" },
        accion: "huella:3",
      },
      {
        texto:
          "Whenever you're curious about the history of SHA one without losing your place, you can hover or tap the subtle history trigger right inside the prose.",
        bloque: { tag: "p", texto: "curious" },
        apuntar: { dentro: ".dato-boton", texto: "history" },
      },
      {
        texto:
          "So far we only computed the hash. Adding the dash w flag to git hash-object tells Git to actually write the compressed object into the repository.",
        bloque: { tag: ".codigo", texto: "ls .git/objects/84/" },
        apuntar: { dentro: ".line", texto: "git hash-object -w hola.js" },
      },
      {
        texto:
          "Instead of piling thousands of loose objects into a single directory, Git spreads them across two hundred fifty-six possible folders, from zero zero to f f.",
        bloque: { tag: "p", texto: "256 possible folders" },
        apuntar: { dentro: "code", texto: "00" },
      },
      {
        texto:
          "In the second lab you can walk through it step by step. The first character of our fingerprint is eight, so Git slides out shelf number eight.",
        bloque: { sel: "[data-lab-cajones]" },
        apuntar: { sel: ".huella .uno" },
        accion: "cajones:2",
      },
      {
        texto:
          "And the second character is four, pointing to drawer four. Inside folder eight four sits the object file named after the remaining thirty-eight characters.",
        bloque: { sel: "[data-lab-cajones]" },
        apuntar: { sel: ".huella .dos" },
        accion: "cajones:3",
      },
      {
        texto:
          "Before moving on, pause for a moment on this question: who decides which folder each object lands in so they end up balanced?",
        bloque: { sel: ".pausa" },
        apuntar: { sel: ".pausa .pregunta" },
      },
      {
        texto:
          "Here is the whole journey summarized in three rows: your file supplies content, the hash signs the header plus content, and storage picks the folder.",
        bloque: { sel: ".tabla" },
        apuntar: { sel: ".tabla" },
      },
      {
        texto:
          "Once you try the commands in an empty directory, the next article opens that compressed file with git cat-file to inspect what actually lives inside.",
        bloque: { tag: "p", texto: "git cat-file" },
        apuntar: { dentro: "code", texto: "git cat-file" },
      },
    ],
  },
};
