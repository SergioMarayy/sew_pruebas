"use strict";

class Noticias {
    constructor(busqueda) {
        this.busqueda = busqueda;
        this.url = "https://api.thenewsapi.com/v1/news/all";
        this.noticias = [];
    }

    async buscar() {
        const apiToken = "VYE95TeSdK0Gpn6fG6HcBJ7piKvoK7lbwcEU9Tqq";
        const endpoint = `${this.url}?api_token=${apiToken}&search=${encodeURIComponent(this.busqueda)}&language=es&limit=3`;

        try {
            const respuesta = await fetch(endpoint);
            const datos = await respuesta.json();
            this.procesarInformacion(datos);
            this.mostrarNoticias();
        } catch (error) {
            $("main").append($("<p></p>").text("No se pudieron cargar las noticias."));
        }
    }

    procesarInformacion(datos) {
        this.noticias = [];
        if (datos && datos.data) {
            datos.data.forEach(item => {
                this.noticias.push({
                    titular: item.title || "Noticia sin titular",
                    entradilla: item.description || item.snippet || "Sin descripción disponible.",
                    enlace: item.url,
                    fuente: item.source || "Fuente externa"
                });
            });
        }
    }

    mostrarNoticias() {
        const seccion = $("<section></section>");
        const encabezado = $("<h3></h3>").text("Noticias");
        seccion.append(encabezado);

        if (this.noticias.length === 0) {
            seccion.append($("<p></p>").text("No se encontraron noticias recientes para la búsqueda especificada."));
        } else {
            this.noticias.forEach(noticia => {
                const articulo = $("<article></article>");
                const h4 = $("<h4></h4>").text(noticia.titular);
                const pEntradilla = $("<p></p>").text(noticia.entradilla);
                const pEnlace = $("<p></p>").append(
                    $("<a></a>")
                        .attr("href", noticia.enlace)
                        .text(`Leer en ${noticia.fuente}`)
                );

                articulo.append(h4, pEntradilla, pEnlace);
                seccion.append(articulo);
            });
        }

        const carrusel = $("main > article");
        if (carrusel.length > 0) {
            carrusel.after(seccion);
        } else {
            $("main").append(seccion);
        }
    }
}

const noticias = new Noticias("ciclismo");
noticias.buscar();