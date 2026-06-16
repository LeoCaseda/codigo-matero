/*
  Código Matero - data.js
  ------------------------
  Este archivo funciona como respaldo local del catálogo.

  La tienda intenta cargar productos y ofertas desde Supabase.
  Si Supabase no responde, JavaScript conserva estos arrays para que
  la página pueda seguir funcionando.

  Para agregar un producto manualmente como respaldo:
  1. Copiar un objeto dentro de `productos`.
  2. Usar un `id` que no se repita.
  3. Verificar que la imagen exista en la carpeta `img/`.
*/

const productos = [
  {
    id: 1,
    nombre: "Rei Verde Export",
    categoria: "yerba",
    precio: 4200,
    imagen: "img/rei-verde-export.jpg",
    etiqueta: "Más vendido",
    descripcion: "Yerba seleccionada de sabor intenso, ideal para quienes buscan un mate con carácter.",
    presentacion: "1 kg",
    caracteristicas: ["Intensa", "Premium", "Export"],
    stock: 20
  },
  {
    id: 2,
    nombre: "Rei Verde Premium",
    categoria: "yerba",
    precio: 4500,
    imagen: "img/rei-verde-premium.jpg",
    etiqueta: "Premium",
    descripcion: "Yerba premium con equilibrio entre aroma, cuerpo y duración para cebadas prolongadas.",
    presentacion: "1 kg",
    caracteristicas: ["Aromática", "Suave", "Premium"],
    stock: 20
  },
  {
    id: 3,
    nombre: "Centenaria",
    categoria: "yerba",
    precio: 3900,
    imagen: "img/centenaria.jpg",
    etiqueta: "Tradicional",
    descripcion: "Yerba clásica para quienes prefieren un sabor tradicional y rendidor.",
    presentacion: "1 kg",
    caracteristicas: ["Clásica", "Rendidora", "Tradición"],
    stock: 20
  },
  {
    id: 4,
    nombre: "Mate Imperial",
    categoria: "mate",
    precio: 15000,
    imagen: "img/mate-imperial.jpg",
    etiqueta: "Artesanal",
    descripcion: "Mate de estilo premium, pensado para acompañar una experiencia matera completa.",
    presentacion: "Unidad",
    caracteristicas: ["Artesanal", "Premium", "Elegante"],
    stock: 20
  },
  {
    id: 5,
    nombre: "Bombilla Acero",
    categoria: "accesorio",
    precio: 3500,
    imagen: "img/bombilla.jpg",
    etiqueta: "Accesorio",
    descripcion: "Bombilla resistente de acero, práctica para el uso diario.",
    presentacion: "Unidad",
    caracteristicas: ["Acero", "Durable", "Fácil limpieza"],
    stock: 20
  }
];

const ofertas = [
  {
    id: 101,
    nombre: "Combo Matero Inicial",
    categoria: "combo",
    precio: 18500,
    precioAnterior: 22000,
    descripcion: "Incluye mate, bombilla y una yerba seleccionada para empezar con todo.",
    imagen: "img/codigo-matero.jpg",
    etiqueta: "Combo",
    stock: 20
  },
  {
    id: 102,
    nombre: "Pack Yerbas Premium",
    categoria: "combo",
    precio: 12000,
    precioAnterior: 13500,
    descripcion: "Tres yerbas seleccionadas para probar distintos sabores y estilos.",
    imagen: "img/rei-verde-premium.jpg",
    etiqueta: "Oferta",
    stock: 20
  },
  {
    id: 103,
    nombre: "Mate + Bombilla",
    categoria: "combo",
    precio: 16500,
    precioAnterior: 19000,
    descripcion: "Un combo clásico para renovar tu equipo matero.",
    imagen: "img/mate-imperial.jpg",
    etiqueta: "Más elegido",
    stock: 20
  }
];