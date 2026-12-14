"use strict";

class Etapa {
    constructor() {
        this.xml = null;

        const inputArchivo = document.getElementById("archivoXML");
        if (inputArchivo) {
            inputArchivo.addEventListener("change", this.cargarArchivo.bind(this));
        }
    }

    cargarArchivo(evento) {
        const archivo = evento.target.files[0];
        if (!archivo) {
            return;
        }

        const lector = new FileReader();
        lector.onload = (e) => {
            const parser = new DOMParser();
            this.xml = parser.parseFromString(e.target.result, "text/xml");
            this.procesarXML();
        };
        lector.readAsText(archivo);
    }

    actualizarTitulo() {
        const numero = $(this.xml).find("numero").text();
        const nombre = $(this.xml).find("nombre").text();
        const fecha = $(this.xml).find("fecha").text();

        $("main > h2").text(`Etapa ${numero}: ${nombre} (${fecha})`);
    }

    generarInformacionGeneral() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Datos"));

        const longitud = $(this.xml).find("longitud_distancia");
        const desnivel = $(this.xml).find("desnivel");
        const tiempoGanador = $(this.xml).find("tiempo_ganador").text();

        const salida = $(this.xml).find("lugar_salida > coordenadas");
        const meta = $(this.xml).find("lugar_meta > coordenadas");

        const listaDatos = $("<ul></ul>");
        listaDatos.append(
            $("<li></li>").text(`Longitud: ${longitud.text()} ${longitud.attr("unidad")}`),
            $("<li></li>").text(`Desnivel: ${desnivel.text()} ${desnivel.attr("unidad")}`),
            $("<li></li>").text(`Tiempo del ganador: ${tiempoGanador}`),
            $("<li></li>").text(`Coordenadas de salida: Latitud ${salida.find("latitud").text()}°, Longitud ${salida.find("longitud_coordenadas").text()}°, Altitud ${salida.find("altitud").text()} m`),
            $("<li></li>").text(`Coordenadas de meta: Latitud ${meta.find("latitud").text()}°, Longitud ${meta.find("longitud_coordenadas").text()}°, Altitud ${meta.find("altitud").text()} m`)
        );
        seccion.append(listaDatos);

        seccion.append($("<h4></h4>").text("Referencias"));
        const listaRef = $("<ul></ul>");
        $(this.xml).find("referencias > referencia").each((_, el) => {
            const url = $(el).text();
            const enlace = $("<a></a>")
                .attr("href", url)
                .attr("target", "_blank")
                .attr("rel", "noopener noreferrer")
                .text(url);
            listaRef.append($("<li></li>").append(enlace));
        });
        seccion.append(listaRef);

        $("main").append(seccion);
    }

    generarClasificaciones() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Clasificaciones"));

        const tipos = [
            { etiqueta: "clasificacion_etapa", titulo: "Clasificación de la etapa" },
            { etiqueta: "clasificacion_general", titulo: "Clasificación general" },
            { etiqueta: "clasificacion_equipos", titulo: "Clasificación general por equipos" }
        ];

        tipos.forEach(tipo => {
            seccion.append($("<h4></h4>").text(tipo.titulo));
            const lista = $("<ol></ol>");
            $(this.xml).find(`${tipo.etiqueta} > *`).each((_, el) => {
                const puesto = $(el);
                const infoExtra = puesto.attr("tiempo") || puesto.attr("diferencia") || "";
                const texto = infoExtra ? `${puesto.text()} (${infoExtra})` : puesto.text();
                lista.append($("<li></li>").text(texto));
            });
            seccion.append(lista);
        });

        $("main").append(seccion);
    }

    generarMultimedia() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Multimedia"));

        $(this.xml).find("galeria_fotografias > fotografia").each((i, el) => {
            const ruta = $(el).text();
            const img = $("<img>")
                .attr("src", ruta)
                .attr("alt", `Fotografía ${i + 1} de la etapa 2`);
            seccion.append(img);
        });

        $(this.xml).find("galeria_videos > video").each((_, el) => {
            const ruta = $(el).text();
            const video = $("<video></video>")
                .attr("controls", "controls")
                .attr("width", "640")
                .attr("height", "480");
            const source = $("<source>")
                .attr("src", ruta)
                .attr("type", "video/mp4");
            video.append(source);
            seccion.append(video);
        });

        $(this.xml).find("galeria_sonidos > sonido").each((_, el) => {
            const ruta = $(el).text();
            const audio = $("<audio></audio>").attr("controls", "controls");
            const source = $("<source>")
                .attr("src", ruta)
                .attr("type", "audio/mpeg");
            audio.append(source);
            seccion.append(audio);
        });

        $("main").append(seccion);
    }

    generarAltimetria() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Altimetría"));

        const img = $("<img>")
            .attr("src", "xml/altimetria.svg")
            .attr("alt", "Gráfico de altimetría de la etapa 2")
            .attr("width", "640")
            .attr("height", "320");

        seccion.append(img);
        $("main").append(seccion);
    }

    procesarXML() {
        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();

        const cargadorKML = new CargadorKML("xml/etapa.kml");
        cargadorKML.leerArchivoKML();

        this.limpiarSelector();
    }

    limpiarSelector() {
        $("label[for='archivoXML']").remove();
        $("#archivoXML").remove();
    }
}

class CargadorKML {
    constructor(ruta_kml) {
        this.ruta_kml = ruta_kml;
        this.xml = null;
        this.puntos_kml = [];
        this.salida = null;
    }

    async leerArchivoKML() {
        try {
            const respuesta = await fetch(this.ruta_kml);
            this.xml = await respuesta.text();
            this.procesarArchivoKML();
            this.insertarCapaKML();
        } catch (error) {
            $("main").append($("<p></p>").text("No se pudo cargar el archivo KML del recorrido."));
        }
    }

    procesarArchivoKML() {
        const parser = new DOMParser();
        const kmlDoc = parser.parseFromString(this.xml, "text/xml");

        // Extraer el punto de salida (Placemark llamado "Salida")
        $(kmlDoc).find("Placemark").each((_, placemark) => {
            const nombre = $(placemark).find("name").first().text().trim();
            if (nombre === "Salida") {
                const coords = $(placemark).find("Point > coordinates").text().trim().split(",");
                // KML usa longitud,latitud; Leaflet usa [latitud, longitud]
                this.salida = [parseFloat(coords[1]), parseFloat(coords[0])];
            }
        });

        // Extraer todos los puntos de la ruta desde LineString
        this.puntos_kml = [];
        const lineaTexto = $(kmlDoc).find("LineString > coordinates").text().trim();
        if (lineaTexto) {
            const lineas = lineaTexto.split(/\s+/);
            lineas.forEach(punto => {
                const partes = punto.split(",");
                if (partes.length >= 2) {
                    this.puntos_kml.push([parseFloat(partes[1]), parseFloat(partes[0])]);
                }
            });
        }

        if (!this.salida && this.puntos_kml.length > 0) {
            this.salida = this.puntos_kml[0];
        }
    }

    insertarCapaKML() {
        if (!this.salida || this.puntos_kml.length === 0) {
            return;
        }

        $("main").append($("<h3></h3>").text("Mapa dinámico"));
        const contenedorMapa = document.createElement("div");
        $("main").append(contenedorMapa);

        const mapa = L.map(contenedorMapa).setView(this.salida, 8);

        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: "&copy; OpenStreetMap"
        }).addTo(mapa);

        L.marker(this.salida).addTo(mapa).bindPopup("Salida: Mónaco");

        L.polyline(this.puntos_kml, {
            color: "red",
            weight: 4
        }).addTo(mapa);
    }
}

const etapa = new Etapa();