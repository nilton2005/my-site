// Contenido de los paneles opcionales <Dato /> de este artículo. Cada renglón admite HTML en línea.
// Verificado en la historia de git/git: README del primer commit (e83c516) y los commits d98b46f y 706bc53.

export const historia = [
  `<strong>7 de abril de 2005.</strong> Primer commit de Git. Su README decía: «The SHA1 hash is always the hash of the <em>compressed</em> object, not the original one». Es decir, lo contrario de lo que hace hoy.`,
  `<strong>20 de abril de 2005.</strong> Linus lo invierte en el commit <code>d98b46f</code>: «Do SHA1 hash <em>before</em> compression». Añade un programa, <code>convert-cache</code>, para convertir los repositorios que ya existían, porque todos sus hashes cambiaban.`,
  `<strong>Unas horas después.</strong> Commit <code>706bc53</code>: «Make "write_sha1_file()" exit early if the file already exists. Avoid the compression.» Con el hash primero, Git sabe si ya tiene el objeto antes de comprimirlo, y se ahorra ese trabajo.`,
  `<strong>¿Por qué el cambio?</strong> Linus no lo explica en el mensaje. Lo que se deduce del experimento de arriba: si el hash dependiera de los bytes comprimidos, el mismo contenido tendría un hash distinto con cada nivel de compresión o versión de zlib.`,
];
