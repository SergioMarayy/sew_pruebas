<?php
declare(strict_types=1);

require_once 'php/controladorClasificaciones.php';

$controlador = new ControladorClasificaciones();
$contenidoMain = $controlador->obtenerContenidoMain();
?>
<!DOCTYPE html>

<html lang="es">
<head>
    <!-- Datos que describen el documento -->
    <meta charset="UTF-8" />
    <title>LaVuelta2026: Clasificaciones</title>

    <meta name="author" content="Sergio Maray" />
    <meta name="description" content="Documento clasificaciones.php del proyecto LaVuelta2026" />

    <meta name="viewport" content="width=device-width, initial-scale=1.0" />

    <!--Enlace a las hojas de estilo-->
    <link rel="stylesheet" type="text/css" href="estilo/estilo.css" />
    <link rel="stylesheet" type="text/css" href="estilo/layout.css" />
    <link rel="icon" href="multimedia/Icono.ico" />
    <script src="js/menu.js" defer></script>
    <script src="js/buscador.js" defer></script>
</head>

<body>
   <!-- contenido de clasificaciones.php  -->
    <header>
        <h1><a href="index.html">LaVuelta2026</a></h1>
        
        <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>
        <nav>
            <a href="index.html" title="Página principal de La Vuelta 2026">Inicio</a>
            <a href="ciclista.html" title="Información sobre el ciclista asignado">Ciclista</a>
            <a href="equipo.html" title="Información sobre el equipo del ciclista">Equipo</a>
            <a href="etapa.html" title="Detalles de la etapa de Mónaco a Manosque">Etapa</a>
            <a href="meteorologia.html" title="Condiciones meteorológicas de la etapa">Meteorología</a>
            <a href="clasificaciones.php" aria-current="page" title="Clasificaciones generales y de la etapa">Clasificaciones</a>
            <a href="juegos.html" title="Juego de preguntas sobre la etapa">Juegos</a>
            <a href="ayuda.html" title="Guía de uso de las opciones del menú">Ayuda</a>
        </nav>
    </header>

    <!-- Herramientas -->
    <div>
        <search aria-label="Buscador">
            <label for="busqueda">
                <img src="multimedia/buscador.png" alt="icono lupa" width="16" height="16" />
            </label>
            <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar…" />
        </search>
        <a href="php/admin.php" title="Acceso a la zona privada de administración">
            <img src="multimedia/admin.png" alt="icono admin" width="16" height="16" />
            Admin
        </a>
    </div>

    <nav aria-label="migas">
        <ol>
            <li><a href="index.html">Inicio</a></li>
            <li>&gt;&gt;</li>
            <li>Clasificaciones</li>
        </ol>
    </nav>
    <main>
        <?= $contenidoMain ?>
    </main>
    <footer>
        <p>Sergio Maray Antolín</p>
        <address>
            <a href="mailto:uo307232@uniovi.es">uo307232@uniovi.es</a>
        </address>
    </footer>
</body>
</html>
