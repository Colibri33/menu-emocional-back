# Doña María, API

API en Express para [Doña María](https://github.com/Colibri33/menu-emocional-front), una app que recomienda platos colombianos según el estado de ánimo.

La demo actual habla directamente con Supabase; esta API es la versión con lógica en el servidor.

| Método | Ruta | Qué hace |
| :--- | :--- | :--- |
| GET | `/api/health` | Indica si el servicio está activo |
| POST | `/api/diagnose` | Calcula el estado de ánimo y sugiere un plato |
| GET | `/api/menu` | Lista los platos |
| POST | `/api/orders` | Crea un pedido |
| GET | `/api/orders/:id` | Consulta un pedido |

## Ejecutarla

```bash
npm install
cp .env.example .env   # agrega los datos de tu proyecto de Supabase
npm run dev
```
