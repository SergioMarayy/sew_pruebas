"use strict";

/**
 * Clase que representa la información de una ciudad de la Vuelta Ciclista a España 2026.
 */
class Ciudad {
    /**
     * Constructor de la clase Ciudad.
     * @param {string} ciudad - Nombre de la ciudad.
     * @param {string} pais - País donde se ubica la ciudad.
     * @param {string} gentilicio - Gentilicio de sus habitantes.
     */
    constructor(ciudad, pais, gentilicio) {
        this.ciudad = ciudad;
        this.pais = pais;
        this.gentilicio = gentilicio;
        this.poblacion = 0;
        this.coordenadas = null;

        this.rellenarAtributos();
    }

    /**
     * Rellena el resto de atributos existentes: población y coordenadas del punto central.
     */
    rellenarAtributos() {
        this.poblacion = 39050;
        this.coordenadas = {
            latitud: 43.7384,
            longitud: 7.4246
        };
    }

    /**
     * Devuelve en forma de texto el nombre de la ciudad.
     */
    getCiudad() {
        return this.ciudad;
    }

    /**
     * Devuelve en forma de texto el nombre del país.
     */
    getPais() {
        return this.pais;
    }

    /**
     * Devuelve la información secundaria de la ciudad (gentilicio y población)
     * estructurada en una lista no ordenada de HTML5 dentro de una cadena de texto.
     */
    getInformacionSecundaria() {
        return `<ul>
            <li>Gentilicio: ${this.gentilicio}</li>
            <li>Población: ${this.poblacion} habitantes</li>
        </ul>`;
    }

    /**
     * Escribe en la primera sección del documento la información de las coordenadas
     * del punto elegido, añadiéndola como un nuevo párrafo.
     */
    escribeCoordenadas() {
        const primeraSeccion = document.querySelector("main section");
        if (primeraSeccion) {
            const parrafo = document.createElement("p");
            parrafo.textContent = `Coordenadas: Latitud ${this.coordenadas.latitud}°, Longitud ${this.coordenadas.longitud}°`;
            primeraSeccion.appendChild(parrafo);
        }
    }

        getMeteorologia() {
        const apiKey = "48242eece5ba3ba619520b6b2fb099b3";
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${this.coordenadas.latitud}&lon=${this.coordenadas.longitud}&mode=xml&units=metric&lang=es&appid=${apiKey}`;

        $.ajax({
            dataType: "xml",
            url: url,
            method: "GET",
            success: (datos) => {
                const info = this.procesarXML(datos);
                this.mostrarMeteorologia(info);
            },
            error: () => {
                $("main").append($("<p></p>").text("No se pudieron cargar los datos meteorológicos."));
            }
        });
    }

    procesarXML(datos) {
        const amanecerISO = $("sun", datos).attr("rise");
        const atardecerISO = $("sun", datos).attr("set");

        return {
            temperatura: $("temperature", datos).attr("value"),
            sensacion: $("feels_like", datos).attr("value"),
            humedad: $("humidity", datos).attr("value"),
            presion: $("pressure", datos).attr("value"),
            vientoVelocidad: $("wind speed", datos).attr("value"),
            vientoDireccion: $("wind direction", datos).attr("value") + "° (" + ($("wind direction", datos).attr("name") || "") + ")",
            amanecer: amanecerISO ? new Date(amanecerISO + "Z").toLocaleTimeString("es-ES") : "",
            atardecer: atardecerISO ? new Date(atardecerISO + "Z").toLocaleTimeString("es-ES") : "",
            icono: $("weather", datos).attr("icon"),
            descripcion: $("weather", datos).attr("value")
        };
    }

    mostrarMeteorologia(info) {
        const hoy = new Date();
        const dia = String(hoy.getDate()).padStart(2, "0");
        const mes = String(hoy.getMonth() + 1).padStart(2, "0");
        const anio = hoy.getFullYear();

        const seccion = $("<section></section>");
        const h3 = $("<h3></h3>").text(`El tiempo meteorológico hoy (${dia}/${mes}/${anio})`);
        const img = $("<img>")
            .attr("src", `https://openweathermap.org/img/wn/${info.icono}@2x.png`)
            .attr("alt", info.descripcion || "Icono meteorológico");

        const lista = $("<ul></ul>");
        lista.append(
            $("<li></li>").text(`Temperatura actual: ${info.temperatura} °C`),
            $("<li></li>").text(`Sensación térmica: ${info.sensacion} °C`),
            $("<li></li>").text(`Humedad: ${info.humedad} %`),
            $("<li></li>").text(`Presión atmosférica: ${info.presion} hPa`),
            $("<li></li>").text(`Velocidad del viento: ${info.vientoVelocidad} m/s`),
            $("<li></li>").text(`Dirección del viento: ${info.vientoDireccion}`),
            $("<li></li>").text(`Salida del sol: ${info.amanecer}`),
            $("<li></li>").text(`Puesta del sol: ${info.atardecer}`)
        );

        seccion.append(h3, img, lista);
        $("main").append(seccion);
    }
}

const ciudadSalida = new Ciudad("Mónaco", "Principado de Mónaco", "Monegasco");

const seccionCiudad = document.createElement("section");

const encabezadoCiudad = document.createElement("h3");
encabezadoCiudad.textContent = ciudadSalida.getCiudad() + " (" + ciudadSalida.getPais() + ")";
seccionCiudad.appendChild(encabezadoCiudad);
//informacion en la seccion
seccionCiudad.insertAdjacentHTML("beforeend", ciudadSalida.getInformacionSecundaria());

//secion despues de h2
const encabezadoMeteo = document.querySelector("main h2");
if (encabezadoMeteo) {
    encabezadoMeteo.insertAdjacentElement("afterend", seccionCiudad);
}
//parrafo
ciudadSalida.escribeCoordenadas();
ciudadSalida.getMeteorologia();