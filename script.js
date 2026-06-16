/*
  Código Matero - script.js
  -------------------------
  Maneja toda la lógica de la tienda:
  - Cargar productos y ofertas desde Supabase.
  - Mostrar catálogo y ofertas en pantalla.
  - Administrar carrito y guardarlo en localStorage.
  - Abrir checkout y generar pedidos.
  - Guardar pedidos en Supabase.
  - Panel administrador: pedidos, estados, stock y visibilidad.
  - Enviar pedidos y consultas por WhatsApp.

  Reglas importantes:
  - `productos` y `ofertas` vienen de data.js como respaldo.
  - Si Supabase responde, esos arrays se reemplazan por datos reales.
  - El stock se descuenta cuando un pedido pasa a "Entregado".
*/

// =============================
// ESTADO GLOBAL Y CLAVES LOCALES
// =============================

let carrito = [];

const CLAVE_CARRITO = "codigoMateroCarrito";
const CLAVE_PEDIDOS = "codigoMateroPedidos";

// =============================
// REFERENCIAS AL DOM
// =============================

// Catálogo y filtros
const contenedorProductos = document.querySelector("#contenedorProductos");
const contenedorOfertas = document.querySelector("#contenedorOfertas");
const buscador = document.querySelector("#buscador");
const filtroCategoria = document.querySelector("#filtroCategoria");

// Carrito lateral
const abrirCarrito = document.querySelector("#abrirCarrito");
const cerrarCarrito = document.querySelector("#cerrarCarrito");
const carritoPanel = document.querySelector("#carrito");
const overlayCarrito = document.querySelector("#overlayCarrito");

const listaCarrito = document.querySelector("#listaCarrito");
const contadorCarrito = document.querySelector("#contadorCarrito");
const totalCarrito = document.querySelector("#totalCarrito");

const vaciarCarrito = document.querySelector("#vaciarCarrito");
const finalizarCompra = document.querySelector("#finalizarCompra");

// Checkout
const overlayCheckout = document.querySelector("#overlayCheckout");
const checkoutPanel = document.querySelector("#checkout");
const cerrarCheckout = document.querySelector("#cerrarCheckout");
const formularioCheckout = document.querySelector("#formularioCheckout");
const resumenCheckoutItems = document.querySelector("#resumenCheckoutItems");
const totalCheckout = document.querySelector("#totalCheckout");

// Historial local de pedidos
const abrirPedidos = document.querySelector("#abrirPedidos");
const overlayPedidos = document.querySelector("#overlayPedidos");
const panelPedidos = document.querySelector("#panelPedidos");
const cerrarPedidos = document.querySelector("#cerrarPedidos");
const listaPedidosGuardados = document.querySelector("#listaPedidosGuardados");
const vaciarPedidosGuardados = document.querySelector("#vaciarPedidosGuardados");

// Acceso a pedidos locales por teléfono
const overlayAccesoPedidos = document.querySelector("#overlayAccesoPedidos");
const panelAccesoPedidos = document.querySelector("#panelAccesoPedidos");
const cerrarAccesoPedidos = document.querySelector("#cerrarAccesoPedidos");
const formularioAccesoPedidos = document.querySelector("#formularioAccesoPedidos");
const telefonoAccesoPedidos = document.querySelector("#telefonoAccesoPedidos");

let telefonoFiltroPedidos = "";

// Menú desplegable del header
const menuAccesosHeader = document.querySelector(".menu-accesos-header");

// Login administrador
const abrirAdmin = document.querySelector("#abrirAdmin");
const overlayAdminLogin = document.querySelector("#overlayAdminLogin");
const panelLoginAdmin = document.querySelector("#panelLoginAdmin");
const cerrarLoginAdmin = document.querySelector("#cerrarLoginAdmin");
const formularioLoginAdmin = document.querySelector("#formularioLoginAdmin");

// Gestión de catálogo desde el panel administrador
const abrirGestionProductos = document.querySelector("#abrirGestionProductos");
const overlayGestionCatalogo = document.querySelector("#overlayGestionCatalogo");
const panelGestionCatalogo = document.querySelector("#panelGestionCatalogo");
const cerrarGestionCatalogo = document.querySelector("#cerrarGestionCatalogo");
const listaGestionCatalogo = document.querySelector("#listaGestionCatalogo");
const refrescarGestionCatalogo = document.querySelector("#refrescarGestionCatalogo");

const abrirFormularioNuevoProducto = document.querySelector("#abrirFormularioNuevoProducto");
const abrirFormularioNuevaOferta = document.querySelector("#abrirFormularioNuevaOferta");
const formularioNuevoCatalogo = document.querySelector("#formularioNuevoCatalogo");

// Panel administrador de pedidos reales
const overlayPedidosAdmin = document.querySelector("#overlayPedidosAdmin");
const panelPedidosAdmin = document.querySelector("#panelPedidosAdmin");
const cerrarPedidosAdmin = document.querySelector("#cerrarPedidosAdmin");
const listaPedidosAdmin = document.querySelector("#listaPedidosAdmin");
const refrescarPedidosAdmin = document.querySelector("#refrescarPedidosAdmin");
const cerrarSesionAdmin = document.querySelector("#cerrarSesionAdmin");

// =============================
// UTILIDADES GENERALES
// =============================

// Formatea números como precios argentinos.
function formatearPrecio(precio) {
  return precio.toLocaleString("es-AR");
}

// Convierte categorías internas en textos legibles.
function formatearCategoria(categoria) {
  const categorias = {
    yerba: "Yerba",
    mate: "Mate",
    accesorio: "Accesorio",
    combo: "Combo"
  };

  return categorias[categoria] || categoria;
}

function supabaseEstaDisponible() {
  return typeof supabaseClient !== "undefined" && supabaseClient !== null;
}

// =============================
// MEJORAS VISUALES Y ANIMACIONES
// =============================

let observadorAnimaciones = null;

// Detecta si la PC tiene activada la opción "reducir movimiento".
function usuarioPrefiereMenosMovimiento() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Detecta si el evento viene de una pantalla táctil.
function esDispositivoTouch(evento) {
  return evento.pointerType === "touch";
}

function crearObservadorAnimaciones() {
  // Si el usuario prefiere menos movimiento, no usamos animaciones de entrada.
  // Pero los efectos suaves de hover se mantienen.
  if (usuarioPrefiereMenosMovimiento() || !("IntersectionObserver" in window)) {
    return;
  }

  observadorAnimaciones = new IntersectionObserver(
    entradas => {
      entradas.forEach(entrada => {
        if (!entrada.isIntersecting) {
          return;
        }

        entrada.target.classList.add("visible");
        observadorAnimaciones.unobserve(entrada.target);
      });
    },
    {
      threshold: 0.16,
      rootMargin: "0px 0px -56px 0px"
    }
  );
}

function activarAnimacionEntrada(elemento, indice = 0) {
  if (!elemento) {
    return;
  }

  const delay = Math.min(indice, 8) * 70;

  elemento.style.setProperty("--reveal-delay", `${delay}ms`);
  elemento.classList.add("animar-entrada");

  // Si la PC tiene "reducir movimiento", mostramos el elemento directamente.
  if (usuarioPrefiereMenosMovimiento() || !("IntersectionObserver" in window)) {
    elemento.classList.add("visible");
    return;
  }

  if (!observadorAnimaciones) {
    crearObservadorAnimaciones();
  }

  if (observadorAnimaciones) {
    observadorAnimaciones.observe(elemento);
  }
}

function iniciarAnimacionesEntrada() {
  const selectoresAnimados = [
    ".hero-texto",
    "#catalogo > h2",
    "#catalogo > .descripcion",
    ".controles",
    ".ofertas-encabezado",
    ".contacto-encabezado",
    ".contacto-card",
    ".contacto-formulario-contenedor",
    ".mapa-contenedor",
    ".footer"
  ];

  const elementosAnimados = new Set();

  selectoresAnimados.forEach(selector => {
    document.querySelectorAll(selector).forEach(elemento => {
      elementosAnimados.add(elemento);
    });
  });

  Array.from(elementosAnimados).forEach((elemento, indice) => {
    activarAnimacionEntrada(elemento, indice);
  });
}

function animarContadorCarrito() {
  contadorCarrito.classList.remove("contador-pulso");
  void contadorCarrito.offsetWidth;
  contadorCarrito.classList.add("contador-pulso");
}

function actualizarHeaderAlScroll() {
  const header = document.querySelector(".header");

  if (!header) {
    return;
  }

  header.classList.toggle("header-compacta", window.scrollY > 24);
}

function actualizarNavegacionActiva() {
  const enlaces = document.querySelectorAll(".nav a[href^='#']");
  let seccionActual = "";

  enlaces.forEach(enlace => {
    const seccion = document.querySelector(enlace.getAttribute("href"));

    if (seccion && seccion.offsetTop <= window.scrollY + 180) {
      seccionActual = seccion.id;
    }
  });

  enlaces.forEach(enlace => {
    enlace.classList.toggle(
      "activo",
      enlace.getAttribute("href") === `#${seccionActual}`
    );
  });
}

function actualizarEstadoVisualScroll() {
  actualizarHeaderAlScroll();
  actualizarNavegacionActiva();
}

function actualizarFocoHero(evento) {
  // En pantallas táctiles no aplicamos el efecto interactivo.
  if (esDispositivoTouch(evento)) {
    return;
  }

  const hero = document.querySelector(".hero");

  if (!hero) {
    return;
  }

  const medidas = hero.getBoundingClientRect();
  const x = ((evento.clientX - medidas.left) / medidas.width) * 100;
  const y = ((evento.clientY - medidas.top) / medidas.height) * 100;

  hero.style.setProperty("--hero-x", `${Math.max(0, Math.min(100, x)).toFixed(2)}%`);
  hero.style.setProperty("--hero-y", `${Math.max(0, Math.min(100, y)).toFixed(2)}%`);
}

function reiniciarFocoHero() {
  const hero = document.querySelector(".hero");

  if (!hero) {
    return;
  }

  hero.style.removeProperty("--hero-x");
  hero.style.removeProperty("--hero-y");
}

function iniciarFocoHeroPremium() {
  const hero = document.querySelector(".hero");

  if (!hero || hero.dataset.interaccionPremium === "lista") {
    return;
  }

  hero.dataset.interaccionPremium = "lista";
  hero.addEventListener("pointermove", actualizarFocoHero);
  hero.addEventListener("pointerleave", reiniciarFocoHero);
}

function actualizarInteraccionTarjeta(tarjeta, evento) {
  // En pantallas táctiles no aplicamos tilt ni luz dinámica.
  if (esDispositivoTouch(evento)) {
    return;
  }

  const medidas = tarjeta.getBoundingClientRect();
  const x = ((evento.clientX - medidas.left) / medidas.width) * 100;
  const y = ((evento.clientY - medidas.top) / medidas.height) * 100;
  const inclinacionX = ((50 - y) / 9).toFixed(2);
  const inclinacionY = ((x - 50) / 10).toFixed(2);

  tarjeta.style.setProperty("--pointer-x", `${Math.max(0, Math.min(100, x)).toFixed(2)}%`);
  tarjeta.style.setProperty("--pointer-y", `${Math.max(0, Math.min(100, y)).toFixed(2)}%`);
  tarjeta.style.setProperty("--tilt-x", `${inclinacionX}deg`);
  tarjeta.style.setProperty("--tilt-y", `${inclinacionY}deg`);
  tarjeta.classList.add("interactuando");
}

function limpiarInteraccionTarjeta(tarjeta) {
  tarjeta.classList.remove("interactuando");
  tarjeta.style.removeProperty("--pointer-x");
  tarjeta.style.removeProperty("--pointer-y");
  tarjeta.style.removeProperty("--tilt-x");
  tarjeta.style.removeProperty("--tilt-y");
}

function activarInteraccionPremiumTarjeta(tarjeta) {
  // Ya no bloqueamos este efecto por prefers-reduced-motion.
  // Así la luz verde/dorada funciona aunque la PC tenga "reducir movimiento".
  if (!tarjeta || tarjeta.dataset.interaccionPremium === "lista") {
    return;
  }

  tarjeta.dataset.interaccionPremium = "lista";

  tarjeta.addEventListener("pointermove", evento => {
    actualizarInteraccionTarjeta(tarjeta, evento);
  });

  tarjeta.addEventListener("pointerleave", () => {
    limpiarInteraccionTarjeta(tarjeta);
  });
}

// =============================
// SUPABASE: CATÁLOGO PÚBLICO
// =============================

// Adapta un producto de Supabase al formato que usa la tienda.
function normalizarProductoSupabase(producto) {
  return {
    id: producto.id,
    nombre: producto.nombre,
    categoria: producto.categoria,
    precio: Number(producto.precio),
    imagen: producto.imagen,
    etiqueta: producto.etiqueta,
    descripcion: producto.descripcion,
    presentacion: producto.presentacion,
    caracteristicas: producto.caracteristicas || [],
    stock: Number(producto.stock || 0)
  };
}

// Adapta una oferta de Supabase al formato que usa la tienda.
function normalizarOfertaSupabase(oferta) {
  return {
    id: oferta.id,
    nombre: oferta.nombre,
    categoria: oferta.categoria,
    precio: Number(oferta.precio),
    precioAnterior: Number(oferta.precio_anterior),
    descripcion: oferta.descripcion,
    imagen: oferta.imagen,
    etiqueta: oferta.etiqueta,
    stock: Number(oferta.stock || 0)
  };
}

// Trae productos/ofertas activos desde Supabase. Si falla, queda data.js como respaldo.
async function cargarDatosDesdeSupabase() {
  if (!supabaseEstaDisponible()) {
    console.warn("Supabase no está disponible. Se usarán los datos locales de data.js.");
    return;
  }

  try {
    const { data: productosSupabase, error: errorProductos } = await supabaseClient
      .from("productos")
      .select("*")
      .eq("activo", true)
      .order("id", { ascending: true });

    if (errorProductos) {
      throw errorProductos;
    }

    const { data: ofertasSupabase, error: errorOfertas } = await supabaseClient
      .from("ofertas")
      .select("*")
      .eq("activo", true)
      .order("id", { ascending: true });

    if (errorOfertas) {
      throw errorOfertas;
    }

    if (Array.isArray(productosSupabase)) {
      productos.length = 0;

      productosSupabase.forEach(producto => {
        productos.push(normalizarProductoSupabase(producto));
      });
    }

    if (Array.isArray(ofertasSupabase)) {
      ofertas.length = 0;

      ofertasSupabase.forEach(oferta => {
        ofertas.push(normalizarOfertaSupabase(oferta));
      });
    }

    console.log("Productos y ofertas cargados desde Supabase.");
    
  } catch (error) {
    console.error("No se pudieron cargar datos desde Supabase. Se usarán los datos locales:", error);
  }
}

// Busca un producto u oferta por ID, útil para carrito y pedidos.
function obtenerProductoPorId(idProducto) {
  return (
    productos.find(producto => producto.id === idProducto) ||
    ofertas.find(oferta => oferta.id === idProducto)
  );
}

// =============================
// CARRITO EN LOCALSTORAGE
// =============================

// Guarda solo ID y cantidad para recuperar datos actualizados desde el catálogo.
function guardarCarritoEnStorage() {
  const carritoParaGuardar = carrito.map(producto => {
    return {
      id: producto.id,
      cantidad: producto.cantidad
    };
  });

  localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carritoParaGuardar));
}

// Recupera el carrito guardado en el navegador.
function cargarCarritoDesdeStorage() {
  const carritoGuardado = localStorage.getItem(CLAVE_CARRITO);

  if (!carritoGuardado) {
    return;
  }

  try {
    const carritoParseado = JSON.parse(carritoGuardado);

    carrito = carritoParseado
      .map(item => {
        const productoEncontrado = obtenerProductoPorId(item.id);

        if (!productoEncontrado) {
          return null;
        }

        return {
          ...productoEncontrado,
          cantidad: item.cantidad
        };
      })
      .filter(item => item !== null);
  } catch (error) {
    console.error("Error al cargar el carrito:", error);
    localStorage.removeItem(CLAVE_CARRITO);
  }
}

// =============================
// PEDIDOS: CREACIÓN Y GUARDADO
// =============================

// Genera un número simple de pedido basado en fecha y hora.
function generarNumeroPedido() {
  const fecha = new Date();

  const año = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  const hora = String(fecha.getHours()).padStart(2, "0");
  const minutos = String(fecha.getMinutes()).padStart(2, "0");
  const segundos = String(fecha.getSeconds()).padStart(2, "0");

  return `CM-${año}${mes}${dia}-${hora}${minutos}${segundos}`;
}

// Calcula el total actual del carrito.
function obtenerTotalCarrito() {
  return carrito.reduce((suma, producto) => {
    return suma + producto.precio * producto.cantidad;
  }, 0);
}

// Guarda una copia local del pedido y devuelve el objeto pedido completo.
function guardarPedido(datosCliente) {
  const numeroPedido = generarNumeroPedido();

  const pedido = {
    numero: numeroPedido,
    fecha: new Date().toISOString(),
    cliente: datosCliente,
    productos: carrito.map(producto => {
      return {
        id: producto.id,
        nombre: producto.nombre,
        cantidad: producto.cantidad,
        precioUnitario: producto.precio,
        subtotal: producto.precio * producto.cantidad
      };
    }),
    total: obtenerTotalCarrito(),
    estado: "Pendiente"
  };

  const pedidosGuardados = JSON.parse(localStorage.getItem(CLAVE_PEDIDOS)) || [];

  pedidosGuardados.push(pedido);

  localStorage.setItem(CLAVE_PEDIDOS, JSON.stringify(pedidosGuardados));

  return pedido;
}

// Guarda el pedido real en Supabase junto con sus productos.
async function guardarPedidoEnSupabase(pedido) {
  if (!supabaseEstaDisponible()) {
    console.warn("Supabase no está disponible. El pedido quedó guardado solo de forma local.");
    return false;
  }

  const pedidoParaGuardar = {
    numero: pedido.numero,
    fecha: pedido.fecha,
    cliente_nombre: pedido.cliente.nombre,
    cliente_telefono: pedido.cliente.telefono,
    entrega: pedido.cliente.entrega,
    direccion: pedido.cliente.direccion || null,
    pago: pedido.cliente.pago,
    comentario: pedido.cliente.comentario || null,
    total: pedido.total,
    estado: pedido.estado,
    origen: "web"
  };

  const { error: errorPedido } = await supabaseClient
    .from("pedidos")
    .insert(pedidoParaGuardar);

  if (errorPedido) {
    console.error("Error al guardar el pedido en Supabase:", errorPedido);
    return false;
  }

  const itemsParaGuardar = pedido.productos.map(producto => {
    return {
      pedido_numero: pedido.numero,
      producto_id: producto.id,
      nombre: producto.nombre,
      cantidad: producto.cantidad,
      precio_unitario: producto.precioUnitario,
      subtotal: producto.subtotal
    };
  });

  const { error: errorItems } = await supabaseClient
    .from("pedido_items")
    .insert(itemsParaGuardar);

  if (errorItems) {
    console.error("Error al guardar los productos del pedido en Supabase:", errorItems);
    return false;
  }

  console.log("Pedido guardado en Supabase:", pedido.numero);
  return true;
}

// =============================
// HISTORIAL LOCAL DE PEDIDOS
// =============================

// Obtiene pedidos guardados en este navegador. No es una base de datos real.
function obtenerPedidosGuardados() {
  const pedidosGuardados = JSON.parse(localStorage.getItem(CLAVE_PEDIDOS)) || [];

  if (!Array.isArray(pedidosGuardados)) {
    return [];
  }

  return pedidosGuardados;
}

// Muestra fechas de pedidos con formato local.
function formatearFechaPedido(fechaISO) {
  const fecha = new Date(fechaISO);

  return fecha.toLocaleString("es-AR", {
    dateStyle: "short",
    timeStyle: "short"
  });
}

// Convierte valores internos de entrega en textos legibles.
function formatearEntrega(entrega) {
  const entregas = {
    retiro: "Retiro / punto de encuentro",
    envio: "Envío a domicilio",
    coordinar: "Coordinar por WhatsApp"
  };

  return entregas[entrega] || entrega;
}

// Evita insertar texto de usuarios como HTML ejecutable.
function escaparHTML(texto) {
  const elemento = document.createElement("div");
  elemento.textContent = String(texto ?? "");
  return elemento.innerHTML;
}

function escaparAtributo(texto) {
  return String(texto ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function crearOpcionesCategoria(categoriaActual) {
  const categorias = {
    yerba: "Yerba",
    mate: "Mate",
    accesorio: "Accesorio",
    combo: "Combo"
  };

  return Object.entries(categorias)
    .map(([valor, texto]) => {
      const seleccionado = valor === categoriaActual ? "selected" : "";

      return `
        <option value="${valor}" ${seleccionado}>
          ${texto}
        </option>
      `;
    })
    .join("");
}

function limpiarNombreArchivo(nombreArchivo) {
  return nombreArchivo
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9.-]/g, "");
}

async function subirImagenCatalogo(evento) {
  const boton = evento.currentTarget;
  const tarjeta = boton.closest(".gestion-catalogo-card");

  const inputArchivo = tarjeta.querySelector(".input-gestion-archivo");
  const inputImagen = tarjeta.querySelector(".input-gestion-imagen");
  const previewImagen = tarjeta.querySelector(".gestion-catalogo-preview img");

  const tabla = boton.dataset.tabla;
  const id = boton.dataset.id;

  const archivo = inputArchivo.files[0];

  if (!archivo) {
    alert("Seleccioná una imagen para subir.");
    return;
  }

  if (!archivo.type.startsWith("image/")) {
    alert("El archivo seleccionado debe ser una imagen.");
    return;
  }

  const tamañoMaximoMB = 5;
  const tamañoMaximoBytes = tamañoMaximoMB * 1024 * 1024;

  if (archivo.size > tamañoMaximoBytes) {
    alert(`La imagen no puede superar los ${tamañoMaximoMB} MB.`);
    return;
  }

  const nombreLimpio = limpiarNombreArchivo(archivo.name);
  const rutaArchivo = `${tabla}/${id}-${Date.now()}-${nombreLimpio}`;

  boton.textContent = "Subiendo...";
  boton.disabled = true;

  const { error: errorUpload } = await supabaseClient.storage
    .from("catalogo")
    .upload(rutaArchivo, archivo, {
      cacheControl: "3600",
      upsert: false
    });

  if (errorUpload) {
    console.error("Error al subir imagen:", errorUpload);
    alert("No se pudo subir la imagen.");

    boton.textContent = "Subir imagen";
    boton.disabled = false;

    return;
  }

  const { data } = supabaseClient.storage
    .from("catalogo")
    .getPublicUrl(rutaArchivo);

  if (!data || !data.publicUrl) {
    alert("La imagen se subió, pero no se pudo obtener la URL pública.");

    boton.textContent = "Subir imagen";
    boton.disabled = false;

    return;
  }

  inputImagen.value = data.publicUrl;
  previewImagen.src = data.publicUrl;

  boton.textContent = "Imagen subida";

  setTimeout(() => {
    boton.textContent = "Subir imagen";
    boton.disabled = false;
  }, 1200);
}

// Renderiza el historial local de pedidos.
function normalizarTelefono(telefono) {
  return String(telefono ?? "").replace(/\D/g, "");
}

function telefonosCoinciden(telefonoPedido, telefonoIngresado) {
  const telefonoPedidoLimpio = normalizarTelefono(telefonoPedido);
  const telefonoIngresadoLimpio = normalizarTelefono(telefonoIngresado);

  if (telefonoPedidoLimpio.length < 6 || telefonoIngresadoLimpio.length < 6) {
    return false;
  }

  return (
    telefonoPedidoLimpio === telefonoIngresadoLimpio ||
    telefonoPedidoLimpio.endsWith(telefonoIngresadoLimpio) ||
    telefonoIngresadoLimpio.endsWith(telefonoPedidoLimpio)
  );
}

// Renderiza el historial local de pedidos.
// Si recibe un teléfono, muestra solo los pedidos asociados a ese número.
function mostrarPedidosGuardados(telefonoFiltro = "") {
  const pedidosOriginales = obtenerPedidosGuardados();

  const pedidosFiltrados = telefonoFiltro
    ? pedidosOriginales.filter(pedido => {
        return telefonosCoinciden(pedido.cliente?.telefono, telefonoFiltro);
      })
    : pedidosOriginales;

  const pedidos = pedidosFiltrados.reverse();

  listaPedidosGuardados.innerHTML = "";

  if (pedidos.length === 0) {
    listaPedidosGuardados.innerHTML = `
      <p class="pedidos-vacio">
        No encontramos pedidos guardados para ese teléfono en este navegador.
      </p>
    `;
    return;
  }

  pedidos.forEach(pedido => {
    const productosHTML = pedido.productos
      .map(producto => {
        return `
          <p>
            ${escaparHTML(producto.nombre)} x${producto.cantidad} -
            $${formatearPrecio(producto.subtotal)}
          </p>
        `;
      })
      .join("");

    const tarjeta = document.createElement("article");
    tarjeta.classList.add("pedido-card");

    tarjeta.innerHTML = `
      <div class="pedido-card-header">
        <div>
          <h3>${escaparHTML(pedido.numero)}</h3>
          <p class="pedido-fecha">${formatearFechaPedido(pedido.fecha)}</p>
        </div>

        <span class="pedido-estado">${escaparHTML(pedido.estado)}</span>
      </div>

      <div class="pedido-datos">
        <p><strong>Cliente:</strong> ${escaparHTML(pedido.cliente.nombre)}</p>
        <p><strong>Teléfono:</strong> ${escaparHTML(pedido.cliente.telefono)}</p>
        <p><strong>Entrega:</strong> ${escaparHTML(formatearEntrega(pedido.cliente.entrega))}</p>
        <p><strong>Pago:</strong> ${escaparHTML(pedido.cliente.pago)}</p>
      </div>

      <div class="pedido-productos">
        ${productosHTML}
      </div>

      <div class="pedido-total">
        <span>Total</span>
        <strong>$${formatearPrecio(pedido.total)}</strong>
      </div>
    `;

    listaPedidosGuardados.appendChild(tarjeta);
  });
}

// =============================
// ADMIN: AUTENTICACIÓN Y PEDIDOS
// =============================

// Verifica si la sesión actual pertenece a un usuario administrador.
async function usuarioActualEsAdmin() {
  if (!supabaseEstaDisponible()) {
    return false;
  }

  const { data: sessionData, error: errorSession } = await supabaseClient.auth.getSession();

  if (errorSession || !sessionData.session) {
    return false;
  }

  const userId = sessionData.session.user.id;

  const { data: adminData, error: errorAdmin } = await supabaseClient
    .from("admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (errorAdmin || !adminData) {
    return false;
  }

  return true;
}

// Abre el modal de login administrador.
function abrirLoginAdmin() {
  panelLoginAdmin.classList.add("activo");
  overlayAdminLogin.classList.add("activo");
}

// Cierra el modal de login administrador.
function cerrarPanelLoginAdmin() {
  panelLoginAdmin.classList.remove("activo");
  overlayAdminLogin.classList.remove("activo");
}

// Abre el panel de pedidos reales guardados en Supabase.
function abrirPanelPedidosAdmin() {
  panelPedidosAdmin.classList.add("activo");
  overlayPedidosAdmin.classList.add("activo");
  mostrarPedidosAdminDesdeSupabase();
}

// Cierra el panel de pedidos reales.
function cerrarPanelPedidosAdmin() {
  panelPedidosAdmin.classList.remove("activo");
  overlayPedidosAdmin.classList.remove("activo");
}

// Genera las opciones del selector de estado de pedido.
function crearOpcionesEstado(estadoActual) {
  const estados = [
    "Pendiente",
    "Confirmado",
    "En preparación",
    "Listo para retirar",
    "Entregado",
    "Cancelado"
  ];

  return estados
    .map(estado => {
      const seleccionado = estado === estadoActual ? "selected" : "";

      return `
        <option value="${estado}" ${seleccionado}>
          ${estado}
        </option>
      `;
    })
    .join("");
}

// Marca un pedido como entregado y descuenta stock mediante una función RPC de Supabase.
async function entregarPedidoYDescontarStock(numeroPedido) {
  const { error } = await supabaseClient.rpc(
    "entregar_pedido_y_descontar_stock",
    {
      p_numero: numeroPedido
    }
  );

  if (error) {
    console.error("Error al entregar pedido y descontar stock:", error);
    alert(`No se pudo entregar el pedido.\n${error.message}`);
    return false;
  }

  await cargarDatosDesdeSupabase();

  mostrarProductos(productos);
  mostrarOfertas(ofertas);
  actualizarCarrito();

  return true;
}

// Actualiza el estado del pedido. Si pasa a Entregado, descuenta stock.
async function actualizarEstadoPedido(numeroPedido, nuevoEstado) {
  const esAdmin = await usuarioActualEsAdmin();

  if (!esAdmin) {
    alert("No tenés permisos para modificar pedidos.");
    return;
  }

  if (nuevoEstado === "Entregado") {
    const confirmar = confirm(
      "Al marcar este pedido como ENTREGADO se descontará el stock correspondiente.\n\n¿Querés continuar?"
    );

    if (!confirmar) {
      await mostrarPedidosAdminDesdeSupabase();
      return;
    }

    const entregado = await entregarPedidoYDescontarStock(numeroPedido);

    if (!entregado) {
      await mostrarPedidosAdminDesdeSupabase();
      return;
    }
  } else {
    const { error } = await supabaseClient
      .from("pedidos")
      .update({ estado: nuevoEstado })
      .eq("numero", numeroPedido);

    if (error) {
      console.error("Error al actualizar el estado del pedido:", error);
      alert("No se pudo actualizar el estado del pedido.");
      return;
    }
  }

  const pedidosLocales = obtenerPedidosGuardados();
  const pedidoLocal = pedidosLocales.find(pedido => pedido.numero === numeroPedido);

  if (pedidoLocal) {
    pedidoLocal.estado = nuevoEstado;
    localStorage.setItem(CLAVE_PEDIDOS, JSON.stringify(pedidosLocales));
  }

  await mostrarPedidosAdminDesdeSupabase();
}

// Carga y renderiza pedidos reales desde Supabase para el administrador.
async function mostrarPedidosAdminDesdeSupabase() {
  listaPedidosAdmin.innerHTML = `<p class="pedidos-vacio">Cargando pedidos...</p>`;

  const esAdmin = await usuarioActualEsAdmin();

  if (!esAdmin) {
    listaPedidosAdmin.innerHTML = `
      <p class="pedidos-vacio">No tenés permisos para ver los pedidos.</p>
    `;
    return;
  }

  const { data: pedidos, error: errorPedidos } = await supabaseClient
    .from("pedidos")
    .select("*")
    .order("fecha", { ascending: false });

  if (errorPedidos) {
    console.error("Error al cargar pedidos:", errorPedidos);
    listaPedidosAdmin.innerHTML = `
      <p class="pedidos-vacio">No se pudieron cargar los pedidos.</p>
    `;
    return;
  }

  if (!pedidos || pedidos.length === 0) {
    listaPedidosAdmin.innerHTML = `
      <p class="pedidos-vacio">Todavía no hay pedidos guardados en Supabase.</p>
    `;
    return;
  }

  const numerosPedidos = pedidos.map(pedido => pedido.numero);

  const { data: items, error: errorItems } = await supabaseClient
    .from("pedido_items")
    .select("*")
    .in("pedido_numero", numerosPedidos);

  if (errorItems) {
    console.error("Error al cargar productos de pedidos:", errorItems);
    listaPedidosAdmin.innerHTML = `
      <p class="pedidos-vacio">No se pudieron cargar los productos de los pedidos.</p>
    `;
    return;
  }

  const itemsPorPedido = {};

  items.forEach(item => {
    if (!itemsPorPedido[item.pedido_numero]) {
      itemsPorPedido[item.pedido_numero] = [];
    }

    itemsPorPedido[item.pedido_numero].push(item);
  });

  listaPedidosAdmin.innerHTML = "";

  pedidos.forEach(pedido => {
    const productosDelPedido = itemsPorPedido[pedido.numero] || [];

    const productosHTML = productosDelPedido
      .map(item => {
        return `
          <p>
            ${escaparHTML(item.nombre)} x${item.cantidad} -
            $${formatearPrecio(Number(item.subtotal))}
          </p>
        `;
      })
      .join("");

    const tarjeta = document.createElement("article");
    tarjeta.classList.add("pedido-card");

    tarjeta.innerHTML = `
      <div class="pedido-card-header">
        <div>
          <h3>${escaparHTML(pedido.numero)}</h3>
          <p class="pedido-fecha">${formatearFechaPedido(pedido.fecha)}</p>
        </div>

        <div class="pedido-estado-admin">
          <span class="pedido-estado">${escaparHTML(pedido.estado)}</span>

          <label>Estado</label>

          <select 
            class="select-estado-pedido" 
            data-numero="${pedido.numero}"
            data-estado-actual="${pedido.estado}"
            ${pedido.estado === "Entregado" ? "disabled" : ""}
          >
            ${crearOpcionesEstado(pedido.estado)}
          </select>
        </div>
      </div>

      <div class="pedido-datos">
        <p><strong>Cliente:</strong> ${escaparHTML(pedido.cliente_nombre)}</p>
        <p><strong>Teléfono:</strong> ${escaparHTML(pedido.cliente_telefono)}</p>
        <p><strong>Entrega:</strong> ${escaparHTML(formatearEntrega(pedido.entrega))}</p>
        <p><strong>Pago:</strong> ${escaparHTML(pedido.pago)}</p>
        <p><strong>Stock:</strong> ${pedido.stock_descontado ? "Descontado" : "Pendiente de descuento"}</p>
      </div>

      <div class="pedido-productos">
        ${productosHTML}
      </div>

      <div class="pedido-total">
        <span>Total</span>
        <strong>$${formatearPrecio(Number(pedido.total))}</strong>
      </div>
    `;

    listaPedidosAdmin.appendChild(tarjeta);
  });

  const selectoresEstado = listaPedidosAdmin.querySelectorAll(".select-estado-pedido");

  selectoresEstado.forEach(selector => {
    selector.addEventListener("change", async function () {
      const numeroPedido = this.dataset.numero;
      const estadoActual = this.dataset.estadoActual;
      const nuevoEstado = this.value;

      if (estadoActual === "Entregado") {
        alert("Este pedido ya fue entregado y no puede modificarse.");
        return;
      }

      await actualizarEstadoPedido(numeroPedido, nuevoEstado);
    });
  });
}

// Cierra la sesión de administrador.
async function cerrarSesionAdministrador() {
  if (supabaseEstaDisponible()) {
    await supabaseClient.auth.signOut();
  }

  cerrarPanelPedidosAdmin();
  alert("Sesión de administrador cerrada.");
}

// Abre el panel donde el cliente ingresa su teléfono.
function abrirPanelPedidos() {
  telefonoAccesoPedidos.value = "";
  panelAccesoPedidos.classList.add("activo");
  overlayAccesoPedidos.classList.add("activo");

  setTimeout(() => {
    telefonoAccesoPedidos.focus();
  }, 100);
}

// Cierra el panel de acceso por teléfono.
function cerrarPanelAccesoPedidos() {
  panelAccesoPedidos.classList.remove("activo");
  overlayAccesoPedidos.classList.remove("activo");
}

// Abre el historial local ya filtrado por teléfono.
function abrirPanelPedidosFiltrado(telefono) {
  telefonoFiltroPedidos = telefono;

  mostrarPedidosGuardados(telefonoFiltroPedidos);

  panelPedidos.classList.add("activo");
  overlayPedidos.classList.add("activo");
}

// Cierra el panel de historial local.
function cerrarPanelPedidos() {
  panelPedidos.classList.remove("activo");
  overlayPedidos.classList.remove("activo");
}

// Borra pedidos guardados localmente en este navegador.
function vaciarHistorialPedidos() {
  const confirmar = confirm("¿Seguro que querés borrar el historial de pedidos guardados?");

  if (!confirmar) {
    return;
  }

  localStorage.removeItem(CLAVE_PEDIDOS);
  mostrarPedidosGuardados();
}

// =============================
// RENDER: CATÁLOGO Y OFERTAS
// =============================

// Dibuja las tarjetas del catálogo de productos.
function mostrarProductos(listaProductos) {
  contenedorProductos.innerHTML = "";

  if (listaProductos.length === 0) {
    const mensajeVacio = document.createElement("div");
    mensajeVacio.classList.add("catalogo-vacio");
    mensajeVacio.textContent = "No encontramos productos con esa búsqueda.";

    contenedorProductos.appendChild(mensajeVacio);
    activarAnimacionEntrada(mensajeVacio);

    return;
  }

  listaProductos.forEach((producto, indice) => {
    const tarjeta = document.createElement("div");
    tarjeta.classList.add("producto");

    const caracteristicasHTML = (producto.caracteristicas || [])
      .map(caracteristica => `<span>${caracteristica}</span>`)
      .join("");

    tarjeta.innerHTML = `
      <div class="producto-imagen">
        <img src="${producto.imagen}" alt="${producto.nombre}">
        <span class="producto-etiqueta">${producto.etiqueta}</span>
      </div>

      <div class="producto-info">
        <div class="producto-superior">
          <p class="categoria">${formatearCategoria(producto.categoria)}</p>
          <p class="producto-presentacion">${producto.presentacion}</p>
        </div>

        <h3>${producto.nombre}</h3>

        <p class="producto-descripcion">
          ${producto.descripcion}
        </p>

        <div class="producto-caracteristicas">
          ${caracteristicasHTML}
        </div>

        <div class="producto-compra">
          <p class="precio">$${formatearPrecio(producto.precio)}</p>

          <p class="${producto.stock > 0 ? "stock-disponible" : "stock-agotado"}">
            ${producto.stock > 0 ? `Stock disponible: ${producto.stock}` : "Sin stock"}
          </p>

          <button 
            class="btn-agregar" 
            ${producto.stock <= 0 ? "disabled" : ""}
          >
            ${producto.stock > 0 ? "Agregar al carrito" : "Producto agotado"}
          </button>
        </div>
      </div>
    `;

    const botonAgregar = tarjeta.querySelector(".btn-agregar");

    botonAgregar.addEventListener("click", () => {
      agregarAlCarrito(producto.id, 1);
    });

    contenedorProductos.appendChild(tarjeta);
    activarAnimacionEntrada(tarjeta, indice);
    activarInteraccionPremiumTarjeta(tarjeta);
  });
}

// Dibuja las tarjetas de ofertas y combos.
function mostrarOfertas(listaOfertas) {
  if (!contenedorOfertas) {
    return;
  }

  contenedorOfertas.innerHTML = "";

  if (listaOfertas.length === 0) {
    const mensajeVacio = document.createElement("div");
    mensajeVacio.classList.add("catalogo-vacio");
    mensajeVacio.textContent = "No hay ofertas activas por el momento.";

    contenedorOfertas.appendChild(mensajeVacio);
    activarAnimacionEntrada(mensajeVacio);

    return;
  }

  listaOfertas.forEach((oferta, indice) => {
    const ahorro = oferta.precioAnterior - oferta.precio;

    const tarjeta = document.createElement("div");
    tarjeta.classList.add("oferta-card");

    tarjeta.innerHTML = `
      <span class="oferta-etiqueta">${oferta.etiqueta}</span>

      <img src="${oferta.imagen}" alt="${oferta.nombre}">

      <div class="oferta-info">
        <h3>${oferta.nombre}</h3>
        <p class="oferta-descripcion">${oferta.descripcion}</p>

        <div class="precios-oferta">
          <span class="precio-anterior">$${formatearPrecio(oferta.precioAnterior)}</span>
          <span class="precio-oferta">$${formatearPrecio(oferta.precio)}</span>
        </div>

        <p class="ahorro">Ahorrás $${formatearPrecio(ahorro)}</p>

        <p class="${oferta.stock > 0 ? "stock-disponible" : "stock-agotado"}">
          ${oferta.stock > 0 ? `Stock disponible: ${oferta.stock}` : "Sin stock"}
        </p>

        <button 
          class="btn-oferta" 
          ${oferta.stock <= 0 ? "disabled" : ""}
        >
          ${oferta.stock > 0 ? "Agregar al carrito" : "Combo agotado"}
        </button>
      </div>
    `;

    const botonOferta = tarjeta.querySelector(".btn-oferta");

    botonOferta.addEventListener("click", () => {
      agregarAlCarrito(oferta.id, 1);
    });

    contenedorOfertas.appendChild(tarjeta);
    activarAnimacionEntrada(tarjeta, indice);
    activarInteraccionPremiumTarjeta(tarjeta);
  });
}

// Aplica buscador y filtro de categoría sobre productos.
function filtrarProductos() {
  const textoBusqueda = buscador.value.toLowerCase();
  const categoriaSeleccionada = filtroCategoria.value;

  const productosFiltrados = productos.filter(producto => {
    const coincideNombre = producto.nombre.toLowerCase().includes(textoBusqueda);

    const coincideCategoria =
      categoriaSeleccionada === "todos" || producto.categoria === categoriaSeleccionada;

    return coincideNombre && coincideCategoria;
  });

  mostrarProductos(productosFiltrados);
}

function renderizarTiendaPublica() {
  const hayFiltrosActivos =
    buscador.value.trim() !== "" || filtroCategoria.value !== "todos";

  if (hayFiltrosActivos) {
    filtrarProductos();
  } else {
    mostrarProductos(productos);
  }

  mostrarOfertas(ofertas);
}

// =============================
// CARRITO: AGREGAR, QUITAR Y CANTIDADES
// =============================

// Agrega productos respetando stock disponible.
function agregarAlCarrito(idProducto, cantidadElegida) {
  const productoEncontrado = obtenerProductoPorId(idProducto);

  if (!productoEncontrado) {
    alert("No se encontró el producto.");
    return;
  }

  if (productoEncontrado.stock <= 0) {
    alert("Este producto no tiene stock disponible.");
    return;
  }

  const productoEnCarrito = carrito.find(producto => producto.id === idProducto);

  const cantidadActualEnCarrito = productoEnCarrito ? productoEnCarrito.cantidad : 0;
  const cantidadFinal = cantidadActualEnCarrito + cantidadElegida;

  if (cantidadFinal > productoEncontrado.stock) {
    alert(`Solo hay ${productoEncontrado.stock} unidades disponibles.`);
    return;
  }

  if (productoEnCarrito) {
    productoEnCarrito.cantidad += cantidadElegida;
  } else {
    carrito.push({
      ...productoEncontrado,
      cantidad: cantidadElegida
    });
  }

  actualizarCarrito();
  animarContadorCarrito();
  abrirPanelCarrito();
}

// Redibuja el carrito lateral y actualiza totales.
function actualizarCarrito() {
  listaCarrito.innerHTML = "";

  if (carrito.length === 0) {
    listaCarrito.innerHTML = `<p class="carrito-vacio">El carrito está vacío.</p>`;
  }

  carrito.forEach(producto => {
    const item = document.createElement("div");
    item.classList.add("item-carrito");

    item.innerHTML = `
      <h3>${producto.nombre}</h3>
      <p>Precio unitario: $${formatearPrecio(producto.precio)}</p>

      <div class="selector-cantidad-carrito">
        <button type="button" class="btn-restar-carrito">-</button>
        <span>${producto.cantidad}</span>
        <button type="button" class="btn-sumar-carrito">+</button>
      </div>

      <p>Subtotal: $${formatearPrecio(producto.precio * producto.cantidad)}</p>

      <div class="acciones-carrito">
        <button class="btn-eliminar-carrito">Eliminar</button>
      </div>
    `;

    const botonRestar = item.querySelector(".btn-restar-carrito");
    const botonSumar = item.querySelector(".btn-sumar-carrito");
    const botonEliminar = item.querySelector(".btn-eliminar-carrito");

    botonRestar.addEventListener("click", () => {
      disminuirCantidadCarrito(producto.id);
    });

    botonSumar.addEventListener("click", () => {
      aumentarCantidadCarrito(producto.id);
    });

    botonEliminar.addEventListener("click", () => {
      eliminarDelCarrito(producto.id);
    });

    listaCarrito.appendChild(item);
  });

  const cantidadTotal = carrito.reduce((total, producto) => {
    return total + producto.cantidad;
  }, 0);

  const precioTotal = carrito.reduce((total, producto) => {
    return total + producto.precio * producto.cantidad;
  }, 0);

  contadorCarrito.textContent = cantidadTotal;
  totalCarrito.textContent = `$${formatearPrecio(precioTotal)}`;

  guardarCarritoEnStorage();
}

// Elimina por completo un producto del carrito.
function eliminarDelCarrito(idProducto) {
  carrito = carrito.filter(producto => producto.id !== idProducto);
  actualizarCarrito();
}

// Aumenta cantidad sin superar el stock.
function aumentarCantidadCarrito(idProducto) {
  const productoEnCarrito = carrito.find(producto => producto.id === idProducto);
  const productoActualizado = obtenerProductoPorId(idProducto);

  if (!productoEnCarrito || !productoActualizado) {
    return;
  }

  if (productoEnCarrito.cantidad >= productoActualizado.stock) {
    alert(`Solo hay ${productoActualizado.stock} unidades disponibles.`);
    return;
  }

  productoEnCarrito.cantidad++;

  actualizarCarrito();
}

// Disminuye cantidad sin bajar de 1.
function disminuirCantidadCarrito(idProducto) {
  const productoEnCarrito = carrito.find(producto => producto.id === idProducto);

  if (productoEnCarrito && productoEnCarrito.cantidad > 1) {
    productoEnCarrito.cantidad--;
  }

  actualizarCarrito();
}

// Abre el carrito lateral.
function abrirPanelCarrito() {
  carritoPanel.classList.add("activo");
  overlayCarrito.classList.add("activo");
}

// Cierra el carrito lateral.
function cerrarPanelCarrito() {
  carritoPanel.classList.remove("activo");
  overlayCarrito.classList.remove("activo");
}

// Vacía todo el carrito.
function vaciarTodoElCarrito() {
  carrito = [];
  actualizarCarrito();
}

// =============================
// CHECKOUT Y WHATSAPP
// =============================

// Redibuja el resumen del pedido dentro del checkout.
function actualizarResumenCheckout() {
  resumenCheckoutItems.innerHTML = "";

  carrito.forEach(producto => {
    const item = document.createElement("div");
    item.classList.add("item-resumen-checkout");

    item.innerHTML = `
      <h4>${producto.nombre}</h4>
      <p>Cantidad: ${producto.cantidad}</p>
      <p>Subtotal: $${formatearPrecio(producto.precio * producto.cantidad)}</p>
    `;

    resumenCheckoutItems.appendChild(item);
  });

  const total = carrito.reduce((suma, producto) => {
    return suma + producto.precio * producto.cantidad;
  }, 0);

  totalCheckout.textContent = `$${formatearPrecio(total)}`;
}

// Abre checkout solo si hay productos en el carrito.
function abrirCheckout() {
  if (carrito.length === 0) {
    alert("Tu carrito está vacío.");
    return;
  }

  actualizarResumenCheckout();
  cerrarPanelCarrito();

  checkoutPanel.classList.add("activo");
  overlayCheckout.classList.add("activo");
}

// Cierra checkout.
function cerrarPanelCheckout() {
  checkoutPanel.classList.remove("activo");
  overlayCheckout.classList.remove("activo");
}

// Arma el mensaje final y abre WhatsApp con el pedido listo.
function enviarPedidoPorWhatsApp(pedido) {
  const numeroWhatsApp = "5493388673217";

  let mensaje = "Hola, quiero realizar el siguiente pedido:\n\n";

  mensaje += `NÚMERO DE PEDIDO: ${pedido.numero}\n\n`;

  mensaje += "DATOS DEL CLIENTE\n";
  mensaje += `Nombre: ${pedido.cliente.nombre}\n`;
  mensaje += `Teléfono: ${pedido.cliente.telefono}\n`;
  mensaje += `Entrega: ${pedido.cliente.entrega}\n`;
  // No se incluye dirección porque actualmente no hay envíos a domicilio.
  mensaje += `Método de pago: ${pedido.cliente.pago}\n`;

  if (pedido.cliente.comentario !== "") {
    mensaje += `Comentario: ${pedido.cliente.comentario}\n`;
  }

  mensaje += "\nPRODUCTOS\n";

  pedido.productos.forEach(producto => {
    mensaje += `- ${producto.nombre} x${producto.cantidad} - $${formatearPrecio(producto.subtotal)}\n`;
  });

  mensaje += `\nTOTAL: $${formatearPrecio(pedido.total)}`;

  const url = `https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(mensaje)}`;

  window.open(url, "_blank");
}

function cerrarMenuAccesosHeader() {
  if (menuAccesosHeader) {
    menuAccesosHeader.removeAttribute("open");
  }
}

// =============================
// EVENTOS PRINCIPALES
// =============================

buscador.addEventListener("input", filtrarProductos);
filtroCategoria.addEventListener("change", filtrarProductos);

window.addEventListener("scroll", actualizarEstadoVisualScroll, { passive: true });

abrirCarrito.addEventListener("click", abrirPanelCarrito);
cerrarCarrito.addEventListener("click", cerrarPanelCarrito);
overlayCarrito.addEventListener("click", cerrarPanelCarrito);

vaciarCarrito.addEventListener("click", vaciarTodoElCarrito);
finalizarCompra.addEventListener("click", abrirCheckout);

cerrarCheckout.addEventListener("click", cerrarPanelCheckout);
overlayCheckout.addEventListener("click", cerrarPanelCheckout);

abrirPedidos.addEventListener("click", function () {cerrarMenuAccesosHeader(); abrirPanelPedidos();});

cerrarAccesoPedidos.addEventListener("click", cerrarPanelAccesoPedidos);
overlayAccesoPedidos.addEventListener("click", cerrarPanelAccesoPedidos);

formularioAccesoPedidos.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const telefono = telefonoAccesoPedidos.value.trim();

  if (telefono === "") {
    alert("Ingresá el teléfono que usaste para hacer el pedido.");
    return;
  }

  if (normalizarTelefono(telefono).length < 6) {
    alert("Ingresá un teléfono válido.");
    return;
  }

  cerrarPanelAccesoPedidos();
  abrirPanelPedidosFiltrado(telefono);
});

cerrarPedidos.addEventListener("click", cerrarPanelPedidos);
overlayPedidos.addEventListener("click", cerrarPanelPedidos);
vaciarPedidosGuardados.addEventListener("click", vaciarHistorialPedidos);

abrirAdmin.addEventListener("click", async function () {
  cerrarMenuAccesosHeader();

  const esAdmin = await usuarioActualEsAdmin();

  if (esAdmin) {
    abrirPanelPedidosAdmin();
  } else {
    abrirLoginAdmin();
  }
});

document.addEventListener("click", function (evento) {
  if (!menuAccesosHeader) {
    return;
  }

  const clickDentroDelMenu = menuAccesosHeader.contains(evento.target);

  if (!clickDentroDelMenu) {
    cerrarMenuAccesosHeader();
  }
});

cerrarLoginAdmin.addEventListener("click", cerrarPanelLoginAdmin);
overlayAdminLogin.addEventListener("click", cerrarPanelLoginAdmin);

cerrarPedidosAdmin.addEventListener("click", cerrarPanelPedidosAdmin);
overlayPedidosAdmin.addEventListener("click", cerrarPanelPedidosAdmin);

refrescarPedidosAdmin.addEventListener("click", mostrarPedidosAdminDesdeSupabase);
cerrarSesionAdmin.addEventListener("click", cerrarSesionAdministrador);

abrirGestionProductos.addEventListener("click", abrirPanelGestionCatalogo);
cerrarGestionCatalogo.addEventListener("click", cerrarPanelGestionCatalogo);
overlayGestionCatalogo.addEventListener("click", cerrarPanelGestionCatalogo);
refrescarGestionCatalogo.addEventListener("click", mostrarGestionCatalogoDesdeSupabase);

abrirFormularioNuevoProducto.addEventListener("click", function () {
  mostrarFormularioNuevoCatalogo("producto");
});

abrirFormularioNuevaOferta.addEventListener("click", function () {
  mostrarFormularioNuevoCatalogo("oferta");
});

formularioLoginAdmin.addEventListener("submit", async function (evento) {
  evento.preventDefault();

  const email = document.querySelector("#emailAdmin").value.trim();
  const password = document.querySelector("#passwordAdmin").value.trim();

  if (email === "" || password === "") {
    alert("Completá email y contraseña.");
    return;
  }

  if (!supabaseEstaDisponible()) {
    alert("Supabase no está disponible en este momento. No se puede iniciar sesión.");
    return;
  }

  const { error } = await supabaseClient.auth.signInWithPassword({
    email: email,
    password: password
  });

  if (error) {
    alert("No se pudo iniciar sesión. Revisá email y contraseña.");
    console.error("Error de login:", error);
    return;
  }

  const esAdmin = await usuarioActualEsAdmin();

  if (!esAdmin) {
    if (supabaseEstaDisponible()) {
      await supabaseClient.auth.signOut();
    }

    alert("El usuario inició sesión, pero no tiene permisos de administrador.");
    return;
  }

  formularioLoginAdmin.reset();
  cerrarPanelLoginAdmin();
  abrirPanelPedidosAdmin();
});

// =============================
// ADMIN: GESTIÓN DE CATÁLOGO Y STOCK
// =============================

// Abre el panel para editar precios, stock y visibilidad.
async function abrirPanelGestionCatalogo() {
  const esAdmin = await usuarioActualEsAdmin();

  if (!esAdmin) {
    alert("Necesitás iniciar sesión como administrador.");
    abrirLoginAdmin();
    return;
  }

  panelGestionCatalogo.classList.add("activo");
  overlayGestionCatalogo.classList.add("activo");

  await mostrarGestionCatalogoDesdeSupabase();
}

// Cierra el panel de gestión de catálogo.
function cerrarPanelGestionCatalogo() {
  panelGestionCatalogo.classList.remove("activo");
  overlayGestionCatalogo.classList.remove("activo");
}

async function obtenerSiguienteIdCatalogo(tabla) {
  const { data, error } = await supabaseClient
    .from(tabla)
    .select("id")
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Error al obtener el último ID:", error);
    return null;
  }

  if (!data) {
    return tabla === "ofertas" ? 101 : 1;
  }

  return Number(data.id) + 1;
}

function mostrarFormularioNuevoCatalogo(tipo) {
  const esOferta = tipo === "oferta";

  formularioNuevoCatalogo.classList.remove("oculto");

  formularioNuevoCatalogo.innerHTML = `
    <h3>${esOferta ? "Crear nueva oferta/combo" : "Crear nuevo producto"}</h3>

    <div class="formulario-nuevo-grid">
      <div class="gestion-campo">
        <label>Nombre</label>
        <input 
          type="text" 
          id="nuevoNombreCatalogo"
          placeholder="Ej: Rei Verde Especial"
        >
      </div>

      <div class="gestion-campo">
        <label>Categoría</label>
        <select id="nuevaCategoriaCatalogo">
          ${crearOpcionesCategoria(esOferta ? "combo" : "yerba")}
        </select>
      </div>

      <div class="gestion-campo">
        <label>Etiqueta</label>
        <input 
          type="text" 
          id="nuevaEtiquetaCatalogo"
          placeholder="Ej: Nuevo, Premium, Oferta"
        >
      </div>

      <div class="gestion-campo">
        <label>Precio</label>
        <input 
          type="number" 
          min="0" 
          id="nuevoPrecioCatalogo"
          placeholder="Ej: 4500"
        >
      </div>

      ${
        esOferta
          ? `
            <div class="gestion-campo">
              <label>Precio anterior</label>
              <input 
                type="number" 
                min="0" 
                id="nuevoPrecioAnteriorCatalogo"
                placeholder="Ej: 5500"
              >
            </div>
          `
          : `
            <div class="gestion-campo">
              <label>Presentación</label>
              <input 
                type="text" 
                id="nuevaPresentacionCatalogo"
                placeholder="Ej: 1 kg, Unidad"
              >
            </div>
          `
      }

      <div class="gestion-campo">
        <label>Stock</label>
        <input 
          type="number" 
          min="0" 
          id="nuevoStockCatalogo"
          placeholder="Ej: 10"
        >
      </div>

      <div class="gestion-campo gestion-campo-full">
        <label>Imagen manual</label>
        <input 
          type="text" 
          id="nuevaImagenCatalogo"
          placeholder="Ej: img/producto.jpg o URL de Supabase"
        >
        <small class="gestion-ayuda">
          Podés escribir una ruta o subir una imagen debajo.
        </small>
      </div>

      <div class="gestion-campo gestion-campo-full">
        <label>Subir imagen</label>
        <input 
          type="file" 
          id="nuevoArchivoCatalogo"
          class="input-gestion-archivo"
          accept="image/*"
        >
      </div>

      <div class="gestion-campo gestion-campo-full">
        <label>Descripción</label>
        <textarea 
          id="nuevaDescripcionCatalogo"
          rows="3"
          placeholder="Descripción breve del producto"
        ></textarea>
      </div>

      ${
        !esOferta
          ? `
            <div class="gestion-campo gestion-campo-full">
              <label>Características</label>
              <input 
                type="text" 
                id="nuevasCaracteristicasCatalogo"
                placeholder="Ej: Intensa, Premium, Export"
              >
              <small class="gestion-ayuda">
                Separá cada característica con una coma.
              </small>
            </div>
          `
          : ""
      }
    </div>

    <div class="formulario-nuevo-acciones">
      <button type="button" id="cancelarNuevoCatalogo" class="btn-cancelar-nuevo">
        Cancelar
      </button>

      <button 
        type="button" 
        id="guardarNuevoCatalogo" 
        class="btn-guardar-nuevo"
        data-tipo="${tipo}"
      >
        Crear ${esOferta ? "oferta" : "producto"}
      </button>
    </div>
  `;

  const cancelarNuevoCatalogo = document.querySelector("#cancelarNuevoCatalogo");
  const guardarNuevoCatalogo = document.querySelector("#guardarNuevoCatalogo");

  cancelarNuevoCatalogo.addEventListener("click", function () {
    formularioNuevoCatalogo.innerHTML = "";
    formularioNuevoCatalogo.classList.add("oculto");
  });

  guardarNuevoCatalogo.addEventListener("click", crearNuevoItemCatalogo);
}

async function subirImagenParaNuevoCatalogo(archivo, tabla, id) {
  if (!archivo) {
    return null;
  }

  if (!archivo.type.startsWith("image/")) {
    alert("El archivo seleccionado debe ser una imagen.");
    return null;
  }

  const tamañoMaximoMB = 5;
  const tamañoMaximoBytes = tamañoMaximoMB * 1024 * 1024;

  if (archivo.size > tamañoMaximoBytes) {
    alert(`La imagen no puede superar los ${tamañoMaximoMB} MB.`);
    return null;
  }

  const nombreLimpio = limpiarNombreArchivo(archivo.name);
  const rutaArchivo = `${tabla}/${id}-${Date.now()}-${nombreLimpio}`;

  const { error: errorUpload } = await supabaseClient.storage
    .from("catalogo")
    .upload(rutaArchivo, archivo, {
      cacheControl: "3600",
      upsert: false
    });

  if (errorUpload) {
    console.error("Error al subir imagen del nuevo producto:", errorUpload);
    alert("No se pudo subir la imagen.");
    return null;
  }

  const { data } = supabaseClient.storage
    .from("catalogo")
    .getPublicUrl(rutaArchivo);

  if (!data || !data.publicUrl) {
    alert("La imagen se subió, pero no se pudo obtener la URL pública.");
    return null;
  }

  return data.publicUrl;
}

async function crearNuevoItemCatalogo(evento) {
  const boton = evento.currentTarget;
  const tipo = boton.dataset.tipo;

  const esOferta = tipo === "oferta";
  const tabla = esOferta ? "ofertas" : "productos";

  const nombre = document.querySelector("#nuevoNombreCatalogo").value.trim();
  const categoria = document.querySelector("#nuevaCategoriaCatalogo").value;
  const etiqueta = document.querySelector("#nuevaEtiquetaCatalogo").value.trim();
  const precio = Number(document.querySelector("#nuevoPrecioCatalogo").value);
  const stock = Number(document.querySelector("#nuevoStockCatalogo").value);
  const imagenManual = document.querySelector("#nuevaImagenCatalogo").value.trim();
  const archivoImagen = document.querySelector("#nuevoArchivoCatalogo").files[0];
  const descripcion = document.querySelector("#nuevaDescripcionCatalogo").value.trim();

  if (nombre === "") {
    alert("Ingresá un nombre.");
    return;
  }

  if (precio < 0 || Number.isNaN(precio)) {
    alert("Ingresá un precio válido.");
    return;
  }

  if (stock < 0 || Number.isNaN(stock)) {
    alert("Ingresá un stock válido.");
    return;
  }

  const nuevoId = await obtenerSiguienteIdCatalogo(tabla);

  if (!nuevoId) {
    alert("No se pudo generar el ID del nuevo elemento.");
    return;
  }

  boton.textContent = "Creando...";
  boton.disabled = true;

  let imagenFinal = imagenManual;

  if (archivoImagen) {
    const urlImagenSubida = await subirImagenParaNuevoCatalogo(
      archivoImagen,
      tabla,
      nuevoId
    );

    if (!urlImagenSubida) {
      boton.textContent = esOferta ? "Crear oferta" : "Crear producto";
      boton.disabled = false;
      return;
    }

    imagenFinal = urlImagenSubida;
  }

  if (imagenFinal === "") {
    alert("Ingresá una imagen manual o subí una imagen.");

    boton.textContent = esOferta ? "Crear oferta" : "Crear producto";
    boton.disabled = false;

    return;
  }

  const datosNuevo = {
    id: nuevoId,
    nombre,
    categoria,
    precio,
    stock,
    imagen: imagenFinal,
    etiqueta: etiqueta || null,
    descripcion: descripcion || null,
    activo: true
  };

  if (esOferta) {
    const precioAnterior = Number(
      document.querySelector("#nuevoPrecioAnteriorCatalogo").value
    );

    if (precioAnterior < 0 || Number.isNaN(precioAnterior)) {
      alert("Ingresá un precio anterior válido.");

      boton.textContent = "Crear oferta";
      boton.disabled = false;

      return;
    }

    datosNuevo.precio_anterior = precioAnterior;
  } else {
    const presentacion = document.querySelector("#nuevaPresentacionCatalogo").value.trim();
    const caracteristicasTexto = document
      .querySelector("#nuevasCaracteristicasCatalogo")
      .value.trim();

    const caracteristicas = caracteristicasTexto
      .split(",")
      .map(caracteristica => caracteristica.trim())
      .filter(caracteristica => caracteristica !== "");

    datosNuevo.presentacion = presentacion || null;
    datosNuevo.caracteristicas = caracteristicas;
  }

  const { error } = await supabaseClient
    .from(tabla)
    .insert(datosNuevo);

  if (error) {
    console.error("Error al crear elemento del catálogo:", error);
    alert("No se pudo crear el producto u oferta.");

    boton.textContent = esOferta ? "Crear oferta" : "Crear producto";
    boton.disabled = false;

    return;
  }

  await cargarDatosDesdeSupabase();

  mostrarProductos(productos);
  mostrarOfertas(ofertas);
  actualizarCarrito();

  formularioNuevoCatalogo.innerHTML = "";
  formularioNuevoCatalogo.classList.add("oculto");

  await mostrarGestionCatalogoDesdeSupabase();

  alert(`${esOferta ? "Oferta" : "Producto"} creado correctamente.`);
}

// Carga productos y ofertas, incluso inactivos, para administrarlos.
async function mostrarGestionCatalogoDesdeSupabase() {
  listaGestionCatalogo.innerHTML = `
    <p class="gestion-catalogo-vacio">Cargando catálogo...</p>
  `;

  const esAdmin = await usuarioActualEsAdmin();

  if (!esAdmin) {
    listaGestionCatalogo.innerHTML = `
      <p class="gestion-catalogo-vacio">No tenés permisos para ver esta sección.</p>
    `;
    return;
  }

  const { data: productosAdmin, error: errorProductos } = await supabaseClient
    .from("productos")
    .select("*")
    .order("id", { ascending: true });

  if (errorProductos) {
    console.error("Error al cargar productos para administración:", errorProductos);
    listaGestionCatalogo.innerHTML = `
      <p class="gestion-catalogo-vacio">No se pudieron cargar los productos.</p>
    `;
    return;
  }

  const { data: ofertasAdmin, error: errorOfertas } = await supabaseClient
    .from("ofertas")
    .select("*")
    .order("id", { ascending: true });

  if (errorOfertas) {
    console.error("Error al cargar ofertas para administración:", errorOfertas);
    listaGestionCatalogo.innerHTML = `
      <p class="gestion-catalogo-vacio">No se pudieron cargar las ofertas.</p>
    `;
    return;
  }

  const itemsCatalogo = [
    ...productosAdmin.map(producto => {
      return {
        ...producto,
        tipo: "Producto",
        tabla: "productos"
      };
    }),
    ...ofertasAdmin.map(oferta => {
      return {
        ...oferta,
        tipo: "Oferta",
        tabla: "ofertas"
      };
    })
  ];

  if (itemsCatalogo.length === 0) {
    listaGestionCatalogo.innerHTML = `
      <p class="gestion-catalogo-vacio">No hay productos ni ofertas cargados.</p>
    `;
    return;
  }

  listaGestionCatalogo.innerHTML = "";

  itemsCatalogo.forEach(item => {
    const tarjeta = document.createElement("article");
    tarjeta.classList.add("gestion-catalogo-card");

    const esOferta = item.tabla === "ofertas";

    const caracteristicasTexto = Array.isArray(item.caracteristicas)
      ? item.caracteristicas.join(", ")
      : "";

    tarjeta.innerHTML = `
      <div class="gestion-catalogo-header">
        <div>
          <h3>${escaparHTML(item.nombre)}</h3>
          <p class="gestion-tipo">${item.tipo} · ID ${item.id}</p>
        </div>

        <span class="pedido-estado">
          ${item.activo ? "Activo" : "Inactivo"}
        </span>
      </div>

      <div class="gestion-catalogo-layout">
        <div class="gestion-catalogo-preview">
          <img 
            src="${escaparAtributo(item.imagen)}" 
            alt="${escaparAtributo(item.nombre)}"
          >
        </div>

        <div class="gestion-catalogo-form">
          <div class="gestion-catalogo-grid">
            <div class="gestion-campo">
              <label>Nombre</label>
              <input 
                type="text" 
                class="input-gestion-nombre" 
                value="${escaparAtributo(item.nombre)}"
              >
            </div>

            <div class="gestion-campo">
              <label>Categoría</label>
              <select class="input-gestion-categoria">
                ${crearOpcionesCategoria(item.categoria)}
              </select>
            </div>

            <div class="gestion-campo">
              <label>Etiqueta</label>
              <input 
                type="text" 
                class="input-gestion-etiqueta" 
                value="${escaparAtributo(item.etiqueta || "")}"
                placeholder="Ej: Premium, Oferta, Nuevo"
              >
            </div>

            <div class="gestion-campo">
              <label>Precio</label>
              <input 
                type="number" 
                min="0" 
                class="input-gestion-precio" 
                value="${Number(item.precio)}"
              >
            </div>

            ${
              esOferta
                ? `
                  <div class="gestion-campo">
                    <label>Precio anterior</label>
                    <input 
                      type="number" 
                      min="0" 
                      class="input-gestion-precio-anterior" 
                      value="${Number(item.precio_anterior)}"
                    >
                  </div>
                `
                : `
                  <div class="gestion-campo">
                    <label>Presentación</label>
                    <input 
                      type="text" 
                      class="input-gestion-presentacion" 
                      value="${escaparAtributo(item.presentacion || "")}"
                      placeholder="Ej: 1 kg, Unidad"
                    >
                  </div>
                `
            }

            <div class="gestion-campo">
              <label>Stock</label>
              <input 
                type="number" 
                min="0" 
                class="input-gestion-stock" 
                value="${Number(item.stock)}"
              >
            </div>

            <div class="gestion-campo gestion-campo-full">
              <label>Imagen actual</label>
              <input 
                type="text" 
                class="input-gestion-imagen" 
                value="${escaparAtributo(item.imagen)}"
                placeholder="Ej: img/rei-verde-export.jpg o URL de Supabase"
              >
              <small class="gestion-ayuda">
                Podés escribir una ruta manualmente o subir una nueva imagen desde tu computadora.
              </small>
            </div>

            <div class="gestion-campo gestion-campo-full">
              <label>Subir nueva imagen</label>
              <input 
                type="file" 
                class="input-gestion-archivo" 
                accept="image/*"
              >

              <button 
                type="button"
                class="btn-subir-imagen"
                data-tabla="${item.tabla}" 
                data-id="${item.id}"
              >
                Subir imagen
              </button>

              <small class="gestion-ayuda">
                Después de subir la imagen, tocá “Guardar cambios” para asociarla al producto.
              </small>
            </div>
          
            <div class="gestion-campo gestion-campo-full">
              <label>Descripción</label>
              <textarea 
                class="input-gestion-descripcion" 
                rows="3"
                placeholder="Descripción breve del producto"
              >${escaparHTML(item.descripcion || "")}</textarea>
            </div>

            ${
              !esOferta
                ? `
                  <div class="gestion-campo gestion-campo-full">
                    <label>Características</label>
                    <input 
                      type="text" 
                      class="input-gestion-caracteristicas" 
                      value="${escaparAtributo(caracteristicasTexto)}"
                      placeholder="Ej: Intensa, Premium, Export"
                    >
                    <small class="gestion-ayuda">
                      Separá cada característica con una coma.
                    </small>
                  </div>
                `
                : ""
            }
          </div>

          <label class="gestion-activo">
            <input 
              type="checkbox" 
              class="input-gestion-activo" 
              ${item.activo ? "checked" : ""}
            >
            Producto visible en la tienda
          </label>

          <div class="gestion-catalogo-acciones">
            <button 
              class="btn-guardar-catalogo" 
              data-tabla="${item.tabla}" 
              data-id="${item.id}"
            >
              Guardar cambios
            </button>

            <button 
              type="button"
              class="btn-eliminar-catalogo" 
              data-tabla="${item.tabla}" 
              data-id="${item.id}"
              data-nombre="${escaparAtributo(item.nombre)}"
            >
              Eliminar definitivo
            </button>
          </div>
        </div>
      </div>
    `;

    listaGestionCatalogo.appendChild(tarjeta);
  });

  const botonesGuardar = listaGestionCatalogo.querySelectorAll(".btn-guardar-catalogo");

  botonesGuardar.forEach(boton => {
    boton.addEventListener("click", guardarCambiosCatalogo);
  });

  const botonesEliminar = listaGestionCatalogo.querySelectorAll(".btn-eliminar-catalogo");

  botonesEliminar.forEach(boton => {
    boton.addEventListener("click", eliminarItemCatalogo);
  });

  const botonesSubirImagen = listaGestionCatalogo.querySelectorAll(".btn-subir-imagen");

  botonesSubirImagen.forEach(boton => {
    boton.addEventListener("click", subirImagenCatalogo);
  });
}

async function eliminarItemCatalogo(evento) {
  const boton = evento.currentTarget;
  const tabla = boton.dataset.tabla;
  const id = Number(boton.dataset.id);
  const nombre = boton.dataset.nombre || "este elemento";

  const esAdmin = await usuarioActualEsAdmin();

  if (!esAdmin) {
    alert("No tenés permisos para eliminar productos u ofertas.");
    abrirLoginAdmin();
    return;
  }

  const confirmar = confirm(
    `Vas a eliminar definitivamente "${nombre}".\n\n` +
    `Esta acción no se puede deshacer.\n\n` +
    `Si el producto ya tuvo pedidos, es recomendable ocultarlo en lugar de eliminarlo.\n\n` +
    `¿Querés continuar?`
  );

  if (!confirmar) {
    return;
  }

  boton.textContent = "Eliminando...";
  boton.disabled = true;

  const { data: elementosEliminados, error } = await supabaseClient
    .from(tabla)
    .delete()
    .eq("id", id)
    .select("id, nombre");

  if (error) {
    console.error("Error al eliminar elemento del catálogo:", error);

    alert(
      "No se pudo eliminar.\n\n" +
      "Puede ser por permisos de Supabase o porque el producto está relacionado con pedidos existentes.\n\n" +
      "En ese caso, usá la opción de ocultarlo."
    );

    boton.textContent = "Eliminar definitivo";
    boton.disabled = false;

    return;
  }

  if (!elementosEliminados || elementosEliminados.length === 0) {
    console.warn("Supabase no devolvió filas eliminadas. Posible bloqueo por RLS o ID inexistente.");

    alert(
      "Supabase no eliminó el producto.\n\n" +
      "Esto suele pasar cuando falta una política DELETE en Supabase para administradores.\n\n" +
      "El producto no fue eliminado realmente."
    );

    boton.textContent = "Eliminar definitivo";
    boton.disabled = false;

    return;
  }

  carrito = carrito.filter(producto => Number(producto.id) !== id);

  await cargarDatosDesdeSupabase();

  renderizarTiendaPublica();
  actualizarCarrito();

  await mostrarGestionCatalogoDesdeSupabase();

  alert(`"${nombre}" fue eliminado correctamente.`);
}

// Guarda cambios de precio, stock, visibilidad y precio anterior si es oferta.
async function guardarCambiosCatalogo(evento) {
  const boton = evento.currentTarget;
  const tarjeta = boton.closest(".gestion-catalogo-card");

  const tabla = boton.dataset.tabla;
  const id = Number(boton.dataset.id);

  const nombre = tarjeta.querySelector(".input-gestion-nombre").value.trim();
  const categoria = tarjeta.querySelector(".input-gestion-categoria").value;
  const etiqueta = tarjeta.querySelector(".input-gestion-etiqueta").value.trim();
  const imagen = tarjeta.querySelector(".input-gestion-imagen").value.trim();
  const descripcion = tarjeta.querySelector(".input-gestion-descripcion").value.trim();

  const precio = Number(tarjeta.querySelector(".input-gestion-precio").value);
  const stock = Number(tarjeta.querySelector(".input-gestion-stock").value);
  const activo = tarjeta.querySelector(".input-gestion-activo").checked;

  if (nombre === "") {
    alert("Ingresá un nombre para el producto.");
    return;
  }

  if (categoria === "") {
    alert("Seleccioná una categoría.");
    return;
  }

  if (imagen === "") {
    alert("Ingresá la ruta de la imagen.");
    return;
  }

  if (precio < 0 || Number.isNaN(precio)) {
    alert("Ingresá un precio válido.");
    return;
  }

  if (stock < 0 || Number.isNaN(stock)) {
    alert("Ingresá un stock válido.");
    return;
  }

  const datosActualizados = {
    nombre,
    categoria,
    precio,
    stock,
    activo,
    imagen,
    etiqueta: etiqueta || null,
    descripcion: descripcion || null
  };

  if (tabla === "productos") {
    const presentacion = tarjeta.querySelector(".input-gestion-presentacion").value.trim();
    const caracteristicasTexto = tarjeta
      .querySelector(".input-gestion-caracteristicas")
      .value.trim();

    const caracteristicas = caracteristicasTexto
      .split(",")
      .map(caracteristica => caracteristica.trim())
      .filter(caracteristica => caracteristica !== "");

    datosActualizados.presentacion = presentacion || null;
    datosActualizados.caracteristicas = caracteristicas;
  }

  if (tabla === "ofertas") {
    const precioAnterior = Number(
      tarjeta.querySelector(".input-gestion-precio-anterior").value
    );

    if (precioAnterior < 0 || Number.isNaN(precioAnterior)) {
      alert("Ingresá un precio anterior válido.");
      return;
    }

    datosActualizados.precio_anterior = precioAnterior;
  }

  boton.textContent = "Guardando...";
  boton.disabled = true;

  const { error } = await supabaseClient
    .from(tabla)
    .update(datosActualizados)
    .eq("id", id);

  if (error) {
    console.error("Error al guardar cambios del catálogo:", error);
    alert("No se pudieron guardar los cambios.");

    boton.textContent = "Guardar cambios";
    boton.disabled = false;

    return;
  }

  await cargarDatosDesdeSupabase();

  mostrarProductos(productos);
  mostrarOfertas(ofertas);
  actualizarCarrito();

  boton.textContent = "Guardado";

  setTimeout(async () => {
    await mostrarGestionCatalogoDesdeSupabase();
  }, 700);
}

// =============================
// EVENTO: CONFIRMACIÓN DEL CHECKOUT
// =============================

formularioCheckout.addEventListener("submit", async function (evento) {
  evento.preventDefault();

  const nombre = document.querySelector("#nombreCheckout").value.trim();
  const telefono = document.querySelector("#telefonoCheckout").value.trim();
  const entrega = document.querySelector("#entregaCheckout").value;
  // Si más adelante se agregan envíos, acá se puede leer una dirección de entrega.
  const pago = document.querySelector("#pagoCheckout").value;
  const comentario = document.querySelector("#comentarioCheckout").value.trim();

  if (nombre === "" || telefono === "") {
    alert("Completá tu nombre y teléfono para finalizar el pedido.");
    return;
  }

  // No se valida dirección porque las entregas se coordinan por retiro o WhatsApp.

  const datosCliente = {
    nombre,
    telefono,
    entrega,
    direccion: "",
    pago,
    comentario
  };

  const pedido = guardarPedido(datosCliente);

  const pedidoGuardadoEnSupabase = await guardarPedidoEnSupabase(pedido);

  enviarPedidoPorWhatsApp(pedido);

  if (pedidoGuardadoEnSupabase) {
  alert(
    `Pedido registrado correctamente.\n\n` +
    `Se abrió WhatsApp con el mensaje listo para enviar.\n` +
    `Número de pedido: ${pedido.numero}`
  );
} else {
  alert(
    `Pedido registrado localmente, pero no se pudo guardar en Supabase.\n\n` +
    `Se abrió WhatsApp con el mensaje listo para enviar.\n` +
    `Número de pedido: ${pedido.numero}\n\n` +
    `Recordá enviar el mensaje desde WhatsApp para que el negocio lo reciba.`
  );
}

  carrito = [];
  actualizarCarrito();
  formularioCheckout.reset();
  cerrarPanelCheckout();
});

// =============================
// INICIO DE LA PÁGINA
// =============================

// Primero intenta cargar Supabase, luego dibuja tienda y recupera carrito.
async function iniciarPagina() {
  iniciarAnimacionesEntrada();
  iniciarFocoHeroPremium();
  renderizarTiendaPublica();
  cargarCarritoDesdeStorage();
  actualizarCarrito();
  actualizarEstadoVisualScroll();

  await cargarDatosDesdeSupabase();

  renderizarTiendaPublica();
  cargarCarritoDesdeStorage();
  actualizarCarrito();
  actualizarEstadoVisualScroll();
}

iniciarPagina();

// =============================
// FORMULARIO DE CONTACTO
// =============================

const formularioContacto = document.querySelector("#formularioContacto");

if (formularioContacto) {
  formularioContacto.addEventListener("submit", function (evento) {
    evento.preventDefault();

    const nombreContacto = document.querySelector("#nombreContacto").value.trim();
    const mensajeContacto = document.querySelector("#mensajeContacto").value.trim();

    if (nombreContacto === "" || mensajeContacto === "") {
      alert("Por favor completá tu nombre y tu mensaje.");
      return;
    }

    const numeroWhatsAppContacto = "5493388673217";

    const mensajeFinal = `Hola, soy ${nombreContacto}.\n\n${mensajeContacto}`;

    const url = `https://wa.me/${numeroWhatsAppContacto}?text=${encodeURIComponent(mensajeFinal)}`;

    window.open(url, "_blank");

    formularioContacto.reset();
  });
}
