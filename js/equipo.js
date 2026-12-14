"use strict";

/**
 * Clase que representa a un ciclista de un equipo en La Vuelta 2026.
 */
class Ciclista {
    /**
     * Constructor de la clase Ciclista.
     * @param {string} nombre 
     * @param {string} apellidos 
     * @param {number} dorsal 
     * @param {string} fechaNacimiento 
     * @param {string} nacionalidad 
     * @param {string} codigoNacionalidad 
     */
    constructor(nombre, apellidos, dorsal, fechaNacimiento, nacionalidad, codigoNacionalidad) {
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.dorsal = dorsal;
        this.fechaNacimiento = fechaNacimiento;
        this.nacionalidad = nacionalidad;
        this.codigoNacionalidad = codigoNacionalidad;
    }

    /**
     * Devuelve el nombre completo del ciclista (formato: Nombre - Apellidos).
     */
    getNombreCompleto() {
        return `${this.nombre} - ${this.apellidos}`;
    }

    /**
     * Devuelve el dorsal del ciclista.
     */
    getDorsal() {
        return this.dorsal;
    }

    /**
     * Devuelve la fecha de nacimiento y la nacionalidad del ciclista (formato: fecha, nacionalidad).
     */
    getInformacionAdicional() {
        return `${this.fechaNacimiento}, ${this.nacionalidad}`;
    }
}

/**
 * Clase que representa la información de un equipo de la Vuelta Ciclista a España 2026.
 */
class Equipo {
    /**
     * Constructor de la clase Equipo.
     * @param {string} nombre
     * @param {string} codigoUCI 
     * @param {string} pais 
     */
    constructor(nombre, codigoUCI, pais) {
        this.nombre = nombre;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
        this.director = "";
        this.categoria = "";
        this.paginaWeb = "";
        this.alineacion = [];

        this.rellenarAtributos();
    }

    /**
     * Rellena el resto de atributos: director, categoría y dirección de la página web oficial.
     */
    rellenarAtributos() {
        this.director = "Bart Leysen";
        this.categoria = "UCI ProTeam";
        this.paginaWeb = "https://www.lavuelta.es/es/equipo/TUD/tudor-pro-cycling-team";
    }

    /**
     * Devuelve en forma de texto el nombre del equipo y su código UCI.
     */
    datosBasicos() {
        return `${this.nombre} (${this.codigoUCI})`;
    }

    /**
     * Devuelve en forma de texto el nombre del país al que representa el equipo.
     */
    getPais() {
        return this.pais;
    }

    /**
     * Devuelve la información secundaria del equipo (director y categoría)
     * estructurada en una lista no ordenada de HTML5 dentro de una cadena de texto.
     */
    getInformacionSecundaria() {
        return `<ul>
            <li>Director: ${this.director}</li>
            <li>Categoría: ${this.categoria}</li>
        </ul>`;
    }

    /**
     * Escribe en la primera sección del documento el enlace a la ficha del equipo en la página oficial de La Vuelta.
     */
    getPaginaWeb() {
        const primeraSeccion = document.querySelector("main section");
        if (primeraSeccion) {
            const parrafo = document.createElement("p");
            const enlace = document.createElement("a");
            enlace.href = this.paginaWeb;
            enlace.textContent = `Ficha oficial de ${this.nombre} en La Vuelta`;
            parrafo.appendChild(enlace);
            primeraSeccion.appendChild(parrafo);
        }
    }

    /**
     * Lee de forma asíncrona el fichero lavuelta.json y obtiene la alineación del equipo.
     */
    async leerEquipo() {
        try {
            const respuesta = await fetch("js/lavuelta.json");
            const datos = await respuesta.json();
            const datosEquipo = datos.equipos.find(equipo => equipo.codigo_uci === this.codigoUCI);

            if (datosEquipo && datosEquipo.corredores) {
                this.alinearCiclistas(datosEquipo.corredores);
                this.mostrarAlineacion();
            }
        } catch (error) {
            console.error("Error al leer lavuelta.json:", error);
        }
    }

    /**
     * Procesa la lista de corredores y almacena instancias de Ciclista en el atributo alineacion.
     * @param {Array} corredores - Lista de corredores del equipo extraídos del JSON.
     */
    alinearCiclistas(corredores) {
        corredores.forEach(c => {
            const ciclista = new Ciclista(
                c.nombre,
                c.apellidos,
                c.dorsal,
                c.fecha_nacimiento,
                c.nacionalidad,
                c.nacionalidad_codigo
            );
            this.alineacion.push(ciclista);
        });
    }

    /**
     * Muestra en el documento HTML la alineación ordenada ascendentemente por dorsal.
     */
    mostrarAlineacion() {
        // Ordenar ascendentemente según su dorsal
        this.alineacion.sort((a, b) => a.getDorsal() - b.getDorsal());

        // Localizar la sección que contiene el encabezado de alineación
        const secciones = document.querySelectorAll("main section");
        let seccionAlineacion = null;
        for (const seccion of secciones) {
            const h3 = seccion.querySelector("h3");
            if (h3 && h3.textContent.includes("Alineación")) {
                seccionAlineacion = seccion;
                break;
            }
        }

        if (seccionAlineacion) {
            this.alineacion.forEach(ciclista => {
                const article = document.createElement("article");

                const h4 = document.createElement("h4");
                h4.textContent = ciclista.getNombreCompleto();

                const img = document.createElement("img");
                img.src = "multimedia/iconoCiclista.png";
                img.alt = "Icono genérico de ciclista";
                img.width = 128;
                img.height = 128;

                const pDorsal = document.createElement("p");
                pDorsal.textContent = `Dorsal: ${ciclista.getDorsal()}`;

                const pInfo = document.createElement("p");
                pInfo.textContent = ciclista.getInformacionAdicional();

                article.appendChild(h4);
                article.appendChild(img);
                article.appendChild(pDorsal);
                article.appendChild(pInfo);

                seccionAlineacion.appendChild(article);
            });
        }
    }
}

// ejecucion dinamica de la clase Equipo

const equipoSeleccionado = new Equipo("Tudor Pro Cycling Team", "TUD", "Suiza");

const seccionEquipo = document.createElement("section");

const encabezadoEquipo = document.createElement("h3");
encabezadoEquipo.textContent = equipoSeleccionado.datosBasicos() + " - " + equipoSeleccionado.getPais();
seccionEquipo.appendChild(encabezadoEquipo);

//informacion en la seccion
seccionEquipo.insertAdjacentHTML("beforeend", equipoSeleccionado.getInformacionSecundaria());

//seccion despues de h2
const encabezadoH2 = document.querySelector("main h2");
if (encabezadoH2) {
    encabezadoH2.insertAdjacentElement("afterend", seccionEquipo);
}

//enlace a la pagina web
equipoSeleccionado.getPaginaWeb();

//carga y muestra de la alineacion real desde el fichero JSON
equipoSeleccionado.leerEquipo();