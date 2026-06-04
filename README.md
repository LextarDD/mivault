# 🔐 Mi Vault

> Gestor de gastos personales — elegante, privado y tuyo.

![Mi Vault Dashboard](https://img.shields.io/badge/React-18-61dafb?style=flat-square&logo=react)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ecf8e?style=flat-square&logo=supabase)
![Vercel](https://img.shields.io/badge/Deployed-Vercel-black?style=flat-square&logo=vercel)
![Tailwind](https://img.shields.io/badge/Tailwind-CSS-38bdf8?style=flat-square&logo=tailwindcss)

---

## ✨ Funcionalidades

- **Estado general** — dashboard con 4 tipos de gráfica (circular, barras, línea, apiladas) y filtro interactivo por categorías
- **Añadir gastos** — selector en cascada de hasta 3 niveles, fecha, importe y descripción
- **Historial** — tabla completa con edición inline, filtros por mes/año, exportar e importar CSV
- **Importar banco** — sube tu extracto XLS de Unicaja/CaixaBank, la IA asigna categorías automáticamente y puedes revisarlas antes de importar
- **Tipos de gasto** — árbol de categorías de hasta 3 niveles (Casa / Suministros / Luz) con paleta de colores inteligente que hereda del nivel padre
- **Autenticación** — login con email y contraseña, datos completamente privados por usuario

---

## 🛠️ Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 18 + Vite |
| Estilos | Tailwind CSS |
| Gráficas | Recharts |
| Auth + DB | Supabase (PostgreSQL) |
| IA | Claude API (claude-sonnet-4) |
| Despliegue | Vercel |

---

## 🚀 Arrancar en local

```bash
# 1. Clona el repositorio
git clone https://github.com/tuusuario/mi-vault.git
cd mi-vault

# 2. Instala dependencias
npm install

# 3. Configura las variables de entorno
cp .env.example .env.local
# Edita .env.local con tus credenciales de Supabase

# 4. Arranca
npm run dev
```

Abre [http://localhost:5173](http://localhost:5173)

---

## ⚙️ Variables de entorno

```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

---

## 🗄️ Base de datos

Ejecuta las migraciones en orden en el **SQL Editor de Supabase**:

```
supabase/migrations/001_init.sql
supabase/migrations/002_categories_hierarchy.sql
```

Las tablas incluyen **Row Level Security (RLS)** — cada usuario solo accede a sus propios datos.

---

## 📁 Estructura

```
src/
├── components/
│   ├── layout/          # Sidebar, Layout
│   └── ImportBankModal  # Modal importación bancaria con IA
├── context/
│   └── AuthContext      # Autenticación
├── hooks/
│   ├── useExpenses      # CRUD gastos + totales
│   └── useCategories    # CRUD categorías + árbol
├── lib/
│   └── supabase         # Cliente Supabase
└── pages/
    ├── Dashboard        # Estado general + gráficas
    ├── AddExpense       # Formulario añadir gasto
    ├── History          # Historial + importar/exportar
    └── Categories       # Árbol de categorías
```

---

## 📜 Licencia

Uso personal. No distribuir.
