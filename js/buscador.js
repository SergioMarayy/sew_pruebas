"use strict";

class Buscador {
    constructor() {
        this.input = document.querySelector("#busqueda");
        this.lupa = document.querySelector("search label img");

        if (this.lupa) {
            this.lupa.addEventListener("click", this.buscar.bind(this));
        }

        if (this.input) {
            this.input.addEventListener("keypress", (event) => {
                if (event.key === "Enter") {
                    event.preventDefault();
                    this.buscar();
                }
            });
        }
    }

    limpiar_busqueda() {
        const marcas = document.querySelectorAll("mark");
        marcas.forEach(marca => {
            const texto = document.createTextNode(marca.textContent);
            marca.replaceWith(texto);
        });
        document.body.normalize();
    }

    buscar() {
        this.limpiar_busqueda();

        if (!this.input) {
            return;
        }

        const termino = this.input.value.trim();
        if (termino === "") {
            return;
        }

        const regexp = new RegExp(termino, "gi");
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const resultados = [];

        let node = walker.nextNode();
        while (node !== null) {
            const padre = node.parentElement;
            if (padre && !["SCRIPT", "STYLE", "NOSCRIPT", "SEARCH", "INPUT", "LABEL", "TEXTAREA", "OPTION"].includes(padre.tagName)) {
                regexp.lastIndex = 0;
                if (regexp.test(node.textContent)) {
                    resultados.push(node);
                }
            }
            node = walker.nextNode();
        }

        resultados.forEach(node => {
            const partes = node.textContent.split(new RegExp(`(${termino})`, "gi"));
            node.replaceWith(...partes.map((parte, indice) => {
                if (indice % 2 === 0) {
                    return document.createTextNode(parte);
                }
                const marca = document.createElement("mark");
                marca.textContent = parte;
                return marca;
            }));
        });
    }
}

const buscador = new Buscador();
