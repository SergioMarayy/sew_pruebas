<?php
/*
 * Clase GestorBaseDatos - Capa de Modelo y Persistencia (LaVuelta2026)
 * 
 * Gestiona la conexión con el servidor MySQL, la creación y mantenimiento de la
 * base de datos en Tercera Forma Normal (3FN), la importación de datos desde
 * ficheros heterogéneos (SQL, CSV, JSON y XML), la extracción web mediante scraping
 * y las consultas SQL necesarias para generar las clasificaciones oficiales de LaVuelta 2026.
 *
 * v1 - Jaime Solís Martínez 
 * v2 - B. Cristina Pelayo García-Bustelo
 */

declare(strict_types=1);
require_once 'scraper.php';

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";

    private string $server;
    private string $username;
    private string $password;
    private string $database;

    public function __construct()
    {
        mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
        $this->server = "localhost";
        $this->username = "DBUSERSEW";
        $this->password = "DBPSWDSEW";
        $this->database = "lavuelta2026";
    }
    
    /* Establece una conexión con el servidor de bases de datos MySQL */
    private function conectarServidor(): mysqli
    {
        try {
            return new mysqli($this->server, $this->username, $this->password);
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con el servidor de base de datos: " . $e->getMessage());
        }
    }   

    /* Establece una conexión con la base de datos */
    private function conectarBaseDatos(): mysqli
    {
        try {
            $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
            $conexion->set_charset("utf8mb4"); /* Codificación de caracteres para nombres con tildes */
            return $conexion;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con la base de datos '{$this->database}': " . $e->getMessage());
        }
    }

    /* Lee y valida el contenido de un archivo .sql ubicado en la carpeta scripts-SQL */
    private function leerScriptSQL(string $nombreScript): string
    {
        $ruta = __DIR__ . "/scripts-SQL/" . $nombreScript;

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false) {
            throw new Exception("No se pudo leer el contenido de '$ruta'.");
        }

        return $contenido;
    }

    /* Ejecuta un script SQL con múltiples sentencias y consume todos los resultados pendientes */
    private function ejecutarScriptMultiQuery(mysqli $conexion, string $sql): void
    {
        $conexion->multi_query($sql);
        do {
            $resultado = $conexion->store_result();
            if ($resultado instanceof mysqli_result) {
                $resultado->free();
            }
        } while ($conexion->more_results() && $conexion->next_result());
    }

    /* Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    public function crearBaseDatos(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("crearBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScriptMultiQuery($conexion, $sql);
            return "Base de datos '{$this->database}' creada correctamente.";
        } catch (mysqli_sql_exception $e) {
            return "Error de MySQL al crear la base de datos: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al crear la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Elimina por completo la base de datos (estructura y datos) ejecutando el script SQL de borrado */
    public function borrarBaseDatos(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("borrarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScriptMultiQuery($conexion, $sql);
            return "Base de datos '{$this->database}' borrada correctamente.";
        } catch (mysqli_sql_exception $e) {
            return "Error de MySQL al borrar la base de datos: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al borrar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }
    
    /* Vacía el contenido de todas las tablas ejecutando el script SQL de reinicialización */
    public function inicializarBaseDatos(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScriptMultiQuery($conexion, $sql);
            return "Base de datos '{$this->database}' reinicializada correctamente.";
        } catch (mysqli_sql_exception $e) {
            return "Error de MySQL al reinicializar la base de datos: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al reinicializar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                try {
                    while ($conexion->more_results() && $conexion->next_result()) {
                        $res = $conexion->store_result();
                        if ($res instanceof mysqli_result) {
                            $res->free();
                        }
                    }
                    $conexion->query("SET FOREIGN_KEY_CHECKS = 1;");
                } catch (mysqli_sql_exception $ignored) {
                }
                $conexion->close();
            }
        }
    }
    
    /* Carga la información de las 21 etapas de la carrera desde el archivo en formato CSV (etapas.csv) */
    public function cargarCSV(): string
    {
        $conexion = null;
        $stmt = null;
        $fp = null;

        try {
            $rutaCsv = __DIR__ . "/etapas.csv";
            if (!file_exists($rutaCsv)) {
                throw new Exception("No se encuentra el archivo '$rutaCsv'.");
            }

            $sql = $this->leerScriptSQL("insertarEtapa.sql");
            $conexion = $this->conectarBaseDatos();
            $stmt = $conexion->prepare($sql);

            $fp = fopen($rutaCsv, "r");
            if ($fp === false) {
                throw new Exception("No se pudo abrir el archivo '$rutaCsv'.");
            }

            /* Se descarta la línea de cabecera del CSV */
            fgetcsv($fp, 0, ";", "\"", "\\");

            $insertadas = 0;
            while (($fila = fgetcsv($fp, 0, ";", "\"", "\\")) !== false) {
                if (count($fila) < 5 || trim((string) $fila[0]) === "") {
                    continue;
                }

                $etapa = (int) trim((string) $fila[0]);
                $fecha = trim((string) $fila[1]);
                $salida = trim((string) $fila[2]);
                $llegada = trim((string) $fila[3]);
                $kilometros = (float) str_replace(",", ".", trim(str_ireplace("km", "", (string) $fila[4])));

                $stmt->bind_param("isssd", $etapa, $fecha, $salida, $llegada, $kilometros);
                $stmt->execute();
                $insertadas++;
            }

            return "Se han cargado $insertadas etapas desde etapas.csv correctamente.";
        } catch (mysqli_sql_exception $e) {
            return "Error de MySQL al cargar las etapas desde CSV: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al cargar las etapas desde CSV: " . $e->getMessage();
        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
            if (is_resource($fp)) {
                fclose($fp);
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Carga los equipos y sus corredores desde el archivo en formato JSON (lavuelta.json) */
    public function cargarJSON(): string
    {
        $conexion = null;
        $stmtEquipo = null;
        $stmtCorredor = null;

        try {
            $rutaJson = __DIR__ . "/../js/lavuelta.json";
            if (!file_exists($rutaJson)) {
                throw new Exception("No se encuentra el archivo '$rutaJson'.");
            }

            $contenido = file_get_contents($rutaJson);
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo '$rutaJson'.");
            }

            $datos = json_decode($contenido, true);
            if (!is_array($datos) || !isset($datos["equipos"]) || !is_array($datos["equipos"])) {
                throw new Exception("Formato JSON inválido en '$rutaJson'.");
            }

            $sqlEquipo = $this->leerScriptSQL("insertarEquipo.sql");
            $sqlCorredor = $this->leerScriptSQL("insertarCorredor.sql");

            $conexion = $this->conectarBaseDatos();
            $stmtEquipo = $conexion->prepare($sqlEquipo);
            $stmtCorredor = $conexion->prepare($sqlCorredor);

            $idEquipo = 1;
            $equiposInsertados = 0;
            $corredoresInsertados = 0;

            foreach ($datos["equipos"] as $equipo) {
                $codigoUci = trim((string) ($equipo["codigo_uci"] ?? ""));
                $nombreEquipo = trim((string) ($equipo["nombre"] ?? ""));

                $stmtEquipo->bind_param("iss", $idEquipo, $codigoUci, $nombreEquipo);
                $stmtEquipo->execute();
                $equiposInsertados++;

                if (isset($equipo["corredores"]) && is_array($equipo["corredores"])) {
                    foreach ($equipo["corredores"] as $corredor) {
                        $dorsal = (int) ($corredor["dorsal"] ?? 0);
                        $nombre = trim((string) ($corredor["nombre"] ?? ""));
                        $apellidos = trim((string) ($corredor["apellidos"] ?? ""));
                        $nombreCompleto = trim($nombre . " " . $apellidos);
                        $nacionalidad = trim((string) ($corredor["nacionalidad_codigo"] ?? ""));

                        $stmtCorredor->bind_param("issi", $dorsal, $nombreCompleto, $nacionalidad, $idEquipo);
                        $stmtCorredor->execute();
                        $corredoresInsertados++;
                    }
                }

                $idEquipo++;
            }

            return "Se han cargado $equiposInsertados equipos y $corredoresInsertados corredores desde lavuelta.json correctamente.";
        } catch (mysqli_sql_exception $e) {
            return "Error de MySQL al cargar equipos y corredores desde JSON: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al cargar equipos y corredores desde JSON: " . $e->getMessage();
        } finally {
            if ($stmtCorredor instanceof mysqli_stmt) {
                $stmtCorredor->close();
            }
            if ($stmtEquipo instanceof mysqli_stmt) {
                $stmtEquipo->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    public function cargarXML(): string
    {
        $conexion = null;
        $stmt = null;

        try {
            $rutaXml = __DIR__ . "/abandonos.xml";
            if (!file_exists($rutaXml)) {
                throw new Exception("No se encuentra el archivo '$rutaXml'.");
            }

            $contenido = file_get_contents($rutaXml);
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo '$rutaXml'.");
            }

            $xml = new SimpleXMLElement($contenido);
            $sql = $this->leerScriptSQL("insertarAbandono.sql");

            $conexion = $this->conectarBaseDatos();
            $stmt = $conexion->prepare($sql);

            $abandonosInsertados = 0;
            foreach ($xml->etapa as $etapaNodo) {
                $etapaAbandono = (int) $etapaNodo["numero"];
                foreach ($etapaNodo->abandono as $abandonoNodo) {
                    $dorsal = (int) $abandonoNodo["dorsal"];
                    $motivo = trim((string) $abandonoNodo);

                    $stmt->bind_param("iis", $dorsal, $etapaAbandono, $motivo);
                    $stmt->execute();
                    $abandonosInsertados++;
                }
            }

            return "Se han cargado $abandonosInsertados abandonos desde abandonos.xml correctamente.";
        } catch (mysqli_sql_exception $e) {
            return "Error de MySQL al cargar los abandonos desde XML: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al cargar los abandonos desde XML: " . $e->getMessage();
        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Llama al scraper para obtener los corredores clasificados en una etapa concreta */
    /* Para la etapa 21 los datos se leen de etapa21.csv */
    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            $fp = null;
            try {
                $rutaCsv = __DIR__ . "/etapa21.csv";
                if (!file_exists($rutaCsv)) {
                    throw new Exception("No se encuentra el archivo '$rutaCsv'.");
                }

                $fp = fopen($rutaCsv, "r");
                if ($fp === false) {
                    throw new Exception("No se pudo abrir el archivo '$rutaCsv'.");
                }

                /* Descartar cabecera */
                fgetcsv($fp, 0, ";", "\"", "\\");

                $corredores = [];
                while (($fila = fgetcsv($fp, 0, ";", "\"", "\\")) !== false) {
                    if (count($fila) < 8 || trim((string) $fila[0]) === "") {
                        continue;
                    }

                    $corredores[] = new Corredor(
                        trim((string) $fila[0]),
                        trim((string) $fila[1]),
                        trim((string) $fila[2]),
                        trim((string) $fila[3]),
                        trim((string) $fila[4]),
                        trim((string) $fila[5]),
                        trim((string) $fila[6]),
                        trim((string) $fila[7])
                    );
                }

                return $corredores;
            } catch (Exception $e) {
                throw new Exception("Error al leer los datos de la etapa 21: " . $e->getMessage());
            } finally {
                if (is_resource($fp)) {
                    fclose($fp);
                }
            }
        }

        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        return $scraper->procesar();
    }
    
    /* Vacía las clasificaciones previas y carga desde la etapa 1 hasta la etapa indicada utilizando descargarDatosEtapa */
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        set_time_limit(300);

        $conexion = null;
        $stmt = null;

        try {
            if ($etapa < 1 || $etapa > 21) {
                throw new Exception("Número de etapa no válido (debe estar entre 1 y 21).");
            }

            $sqlVaciar = $this->leerScriptSQL("vaciarClasificacionEtapa.sql");
            $sqlInsertar = $this->leerScriptSQL("insertarClasificacionEtapa.sql");

            $conexion = $this->conectarBaseDatos();
            $conexion->query($sqlVaciar);
            $stmt = $conexion->prepare($sqlInsertar);

            $totalRegistros = 0;
            for ($numEtapa = 1; $numEtapa <= $etapa; $numEtapa++) {
                $corredores = $this->descargarDatosEtapa($numEtapa);

                foreach ($corredores as $corredor) {
                    $posicion = (int) trim($corredor->puesto);
                    $dorsal = (int) trim($corredor->dorsal);

                    /* Omitir registro ficticio cuando una etapa no tiene clasificación publicada */
                    if ($dorsal <= 0 || $posicion <= 0) {
                        continue;
                    }

                    $tiempoSegundos = $this->tiempoEnSegundos($corredor->tiempo);
                    $bonificacionSegundos = $this->tiempoEnSegundos($corredor->bonificacion);
                    $penalizacionSegundos = $this->tiempoEnSegundos($corredor->penalizacion);

                    $stmt->bind_param(
                        "iiiiii",
                        $numEtapa,
                        $dorsal,
                        $posicion,
                        $tiempoSegundos,
                        $bonificacionSegundos,
                        $penalizacionSegundos
                    );
                    $stmt->execute();
                    $totalRegistros++;
                }
            }

            return "Clasificaciones cargadas correctamente hasta la etapa $etapa ($totalRegistros registros).";
        } catch (mysqli_sql_exception $e) {
            return "Error de MySQL al cargar las clasificaciones: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al cargar las clasificaciones: " . $e->getMessage();
        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }
    
    /* Método que abre una única conexión, detecta cuál es la última etapa y devuelve todos los datos de las clasificaciones */
    public function obtenerDatosClasificaciones(): array
    {
        $conexion = null;
        $resultado = null;

        try {
            $sqlUltima = $this->leerScriptSQL("consultarUltimaEtapa.sql");
            $conexion = $this->conectarBaseDatos();
            $resultado = $conexion->query($sqlUltima);
            $fila = $resultado->fetch_assoc();

            $etapaActual = ($fila !== null && $fila["ultima"] !== null) ? (int) $fila["ultima"] : 0;

            if ($etapaActual <= 0) {
                return [
                    "etapaActual" => 0,
                    "infoEtapa"   => "",
                    "etapa"       => [],
                    "general"     => [],
                    "equipos"     => []
                ];
            }

            return [
                "etapaActual" => $etapaActual,
                "infoEtapa"   => $this->obtenerInfoEtapa($conexion, $etapaActual),
                "etapa"       => $this->obtenerClasificacionEtapaIndividual($conexion, $etapaActual),
                "general"     => $this->obtenerClasificacionGeneral($conexion, $etapaActual),
                "equipos"     => $this->obtenerClasificacionEquipos($conexion, $etapaActual)
            ];
        } catch (mysqli_sql_exception $e) {
            throw new Exception("Error de MySQL al consultar las clasificaciones: " . $e->getMessage());
        } finally {
            if ($resultado instanceof mysqli_result) {
                $resultado->free();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Devuelve el texto ("Salida > Llegada - dd/mm/aaaa") de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $stmt = null;
        $resultado = null;

        try {
            $sql = $this->leerScriptSQL("consultarInfoEtapa.sql");
            $stmt = $conexion->prepare($sql);
            $stmt->bind_param("i", $etapa);
            $stmt->execute();
            $resultado = $stmt->get_result();

            if ($fila = $resultado->fetch_assoc()) {
                $fechaObj = DateTime::createFromFormat("Y-m-d", (string) $fila["fecha"]);
                $fechaFormateada = $fechaObj ? $fechaObj->format("d/m/Y") : (string) $fila["fecha"];
                return $fila["salida"] . " > " . $fila["llegada"] . " - " . $fechaFormateada;
            }

            return "";
        } finally {
            if ($resultado instanceof mysqli_result) {
                $resultado->free();
            }
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
        }
    }

    /* Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $stmt = null;
        $resultado = null;

        try {
            $sql = $this->leerScriptSQL("consultarClasificacionEtapa.sql");
            $stmt = $conexion->prepare($sql);
            $stmt->bind_param("i", $etapa);
            $stmt->execute();
            $resultado = $stmt->get_result();

            $clasificacion = [];
            while ($fila = $resultado->fetch_assoc()) {
                $clasificacion[] = [
                    "posicion"     => (int) $fila["posicion"],
                    "dorsal"       => (int) $fila["dorsal"],
                    "ciclista"     => (string) $fila["ciclista"],
                    "nacionalidad" => (string) $fila["nacionalidad"],
                    "equipo"       => (string) $fila["equipo"],
                    "tiempo"       => (string) $fila["tiempo"]
                ];
            }

            return $clasificacion;
        } finally {
            if ($resultado instanceof mysqli_result) {
                $resultado->free();
            }
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
        }
    }

    /* Clasificación general individual acumulada hasta $hastaEtapa */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $stmt = null;
        $resultado = null;

        try {
            $sql = $this->leerScriptSQL("consultarClasificacionGeneral.sql");
            $stmt = $conexion->prepare($sql);
            $stmt->bind_param("ii", $hastaEtapa, $hastaEtapa);
            $stmt->execute();
            $resultado = $stmt->get_result();

            $clasificacion = [];
            $posicion = 1;
            while ($fila = $resultado->fetch_assoc()) {
                $clasificacion[] = [
                    "posicion"     => $posicion++,
                    "dorsal"       => (int) $fila["dorsal"],
                    "ciclista"     => (string) $fila["ciclista"],
                    "nacionalidad" => (string) $fila["nacionalidad"],
                    "equipo"       => (string) $fila["equipo"],
                    "tiempo"       => (string) $fila["tiempo_total"]
                ];
            }

            return $clasificacion;
        } finally {
            if ($resultado instanceof mysqli_result) {
                $resultado->free();
            }
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
        }
    }

    /* Clasificación general por equipos hasta $hastaEtapa (suma de los 3 mejores tiempos por etapa) */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $stmt = null;
        $resultado = null;

        try {
            $sql = $this->leerScriptSQL("consultarClasificacionEquipos.sql");
            $stmt = $conexion->prepare($sql);
            $stmt->bind_param("i", $hastaEtapa);
            $stmt->execute();
            $resultado = $stmt->get_result();

            $tiemposPorEtapaEquipo = [];
            $infoEquipos = [];

            while ($fila = $resultado->fetch_assoc()) {
                $etapa = (int) $fila["etapa"];
                $idEquipo = (int) $fila["id_equipo"];

                $tiemposPorEtapaEquipo[$etapa][$idEquipo][] = (int) $fila["tiempo_segundos"];
                if (!isset($infoEquipos[$idEquipo])) {
                    $infoEquipos[$idEquipo] = [
                        "codigo_uci" => (string) $fila["codigo_uci"],
                        "equipo"     => (string) $fila["equipo"]
                    ];
                }
            }

            $totalesPorEquipo = [];
            foreach ($tiemposPorEtapaEquipo as $equiposEtapa) {
                foreach ($equiposEtapa as $idEquipo => $tiempos) {
                    sort($tiempos, SORT_NUMERIC);
                    $tresMejores = array_slice($tiempos, 0, 3);
                    if (!isset($totalesPorEquipo[$idEquipo])) {
                        $totalesPorEquipo[$idEquipo] = 0;
                    }
                    $totalesPorEquipo[$idEquipo] += array_sum($tresMejores);
                }
            }

            $equiposOrdenados = [];
            foreach ($totalesPorEquipo as $idEquipo => $totalSegundos) {
                $equiposOrdenados[] = [
                    "codigo_uci"     => $infoEquipos[$idEquipo]["codigo_uci"],
                    "equipo"         => $infoEquipos[$idEquipo]["equipo"],
                    "total_segundos" => $totalSegundos
                ];
            }

            usort($equiposOrdenados, function (array $a, array $b): int {
                return $a["total_segundos"] <=> $b["total_segundos"];
            });

            $clasificacion = [];
            $posicion = 1;
            foreach ($equiposOrdenados as $item) {
                $seg = $item["total_segundos"];
                $horas = intdiv($seg, 3600);
                $minutos = intdiv($seg % 3600, 60);
                $segundos = $seg % 60;
                $tiempoFormateado = sprintf("%02d:%02d:%02d", $horas, $minutos, $segundos);

                $clasificacion[] = [
                    "posicion"   => $posicion++,
                    "codigo_uci" => $item["codigo_uci"],
                    "equipo"     => $item["equipo"],
                    "tiempo"     => $tiempoFormateado
                ];
            }

            return $clasificacion;
        } finally {
            if ($resultado instanceof mysqli_result) {
                $resultado->free();
            }
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
        }
    }

    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));

        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = array_map('intval', preg_split('/\s+/', $limpio));

        if (count($partes) === 3) {
            return ($partes[0] * 3600) + ($partes[1] * 60) + $partes[2];
        }
        if (count($partes) === 2) {
            return ($partes[0] * 60) + $partes[1];
        }

        return $partes[0] ?? 0;
    }

} // Fin de la clase GestorBaseDatos
