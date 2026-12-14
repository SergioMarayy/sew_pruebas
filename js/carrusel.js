"use strict";

class Carrusel {
    constructor(busqueda) {
        this.busqueda = busqueda;
        this.actual = 0;
        this.maximo = 4;
        this.fotos = [];
    }

    getFotografias() {
        const flickrAPI = "https://api.flickr.com/services/feeds/photos_public.gne?jsoncallback=?";

        $.getJSON(flickrAPI, {
            tags: this.busqueda,
            tagmode: "any",
            format: "json"
        })
        .done((datos) => {
            this.procesarJSONFotografias(datos);
            this.mostrarFotografias();
        });
    }

    procesarJSONFotografias(datos) {
        this.fotos = [];
        if (datos && datos.items) {
            for (let i = 0; i <= this.maximo && i < datos.items.length; i++) {
                const item = datos.items[i];
                this.fotos.push({
                    url: item.media.m.replace("_m.", "_z."),
                    titulo: item.title && item.title.trim() !== "" ? item.title : "Instantánea de La Vuelta 2026"
                });
            }
        }
    }

    mostrarFotografias() {
        if (this.fotos.length === 0) {
            return;
        }

        const articulo = $("<article></article>");
        const encabezado = $("<h2></h2>").text("Instantáneas de LaVuelta");
        const imagen = $("<img>")
            .attr("src", this.fotos[this.actual].url)
            .attr("alt", this.fotos[this.actual].titulo);

        articulo.append(encabezado, imagen);
        $("main").append(articulo);

        setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    cambiarFotografia() {
        if (this.actual < this.maximo && this.actual < this.fotos.length - 1) {
            this.actual++;
        } else {
            this.actual = 0;
        }

        $("article h2 + img")
            .attr("src", this.fotos[this.actual].url)
            .attr("alt", this.fotos[this.actual].titulo);
    }
}

const carrusel = new Carrusel("ciclismo");
carrusel.getFotografias();