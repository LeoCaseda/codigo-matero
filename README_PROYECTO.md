# Código Matero - estructura del proyecto

Esta versión mantiene la funcionalidad actual y agrega comentarios para que sea más fácil entender y modificar el código.

## Archivos principales

- `index.html`: estructura visible de la página. Contiene secciones, paneles, formularios y carga de scripts.
- `styles.css`: estilos visuales. Define colores, layout, responsive, tarjetas, carrito, checkout y panel administrador.
- `script.js`: lógica principal. Maneja Supabase, catálogo, carrito, checkout, pedidos, WhatsApp y administración.
- `data.js`: catálogo local de respaldo. Se usa si Supabase no responde.
- `supabase.js`: conexión con Supabase.

## Orden de carga de scripts

En `index.html`, los scripts deben conservar este orden:

```html
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="data.js"></script>
<script src="supabase.js"></script>
<script src="script.js"></script>
```

Motivo:

1. Primero se carga la librería oficial de Supabase.
2. Después se cargan los datos locales de respaldo.
3. Luego se crea el cliente de Supabase.
4. Por último corre la lógica principal de la tienda.

## Flujo general de la tienda

1. `script.js` intenta cargar productos y ofertas desde Supabase.
2. Si Supabase falla, quedan disponibles los datos de `data.js`.
3. El usuario agrega productos al carrito.
4. El carrito se guarda en `localStorage`.
5. El checkout genera un pedido.
6. El pedido se guarda en Supabase y también localmente como respaldo.
7. El pedido se envía por WhatsApp.
8. El administrador puede ver pedidos, cambiar estados y gestionar stock.

## Stock

El stock se valida al agregar productos al carrito.
El stock se descuenta cuando un pedido pasa al estado `Entregado` desde el panel administrador.

## Seguridad

La clave de `supabase.js` es pública/publishable. No debe reemplazarse por una clave secreta ni `service_role`.
Las reglas de Supabase deben seguir usando RLS para proteger pedidos y administración.
