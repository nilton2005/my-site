// Cuenta en GoatCounter quién empezó a leer un artículo y quién lo terminó, una sola vez por navegador y artículo.
// Las visitas las cuenta GoatCounter solo (count.js, en Base.astro); aquí van dos eventos más:
//   lectura/comenzo/<id>  → estuvo 15 s con la pestaña visible y pasó de la introducción (llegó al primer h2)
//   lectura/termino/<id>  → llegó al cierre del artículo y estuvo al menos un tercio del tiempo de lectura
// No hay servidor propio: GoatCounter guarda los eventos y se ven en su panel, junto a las visitas.
// Sin count.js (en local, en las vistas previas o con un bloqueador) no se envía nada y no se marca nada.

type Evento = "comenzo" | "termino";

declare global {
  interface Window {
    goatcounter?: { count?: (datos: { path: string; title?: string; event?: boolean }) => void };
  }
}

const SEGUNDOS_COMENZO = 15;

const articulo = document.querySelector<HTMLElement>("[data-medir-lectura]");
if (articulo) {
  const id = articulo.dataset.medirLectura!;
  const titulo = articulo.dataset.titulo ?? id;
  const minutos = Number(articulo.dataset.minutos) || 1;
  const segundosTermino = Math.max(SEGUNDOS_COMENZO, Math.round((minutos * 60) / 3));

  const marca = (evento: Evento) => `lectura:${evento}:${id}`;
  const yaEnviado = (evento: Evento) => {
    try {
      return localStorage.getItem(marca(evento)) === "1";
    } catch {
      return false;
    }
  };
  const enviados = { comenzo: yaEnviado("comenzo"), termino: yaEnviado("termino") };

  const ROTULO: Record<Evento, string> = { comenzo: "Comenzó", termino: "Terminó" };
  const enviar = (evento: Evento) => {
    const contar = window.goatcounter?.count;
    if (!contar) return; // count.js aún no cargó (o no está): se reintenta en el siguiente segundo
    contar({ path: `lectura/${evento}/${id}`, title: `${ROTULO[evento]}: ${titulo}`, event: true });
    enviados[evento] = true;
    try {
      localStorage.setItem(marca(evento), "1");
    } catch {}
  };

  if (!(enviados.comenzo && enviados.termino)) {
    let pasoIntroduccion = false;
    let llegoAlFinal = false;

    // Tiempo con la pestaña visible, medido con el reloj y no contando vueltas del temporizador: el navegador
    // retrasa los temporizadores cuando la página está ocupada, y contar vueltas mediría de menos.
    let acumulado = 0;
    let visibleDesde: number | null = document.visibilityState === "visible" ? performance.now() : null;
    const segundosVisibles = () => (acumulado + (visibleDesde === null ? 0 : performance.now() - visibleDesde)) / 1000;

    const revisar = () => {
      const segundos = segundosVisibles();
      if (!enviados.comenzo && pasoIntroduccion && segundos >= SEGUNDOS_COMENZO) enviar("comenzo");
      if (!enviados.termino && llegoAlFinal && segundos >= segundosTermino) {
        if (!enviados.comenzo) enviar("comenzo");
        enviar("termino");
      }
      if (enviados.comenzo && enviados.termino) clearInterval(reloj);
    };

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        visibleDesde ??= performance.now(); // si ya estaba visible, no se pierde lo que lleva
      } else {
        revisar(); // quien se va justo al cumplir el tiempo también cuenta
        if (visibleDesde !== null) acumulado += performance.now() - visibleDesde;
        visibleDesde = null;
      }
    });

    const observar = (el: Element | null, alVerlo: () => void) => {
      if (!el) return;
      const vigia = new IntersectionObserver(([entrada]) => {
        // visible, o ya quedó por encima de la pantalla (alguien que saltó con el índice)
        if (entrada.isIntersecting || entrada.boundingClientRect.top < 0) {
          alVerlo();
          vigia.disconnect();
          revisar();
        }
      });
      vigia.observe(el);
    };
    observar(articulo.querySelector(".prosa h2"), () => (pasoIntroduccion = true));
    observar(articulo.querySelector(".cierre"), () => {
      llegoAlFinal = true;
      pasoIntroduccion = true;
    });

    // Se revisa cada segundo y, por si el navegador frena el temporizador, también al hacer scroll y al irse.
    const reloj = setInterval(revisar, 1000);
    let ultimaRevision = 0;
    addEventListener(
      "scroll",
      () => {
        if (performance.now() - ultimaRevision < 500) return;
        ultimaRevision = performance.now();
        revisar();
      },
      { passive: true },
    );
    addEventListener("pagehide", revisar);
  }
}

export {};
