"use strict";

class Menu {
    constructor() {
        this.boton = document.querySelector("header > button");
        this.menu = document.querySelector("header > nav");

        if (this.boton && this.menu) {
            this.boton.addEventListener("click", this.desplegar.bind(this));
        }
    }

    desplegar() {
        const abierto = this.menu.classList.toggle("abierto");
        this.boton.textContent = abierto ? "x" : "☰";
        this.boton.setAttribute("aria-expanded", abierto ? "true" : "false");
    }
}

const menu = new Menu();
