"use strict";

/**
 * Clase que gestiona el análisis y la calificación del formulario de juegos.
 */
class Formulario {
    /**
     * Constructor de la clase Formulario.
     * Inicializa la puntuación a cero y configura los escuchadores de eventos.
     */
    constructor() {
        this.puntuacion = 0;
        this.dureza = "";
        this.descripcion = "";
        this.usuario = "";
        this.formulario = null;

        // Configuración de exclusividad para los checkboxes de hitos
        const checkboxesHitos = document.querySelectorAll('input[type="checkbox"][name="hitos-etapa"]');
        checkboxesHitos.forEach(cb => {
            cb.addEventListener("change", () => {
                if (cb.checked) {
                    checkboxesHitos.forEach(otro => {
                        if (otro !== cb) {
                            otro.checked = false;
                        }
                    });
                }
            });
        });

        // EventListener sobre el botón submit del formulario
        const botonSubmit = document.querySelector('form button[type="submit"]');
        if (botonSubmit) {
            botonSubmit.addEventListener("click", this.analizar.bind(this));
        }
    }

    /**
     * Analiza las respuestas del formulario comprobando los aciertos.
     * @param {Event} event - Evento del clic sobre el botón submit.
     */
    analizar(event) {
        event.preventDefault(); 
        this.puntuacion = 0;

        // Obtiene el formulario más próximo al botón pulsado 
        this.formulario = event.target.closest("form");
        if (!this.formulario) {
            return;
        }

        //número de etapa
        const numEtapa = this.formulario.querySelector('input[name="numero-etapa"]');
        if (numEtapa && numEtapa.value === numEtapa.dataset.correcta) {
            this.puntuacion++;
        }

        // fecha de la etapa
        const fechaEtapa = this.formulario.querySelector('input[name="fecha-etapa"]');
        if (fechaEtapa && fechaEtapa.value === fechaEtapa.dataset.correcta) {
            this.puntuacion++;
        }

        //lugar de salida
        const salida = this.formulario.querySelector('select[name="lugar-salida"]');
        if (salida && salida.value === salida.dataset.correcta) {
            this.puntuacion++;
        }

        //lugar de llegada
        const llegada = this.formulario.querySelector('select[name="lugar-llegada"]');
        if (llegada && llegada.value === llegada.dataset.correcta) {
            this.puntuacion++;
        }

        //tipo de etapa (radio)
        const tipoSeleccionado = this.formulario.querySelector('input[name="tipo-etapa"]:checked');
        if (tipoSeleccionado && tipoSeleccionado.dataset.correcta === "true") {
            this.puntuacion++;
        }

        //hito presente en la etapa (checkbox)
        const hitoSeleccionado = this.formulario.querySelector('input[name="hitos-etapa"]:checked');
        if (hitoSeleccionado && hitoSeleccionado.dataset.correcta === "true") {
            this.puntuacion++;
        }

        //longitud de la etapa
        const longitud = this.formulario.querySelector('input[name="longitud-etapa"]');
        if (longitud && longitud.value === longitud.dataset.correcta) {
            this.puntuacion++;
        }

        // desnivel de la etapa
        const desnivel = this.formulario.querySelector('input[name="desnivel-etapa"]');
        if (desnivel && desnivel.value === desnivel.dataset.correcta) {
            this.puntuacion++;
        }

        //extracción de datos complementarios no puntuables
        const inputDureza = this.formulario.querySelector('input[name="dureza-etapa"]');
        this.dureza = inputDureza ? inputDureza.value : "";

        const inputDescripcion = this.formulario.querySelector('textarea[name="descripcion-etapa"]');
        this.descripcion = inputDescripcion ? inputDescripcion.value : "";

        const inputUsuario = this.formulario.querySelector('input[name="nombre-participante"]');
        this.usuario = inputUsuario && inputUsuario.value.trim() !== "" ? inputUsuario.value.trim() : "Participante";

        //invoca a la calificación final (Tarea 5)
        this.calificar();
    }

    /**
     * Muestra al usuario la calificación obtenida debajo del formulario (Tarea 6).
     */
    calificar() {
        // Elimina el párrafo de calificación anterior si ya existiera
        const resultadoPrevio = document.getElementById("resultado-calificacion");
        if (resultadoPrevio) {
            resultadoPrevio.remove();
        }

        const parrafoCalificacion = document.createElement("p");
        parrafoCalificacion.id = "resultado-calificacion";
        parrafoCalificacion.textContent = `${this.usuario} has obtenido ${this.puntuacion} puntos, la dureza que has asignado a la etapa es ${this.dureza} y tu descripción ${this.descripcion}`;

        this.formulario.insertAdjacentElement("afterend", parrafoCalificacion);
    }
}

// instancia del formulario
const formularioJuegos = new Formulario();