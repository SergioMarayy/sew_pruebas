
"""
Genera el perfil altimétrico en formato SVG a partir de etapaEsquema.xml
Totalmente Orientado a Objetos y usando expresiones XPath dentro de una única clase.
"""

import xml.etree.ElementTree as ET

class Svg(object):
    """
    Clase unificada que lee un XML de La Vuelta mediante XPath y genera 
    el archivo SVG con rectángulos, círculos, líneas, polilíneas y texto.
    """
    def __init__(self):
        """
        Crea el elemento raíz, el espacio de nombres, la versión y prepara 
        las variables para almacenar los datos extraídos.
        """
        self.raiz = ET.Element(
            'svg',
            xmlns="http://www.w3.org/2000/svg",
            version="2.0",
            viewBox="0 0 1200 600",
            width="640",
            height="320"
        )
        
        # Espacio de nombres requerido por etapaEsquema.xml
        self.ns = {'u': 'http://www.uniovi.es'}
        
        # Listas para almacenar los datos del XPath
        self.puntos = [] # Tuplas (distancia, altitud)
        self.hitos = []  # Tuplas (distancia, altitud, nombre) para etiquetas
        self.distancia_total = 0.0

  
    def addRect(self, x, y, width, height, fill, strokeWidth, stroke):
        ET.SubElement(self.raiz,
                      'rect',
                      {
                          'x': str(x),
                          'y': str(y),
                          'width': str(width),
                          'height': str(height),
                          'fill': fill,
                          'stroke-width': str(strokeWidth),
                          'stroke': stroke
                      })
        
    def addCircle(self, cx, cy, r, fill):
        ET.SubElement(self.raiz, 
                      'circle', 
                      cx=str(cx), 
                      cy=str(cy), 
                      r=str(r), 
                      fill=fill)
        
    def addLine(self, x1, y1, x2, y2, stroke, strokeWidth):
        ET.SubElement(self.raiz,
                      'line',
                      {
                          'x1': str(x1),
                          'y1': str(y1),
                          'x2': str(x2),
                          'y2': str(y2),
                          'stroke': stroke,
                          'stroke-width': str(strokeWidth)
                      })

    def addPolyline(self, points, stroke, strokeWidth, fill):
        ET.SubElement(self.raiz,
                      'polyline',
                      {
                          'points': points,
                          'stroke': stroke,
                          'stroke-width': str(strokeWidth),
                          'fill': fill
                      })
        
    def addText(self, texto, x, y, fontFamily, fontSize, style):
        attrs = {
            'x': str(x),
            'y': str(y),
            'font-family': fontFamily,
            'font-size': str(fontSize)
        }
        if style and style != "none":
            attrs['style'] = style
        ET.SubElement(self.raiz, 'text', attrs).text = texto

    def escribir(self, nombreArchivoSVG):
        arbol = ET.ElementTree(self.raiz)
        ET.indent(arbol) # Añade saltos de línea e indentación
        arbol.write(nombreArchivoSVG, encoding='utf-8', xml_declaration=True)

    def ver(self):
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

    # ---------------------------------------------------------
    # MÉTODOS PARA PROCESAR EL XML Y DIBUJAR EL PERFIL
    # ---------------------------------------------------------
    def procesar_xml(self, archivo_xml):
        """
        Lee el archivo XML y extrae las coordenadas y distancias con XPath.
        """
        arbol = ET.parse(archivo_xml)
        raiz_xml = arbol.getroot()

        # XPath para obtener la distancia total
        nodo_dist = raiz_xml.find('.//u:longitud_distancia', self.ns)
        if nodo_dist is not None:
            self.distancia_total = float(nodo_dist.text)

        # Iterar sobre los elementos de la ruta extraídos con XPath
        ruta = raiz_xml.find('.//u:ruta', self.ns)
        
        for hijo in ruta:
            etiqueta = hijo.tag.split('}')[-1]
            altitud = float(hijo.find('.//u:altitud', self.ns).text)

            if etiqueta == 'lugar_salida':
                distancia = 0.0
                self.puntos.append((distancia, altitud))
                self.hitos.append((distancia, altitud, "Mónaco (Salida)"))
                
            elif etiqueta == 'punto_anonimo':
                distancia = float(hijo.find('.//u:distancia', self.ns).text)
                self.puntos.append((distancia, altitud))
                
            elif etiqueta in ['puerto_montana', 'sprint_intermedio', 'sprint_bonificado']:
                distancia = float(hijo.find('.//u:distancia', self.ns).text)
                nombre = hijo.find('.//u:nombre_hito', self.ns).text
                self.puntos.append((distancia, altitud))
                self.hitos.append((distancia, altitud, nombre))
                
            elif etiqueta == 'lugar_meta':
                distancia = self.distancia_total
                self.puntos.append((distancia, altitud))
                self.hitos.append((distancia, altitud, "Manosque (Meta)"))

    def generar_altimetria(self):
        """
        Calcula las escalas y usa los métodos add* de la clase para generar el dibujo.
        """
        ancho = 1200
        alto = 600
        margen_x = 100
        margen_y_sup = 50
        margen_y_inf = 200
        
        ancho_util = ancho - (2 * margen_x)
        alto_util = alto - margen_y_sup - margen_y_inf

        if len(self.puntos) > 0:
            max_dist = self.puntos[-1][0]
            max_alt = max(p[1] for p in self.puntos)
        else:
            max_dist = 1
            max_alt = 1
            
        max_alt_escala = max_alt * 1.1 # Holgura superior del 10%

        escala_x = ancho_util / max_dist
        escala_y = alto_util / max_alt_escala

        # 1. Dibujar escala vertical 
        for i in range(0, int(max_alt_escala) + 100, 200):
            y = margen_y_sup + alto_util - (i * escala_y)
            if y > margen_y_sup:
                self.addLine(str(margen_x - 10), 
                             str(y), 
                             str(ancho - margen_x), 
                             str(y), 
                             "lightgray", 
                             "1")
                self.addText(str(i) + "m", 
                             str(margen_x - 45), 
                             str(y + 4), 
                             "Verdana", 
                             "12", 
                             "none")

        # 2. Construir la polilínea con efecto de "montaña rellena"
        puntos_str = []
        base_y = margen_y_sup + alto_util
        
        # Punto inicial abajo a la izquierda para cerrar el polígono
        puntos_str.append(str(margen_x) + "," + str(base_y))

        for dist, alt in self.puntos:
            x = margen_x + (dist * escala_x)
            y = base_y - (alt * escala_y)
            puntos_str.append(str(x) + "," + str(y))

        # Punto final abajo a la derecha para cerrar el polígono
        ultimo_x = margen_x + (max_dist * escala_x)
        puntos_str.append(str(ultimo_x) + "," + str(base_y))

        # Dibujar la montaña (polilínea cerrada con relleno rojo y borde rojo oscuro)
        str_polilinea = " ".join(puntos_str)
        self.addPolyline(str_polilinea, "darkred", "2", "red")

        # 3. Dibujar hitos (Líneas verticales y texto rotado)
        for dist, alt, nombre in self.hitos:
            x = margen_x + (dist * escala_x)
            y_perfil = base_y - (alt * escala_y)
            
            # Línea guía
            self.addLine(str(x), str(y_perfil), str(x), str(base_y + 10), "black", "1")
            # Punto en la cima
            self.addCircle(str(x), str(y_perfil), "3", "white")

            # Texto vertical
            etiqueta = nombre + " / " + str(alt) + " m"
            estilo_vertical = "writing-mode: tb; glyph-orientation-vertical: 0;"
            self.addText(etiqueta, str(x - 5), str(base_y + 20), "Verdana", "14", estilo_vertical)

        # 4. Línea base oscura horizontal
        self.addLine(str(margen_x), str(base_y), str(ultimo_x), str(base_y), "black", "3")


def main():
    print("Generando SVG de Altimetría...")
    
    archivo_xml = "etapaEsquema.xml"
    nombreSVG = "altimetria.svg"
    
    try:
        mi_altimetria = Svg()
        mi_altimetria.procesar_xml(archivo_xml)
        mi_altimetria.generar_altimetria()
        mi_altimetria.escribir(nombreSVG)
        
        print("Creado el archivo: ", nombreSVG)
        
    except Exception as e:
        print("Ocurrió un error: " + str(e))

if __name__ == '__main__':
    main()