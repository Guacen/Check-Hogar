# Check Hogar

PWA de tareas del hogar para dos personas, pensada para **Safari en iPhone**: tiempo real con Supabase, modo local de respaldo, gestos táctiles y diseño claro/oscuro automático.

**Stack:** Vite · React · TypeScript · Tailwind CSS 3 · Framer Motion · Lucide · Supabase (`postgres_changes`).

## Puesta en marcha

### 1. Supabase (una vez)
1. Crea un proyecto en [supabase.com](https://supabase.com).
2. **SQL Editor → New query**, pega el contenido de [`supabase_schema.sql`](./supabase_schema.sql) y ejecútalo.
3. Cambia el código del hogar (por defecto `1234`) con la sentencia que está al final del archivo.
4. **Project Settings → API**: copia `Project URL` y la clave `anon public`.

### 2. GitHub Pages
1. Repo → **Settings → Secrets and variables → Actions → New repository secret**:
   | Secret | Valor |
   |---|---|
   | `VITE_SUPABASE_URL` | `https://xxxx.supabase.co` |
   | `VITE_SUPABASE_ANON_KEY` | clave `anon public` |
   | `VITE_HOUSEHOLD_PIN` | *(opcional)* ver nota de seguridad |
2. Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Haz *push* a `main`: [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) compila y publica en `https://<usuario>.github.io/<repo>/`.

### 3. Instalar en el iPhone
Abre la URL en **Safari → Compartir → Añadir a pantalla de inicio**. Se abre a pantalla completa, sin barras del navegador.

## Desarrollo local
```bash
cp .env.example .env.local   # rellena las variables (opcional: sin ellas funciona en modo local)
npm install
npm run dev                  # http://localhost:5173
npm run build                # tsc + vite build  → dist/
```

## Cómo funciona
- **Tiempo real + optimista:** cada acción se refleja al instante en la UI, se guarda en una *cola de escritura* persistente (`localStorage`) y se envía a Supabase. Los demás dispositivos reciben el cambio por `postgres_changes`. Sin red, la cola se vacía sola al reconectar. Conflictos: gana el `updated_at` más reciente.
- **Modo local:** sin variables de Supabase la app funciona con `localStorage` (indicador **Modo local**). Si más tarde configuras Supabase, los datos locales se suben al primer arranque.
- **Indicador de estado:** `En vivo` · `Conectando…` · `Sin conexión` · `Modo local` (toca para resincronizar).
- **Quick-Add:** `!urgente`, `@jorge`, `@andrea`, `@ambos`, `@libre`, `hoy`, `mañana`, `pasado mañana`, `cada día`, `cada 3 días`, `cada semana`, `cada mes`, `#cocina`… La zona también se infiere de palabras clave («comprar», «perro», «lavar»…).
- **Gestos:** deslizar → completa/reabre · deslizar ← muestra *Mañana* y *Eliminar* · tocar el avatar rota Jorge → Andrea → Ambos · tocar la fila edita.
- **Recurrentes:** al completar una tarea repetitiva se crea la siguiente ocurrencia; al reabrirla, se retira.

## Seguridad (léelo)
GitHub Pages es público y la app no tiene cuentas de usuario, así que el **Código del hogar es una puerta de interfaz, no un cifrado**:
- Con Supabase, el código se guarda *hasheado* en `household_secrets` (ilegible desde la app) y se comprueba con la función `check_household_pin`. **No hace falta** `VITE_HOUSEHOLD_PIN`.
- Cualquier variable `VITE_*` acaba visible en el JavaScript publicado. `VITE_HOUSEHOLD_PIN` solo existe como respaldo/modo local.
- Las políticas RLS permiten a `anon` leer/escribir tareas (necesario sin login): quien conozca tu URL y *anon key* podría acceder a las tareas. Úsalo para tareas domésticas, no para datos sensibles. Si necesitas más, el siguiente paso es Supabase Auth.
- La pantalla de bloqueo limita los intentos (5 fallos → 30 s).

## Notas iOS
- Hápticos: Safari iOS no implementa `navigator.vibrate`; la app usa el truco del `<input switch>` (iOS 17.4+) y `vibrate` donde exista. Es *best effort*.
- Safe areas (`env(safe-area-inset-*)`) respetadas arriba (Dynamic Island) y abajo (barra de inicio); `viewport-fit=cover` + `black-translucent`.
- Tras publicar una versión nueva, cierra y reabre la app para que el *service worker* actualice la caché.
