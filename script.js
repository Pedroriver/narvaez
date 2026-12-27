/* Fernando Narváez — Ensayos: barra, buscador, modo oscuro, letra y código */
(function () {
  "use strict";

  // ---------- Año automático del pie ----------
  var anio = document.getElementById("anio");
  if (anio) anio.textContent = new Date().getFullYear();

  // ---------- Menú Temas: se cierra al elegir ----------
  var menu = document.getElementById("menuTemas");
  if (menu) {
    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { menu.open = false; });
    });
  }

  // ---------- Barra de progreso y botón volver arriba ----------
  var barraProgreso = document.getElementById("barraProgreso");
  var volverArriba = document.getElementById("volverArriba");
  function alDesplazar() {
    var alto = document.documentElement.scrollHeight - window.innerHeight;
    var avance = alto > 0 ? (window.scrollY / alto) * 100 : 0;
    if (barraProgreso) barraProgreso.style.width = avance + "%";
    if (volverArriba) volverArriba.hidden = window.scrollY < 600;
  }
  window.addEventListener("scroll", alDesplazar, { passive: true });
  window.addEventListener("resize", alDesplazar);
  alDesplazar();
  if (volverArriba) {
    volverArriba.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // ---------- Modo oscuro / claro ----------
  var botonTema = document.getElementById("modoOscuro");
  function temaOscuroActivo() {
    var elegido = document.documentElement.getAttribute("data-tema");
    if (elegido) return elegido === "oscuro";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  }
  function pintarBotonTema() {
    if (botonTema) botonTema.textContent = temaOscuroActivo() ? "☀" : "☾";
  }
  if (botonTema) {
    pintarBotonTema();
    botonTema.addEventListener("click", function () {
      document.documentElement.setAttribute(
        "data-tema", temaOscuroActivo() ? "claro" : "oscuro");
      pintarBotonTema();
    });
  }

  // ---------- Tamaño de letra A− / A+ ----------
  var tamano = 1.1875;
  function aplicarTamano() {
    document.documentElement.style.setProperty("--tamano", tamano + "rem");
  }
  var letraMenos = document.getElementById("letraMenos");
  var letraMas = document.getElementById("letraMas");
  if (letraMenos) letraMenos.addEventListener("click", function () {
    tamano = Math.max(0.95, Math.round((tamano - 0.0625) * 10000) / 10000);
    aplicarTamano();
  });
  if (letraMas) letraMas.addEventListener("click", function () {
    tamano = Math.min(1.625, Math.round((tamano + 0.0625) * 10000) / 10000);
    aplicarTamano();
  });

  // ---------- Copiar texto (con respaldo) ----------
  function copiar(texto, aviso) {
    function listo() {
      if (!aviso) return;
      aviso.textContent = "¡Copiado!";
      setTimeout(function () { aviso.textContent = ""; }, 2500);
    }
    function respaldo() {
      var area = document.createElement("textarea");
      area.value = texto;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try { document.execCommand("copy"); listo(); }
      catch (e) { if (aviso) aviso.textContent = "No se pudo copiar"; }
      area.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(listo, respaldo);
    } else {
      respaldo();
    }
  }

  // ---------- Buscador con resaltado y conteo ----------
  var contenido = document.getElementById("contenido");
  var campo = document.getElementById("campoBuscar");
  var conteo = document.getElementById("conteo");
  var botonAnterior = document.getElementById("anterior");
  var botonSiguiente = document.getElementById("siguiente");
  var botonLimpiar = document.getElementById("limpiar");
  var marcas = [];
  var marcaActual = -1;

  function quitarMarcas() {
    if (!contenido) return;
    contenido.querySelectorAll("mark").forEach(function (m) {
      m.replaceWith(document.createTextNode(m.textContent));
    });
    contenido.normalize();
    marcas = [];
    marcaActual = -1;
  }

  function sinAcentos(texto) {
    return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }

  function irA(indice) {
    if (!marcas.length) return;
    marcaActual = (indice + marcas.length) % marcas.length;
    marcas.forEach(function (m, i) { m.classList.toggle("activo", i === marcaActual); });
    conteo.textContent = (marcaActual + 1) + " de " + marcas.length;
    marcas[marcaActual].scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function buscar(palabra) {
    quitarMarcas();
    var buscada = sinAcentos(palabra.trim());
    if (!buscada) {
      conteo.textContent = "";
      botonAnterior.hidden = botonSiguiente.hidden = botonLimpiar.hidden = true;
      return;
    }
    var caminante = document.createTreeWalker(contenido, NodeFilter.SHOW_TEXT, {
      acceptNode: function (nodo) {
        return nodo.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var nodos = [];
    while (caminante.nextNode()) nodos.push(caminante.currentNode);

    nodos.forEach(function (nodo) {
      var texto = nodo.nodeValue;
      var plano = sinAcentos(texto);
      var desde = 0;
      var pos = plano.indexOf(buscada, desde);
      if (pos === -1) return;
      var fragmento = document.createDocumentFragment();
      while (pos !== -1) {
        fragmento.appendChild(document.createTextNode(texto.slice(desde, pos)));
        var marca = document.createElement("mark");
        marca.textContent = texto.slice(pos, pos + buscada.length);
        fragmento.appendChild(marca);
        marcas.push(marca);
        desde = pos + buscada.length;
        pos = plano.indexOf(buscada, desde);
      }
      fragmento.appendChild(document.createTextNode(texto.slice(desde)));
      nodo.replaceWith(fragmento);
    });

    botonLimpiar.hidden = false;
    if (marcas.length === 0) {
      conteo.textContent = "Sin resultados";
      botonAnterior.hidden = botonSiguiente.hidden = true;
    } else {
      botonAnterior.hidden = botonSiguiente.hidden = false;
      irA(0);
    }
  }

  var formulario = document.getElementById("formBuscar");
  if (formulario && contenido) {
    formulario.addEventListener("submit", function (e) {
      e.preventDefault();
      buscar(campo.value);
    });
    botonSiguiente.addEventListener("click", function () { irA(marcaActual + 1); });
    botonAnterior.addEventListener("click", function () { irA(marcaActual - 1); });
    botonLimpiar.addEventListener("click", function () {
      campo.value = "";
      buscar("");
      campo.focus();
    });
  }

  // ---------- Pestañas con el código separado ----------
  var visor = document.getElementById("visorCodigo");
  if (visor) {
    function leerCodigo(id) {
      var bloque = document.getElementById(id);
      if (!bloque) return "";
      return (bloque.value || bloque.textContent).trim() + "\n";
    }
    var archivos = {
      "index.html": leerCodigo("codigo-index"),
      "estilo.css": leerCodigo("codigo-estilo"),
      "script.js": leerCodigo("codigo-script")
    };
    var archivoActual = "index.html";
    var botonCopiarCodigo = document.getElementById("copiarCodigo");
    var botonDescargarCodigo = document.getElementById("descargarCodigo");
    var avisoCodigo = document.getElementById("avisoCodigo");

    function mostrarArchivo(nombre) {
      archivoActual = nombre;
      visor.textContent = archivos[nombre];
      visor.scrollTop = 0;
      visor.scrollLeft = 0;
      botonCopiarCodigo.textContent = "Copiar " + nombre;
      botonDescargarCodigo.textContent = "Descargar " + nombre;
      document.querySelectorAll(".pestana").forEach(function (p) {
        var activa = p.dataset.archivo === nombre;
        p.classList.toggle("activa", activa);
        p.setAttribute("aria-selected", activa ? "true" : "false");
      });
    }
    document.querySelectorAll(".pestana").forEach(function (p) {
      p.addEventListener("click", function () { mostrarArchivo(p.dataset.archivo); });
    });
    mostrarArchivo("index.html");

    botonCopiarCodigo.addEventListener("click", function () {
      copiar(archivos[archivoActual], avisoCodigo);
    });
    botonDescargarCodigo.addEventListener("click", function () {
      var tipo = archivoActual.endsWith(".css") ? "text/css"
        : archivoActual.endsWith(".js") ? "text/javascript" : "text/html";
      var blob = new Blob([archivos[archivoActual]], { type: tipo + ";charset=utf-8" });
      var enlace = document.createElement("a");
      enlace.href = URL.createObjectURL(blob);
      enlace.download = archivoActual;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      setTimeout(function () { URL.revokeObjectURL(enlace.href); }, 4000);
    });
  }
})();
