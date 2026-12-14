# -*- coding: utf-8 -*-
"""
Generador de planimetría KML (xml2kml.py)
Lee el archivo etapaEsquema.xml y genera etapa.kml utilizando XPath.
"""
import xml.etree.ElementTree as ET

class Kml(object):
    """
    Genera archivo KML con puntos y líneas
    """
    def __init__(self):
        """
        Crea el elemento raíz, el espacio de nombres y los estilos de colores obligatorios
        """
        self.raiz = ET.Element('kml', xmlns="http://www.opengis.net/kml/2.2")
        self.doc = ET.SubElement(self.raiz, 'Document')
        self._crear_estilos()

    def _crear_estilos(self):
        """Método añadido para cumplir con los colores rojo, verde, azul y amarillo"""
        colores = {
            'estilo_rojo': 'ff0000ff',     # Salida y Meta
            'estilo_verde': 'ff00ff00',    # Puertos de montaña
            'estilo_azul': 'ffff0000',     # Sprints
            'estilo_amarillo': 'ff00ffff'  # Puntos anónimos
        }
        for id_estilo, color in colores.items():
            estilo = ET.SubElement(self.doc, 'Style', id=id_estilo)
            icono_estilo = ET.SubElement(estilo, 'IconStyle')
            ET.SubElement(icono_estilo, 'color').text = color
            icono = ET.SubElement(icono_estilo, 'Icon')
            ET.SubElement(icono, 'href').text = "http://maps.google.com/mapfiles/kml/pushpin/ylw-pushpin.png"

    def addPlacemark(self, nombre, descripcion, long, lat, alt, modoAltitud, id_estilo):
        """
        Añade un elemento <Placemark> con puntos <Point>.
        Modificado para incluir el id_estilo (color de la chincheta).
        """
        pm = ET.SubElement(self.doc, 'Placemark')
        ET.SubElement(pm, 'name').text = nombre
        ET.SubElement(pm, 'description').text = descripcion
        ET.SubElement(pm, 'styleUrl').text = f"#{id_estilo}"
        
        punto = ET.SubElement(pm, 'Point')
        ET.SubElement(punto, 'coordinates').text = '{},{},{}'.format(long, lat, alt)
        ET.SubElement(punto, 'altitudeMode').text = modoAltitud

    def addLineString(self, nombre, extrude, tesela, listaCoordenadas, modoAltitud, color, ancho):
        """
        Añade un elemento <Placemark> con líneas <LineString>
        """
        ET.SubElement(self.doc, 'name').text = nombre
        pm = ET.SubElement(self.doc, 'Placemark')
        ls = ET.SubElement(pm, 'LineString')
        ET.SubElement(ls, 'extrude').text = extrude
        ET.SubElement(ls, 'tessellation').text = tesela
        ET.SubElement(ls, 'coordinates').text = listaCoordenadas
        ET.SubElement(ls, 'altitudeMode').text = modoAltitud 

        estilo = ET.SubElement(pm, 'Style')
        linea = ET.SubElement(estilo, 'LineStyle')
        ET.SubElement(linea, 'color').text = color
        ET.SubElement(linea, 'width').text = ancho

    def escribir(self, nombreArchivoKML):
        """
        Escribe el archivo KML con declaración y codificación
        """
        arbol = ET.ElementTree(self.raiz)
        """
        Introduce indentación y saltos de línea
        para generar XML en modo texto
        """
        ET.indent(arbol)
        arbol.write(nombreArchivoKML, encoding='utf-8', xml_declaration=True)
    
    def ver(self):
        """
        Muestra el archivo KML. Se utiliza para depurar
        """
        print("\nElemento raiz = ", self.raiz.tag)

        if self.raiz.text != None:
            print("Contenido = ", self.raiz.text.strip('\n'))
        else:
            print("Contenido = ", self.raiz.text)
        
        print("Atributos = ", self.raiz.attrib)

        for hijo in self.raiz.findall('.//'):
            print("\nElemento = ", hijo.tag)
            if hijo.text != None:
                print("Contenido = ", hijo.text.strip('\n'))
            else:
                print("Contenido = ", hijo.text)    
            print("Atributos = ", hijo.attrib)

    def generar_desde_xml(self, archivo_xml):
        """
        Lee el archivo etapaEsquema.xml y utiliza expresiones XPath
        para procesar las coordenadas y generar el documento KML completo.
        """
        try:
            arbol_xml = ET.parse(archivo_xml)
            raiz_xml = arbol_xml.getroot()
        except Exception as e:
            print(f"Error al leer el XML: {e}")
            return

        ns = {'uo': 'http://www.uniovi.es'}
        coordenadas_linea = []
        cont_anonimos = 1
        
        # Expresión XPath obligatoria para obtener todos los puntos de la ruta en orden
        nodos_puntos = raiz_xml.findall('.//uo:ruta/*', ns)
        
        for punto in nodos_puntos:
            etiqueta = punto.tag.split('}')[-1]
            
            # Expresiones XPath obligatorias para extraer atributos del árbol DOM
            lat = punto.find('./uo:coordenadas/uo:latitud', ns).text.strip()
            lon = punto.find('./uo:coordenadas/uo:longitud_coordenadas', ns).text.strip()
            alt = punto.find('./uo:coordenadas/uo:altitud', ns).text.strip()
            
            # Acumulamos para el addLineString final
            coordenadas_linea.append(f"{lon},{lat},{alt}")
            
            nodo_nombre = punto.find('./uo:nombre_hito', ns)
            nombre = nodo_nombre.text if nodo_nombre is not None else ""
            
            # Evaluamos la etiqueta para asignar el color correcto al Placemark
            if etiqueta == 'lugar_salida':
                self.addPlacemark("Salida", "Inicio", lon, lat, alt, "relativeToGround", "estilo_rojo")
            elif etiqueta == 'lugar_meta':
                self.addPlacemark("Meta", "Fin", lon, lat, alt, "relativeToGround", "estilo_rojo")
            elif etiqueta == 'puerto_montana':
                cat = punto.attrib.get('categoria', '')
                self.addPlacemark(nombre, f"Puerto ({cat})", lon, lat, alt, "relativeToGround", "estilo_verde")
            elif etiqueta in ['sprint_intermedio', 'sprint_bonificado']:
                self.addPlacemark(nombre, "Sprint", lon, lat, alt, "relativeToGround", "estilo_azul")
            elif etiqueta == 'punto_anonimo':
                self.addPlacemark(f"Punto {cont_anonimos}", "Punto Anónimo", lon, lat, alt, "relativeToGround", "estilo_amarillo")
                cont_anonimos += 1
                
        # Unimos las coordenadas en una sola cadena (separadas por salto de línea)
        lista_coords_str = "\n".join(coordenadas_linea)
        
        # Generamos la línea de planimetría usando el método de la clase
        self.addLineString("Ruta de la Etapa", "1", "1", lista_coords_str, "relativeToGround", "c80055ff", "4")


def main():
    print(Kml.__doc__)

    archivo_entrada = "etapaEsquema.xml"
    archivo_salida = "etapa.kml"

    # Programa totalmente orientado a objetos
    nuevoKML = Kml()
    nuevoKML.generar_desde_xml(archivo_entrada)
    nuevoKML.escribir(archivo_salida)
    
    print(f"Creado el archivo: {archivo_salida}")
    
if __name__ == "__main__":
    main()