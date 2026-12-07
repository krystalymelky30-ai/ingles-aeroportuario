# Especificación de Diseño: TransferEnglish (PWA Offline para Choferes de Traslados)

**Fecha:** 2026-12-06  
**Estado:** Borrador para revisión del usuario  
**Tipo de proyecto:** Aplicación Web Progresiva (PWA) 100% offline-first

---

## 1. Propósito y Criterios de Éxito

### Contexto y objetivo
Aplicación personal diseñada para un **chofer de traslados turísticos** (rutas largas como **Aeropuerto de Cancún ↔ Tulum / hoteles**), con nivel básico de inglés, que necesita:
1. Saber qué decir a los pasajeros tanto en **inglés estudiado/formal** (profesional y cortés) como en **inglés nativo/natural** (como realmente hablan los turistas).
2. Entender las **posibles respuestas de los pasajeros** (formales y coloquiales/rápidas) y saber cómo continuar la conversación, tanto en **llegadas** (aeropuerto → hotel) como en **salidas** (hotel → aeropuerto) e **imprevistos**.
3. Consultar en segundos **"¿Cómo se dice...?"** en español y recibir al instante la versión **Formal** y la **Nativa** con guía de pronunciación en español y audio.
4. Practicar en ratos libres con **audio lento/normal** y **simulaciones interactivas de ida y vuelta**, así como consultar frases rápido antes de recoger un servicio.

### Criterios de éxito
- **Funciona 100% sin internet** una vez instalada en Android o iPhone (PWA), incluyendo catálogo, buscador, simulador, audio y progreso guardado.
- **Cero costo obligatorio y cero cuentas:** no requiere registro, servidor propio ni suscripción.
- **Comprensible para nivel básico:** cada frase en inglés muestra traducción clara, pronunciación aproximada en español, botón de audio normal (`1.0x`) y lento (`0.7x`), y diferencia explícita entre Formal y Nativo.
- **Seguridad al volante:** diseñada para usarse detenido (antes del servicio o esperando vuelos), más un **Modo Escucha Continua** para repasar únicamente con audio/audífonos.

### Fuera de alcance (No-Goals)
- Backend en la nube, cuentas de usuario o sincronización entre dispositivos.
- Gramática académica extensa o lecciones genéricas desconectadas del trabajo de chofer/turismo.
- Dependencia obligatoria de APIs de pago para el funcionamiento diario.

---

## 2. Experiencia de Usuario (UX) y Pantallas

Diseño **mobile-first** de alto contraste, pensado para operarse con una sola mano, con soporte de **Modo Oscuro y Modo Claro** (para turnos nocturnos y diurnos).

### Barra superior fija (Header)
- **Botón/Barra "¿Cómo se dice...?"** siempre accesible desde cualquier pestaña.
- **Indicador discreto de estado** (`Offline listo` / `En línea`).
- **Botón de tema** (Claro / Oscuro) y **Ajustes** (velocidad de audio, selección de voz en inglés, clave opcional de Gemini para consultas libres cuando haya internet, exportar/reiniciar progreso).

### Navegación inferior fija (4 pestañas)

#### Pestaña 1: Viajes (Guía Rápida)
- Selector superior de modo:
  - **Llegada (Aeropuerto → Hotel)**
  - **Salida (Hotel → Aeropuerto)**
  - **Imprevistos** (tráfico, parada en baño/OXXO/cajero, retraso de vuelo, maleta olvidada, terminal equivocada, mareo/clima).
- Etapas cronológicas del viaje (chips filtrables):
  - *Llegada:* `1. Recibimiento` → `2. Equipaje y abordar` → `3. Comodidad (A/C, agua, Wi-Fi)` → `4. Plática Cancún–Tulum` → `5. Tips locales (cenotes, comida, dinero)` → `6. Llegada al hotel`.
  - *Salida:* `1. Recogida en hotel` → `2. Confirmar vuelo y terminal` → `3. Charla sobre sus vacaciones` → `4. Camino y tiempo al aeropuerto` → `5. Llegada a terminal y despedida`.
- **Anatomía de cada Tarjeta de Frase (`PhraseCard`):**
  - Título de la situación en español y botones de **Favorita (★)** y **Repasar más (↻)**.
  - Bloque **Estudiado / Formal** y bloque **Nativo / Natural**, cada uno con:
    - Texto en inglés.
    - Guía de pronunciación fácil en español (ej. *"Jáu long iz it gó-in tu téik?"* vs. *"Jáu longs it góna téik?"*).
    - Botones de audio **Normal (1x)** y **Lento (0.7x)**.
  - Sección desplegable **"Posibles respuestas del pasajero"**:
    - 2 a 4 respuestas reales etiquetadas por intención (ej. *"Tiene calor"*, *"Está perfecto"*, *"Quiere hacer parada"*).
    - Muestra versión formal y cómo la dice rápido un nativo, con audio y **qué responderle tú enseguida**.
  - **Tip rápido:** nota corta indicando cuándo conviene usar la versión formal vs. la natural.

#### Pestaña 2: Simulador (Conversación ida y vuelta)
- Lista de **5 escenarios realistas** (Llegada Cancún → Tulum con pareja, Familia llegando cansada con maletas, Plática larga en carretera sobre Tulum/cenotes, Salida con prisa hacia Terminal 3, Pasajero pidiendo parada en cajero/OXXO).
- **Flujo interactivo:**
  1. El pasajero "habla" (audio automático o bajo demanda en `1x` / `0.7x`).
  2. Toggle **"Ocultar texto del pasajero"** para entrenar el oído antes de leer la traducción.
  3. El chofer elige entre opciones reales (identificadas como **Formal** o **Nativa**, con pronunciación escrita) o usa el **botón de micrófono opcional** para decir la frase en voz alta y recibir retroalimentación de coincidencia de palabras clave.
  4. La conversación ramifica de forma natural según la opción elegida hasta completar el servicio, mostrando un resumen de frases practicadas al final.

#### Pestaña 3: Oído Nativo (Entrenamiento de inglés rápido)
- Tarjetas enfocadas en decodificar **reducciones y enlaces de palabras** frecuentes en turistas norteamericanos (ej. *going to → gonna*, *want to → wanna*, *could you → cudja*, *how long is it → how long's it*, *kind of → kinda*, *let me → lemme*, *a lot of → alotta*).
- Cada tarjeta compara:
  - **Escrito / Formal** vs. **Cómo suena realmente rápido** + explicación breve en español de qué palabras se pegaron o suavizaron.
  - Ejemplos aplicados a traslados (con audio lento y rápido).
  - **Mini prueba de oído:** reproduce un audio sin texto y el usuario elige qué dijo el pasajero.

#### Pestaña 4: Repaso (Favoritas, Frases Propias y Modo Escucha)
- Sub-filtros: **Favoritas**, **Para repasar más**, **Mis frases propias**.
- **Modo Escucha Continua (manos libres):**
  - Reproduce automáticamente la lista filtrada en ciclo: *Español → pausa corta (1.5s) → Inglés Formal → pausa (1s) → Inglés Nativo → siguiente tarjeta*.
  - Controles grandes de Reproducir / Pausar / Siguiente / Velocidad.
- Botón **"+ Agregar frase propia"** para guardar frases aprendidas en el trabajo.

#### Modal / Vista "¿Cómo se dice...?"
- Campo de búsqueda (con dictado opcional si el navegador lo soporta) que busca **instantáneamente sin internet** en todas las frases curadas + frases propias.
- Tolera falta de acentos, mayúsculas, puntuación y sinónimos comunes en español (ej. *"aire"*, *"clima"*, *"frío"*, *"banio"*, *"trafico"*, *"propina"*, *"cuanto falta"*).
- Cada resultado muestra directamente **Formal vs. Nativo**, pronunciación en español, audio `1x`/`0.7x` y botón para abrir la tarjeta completa con posibles respuestas.
- **Cuando el usuario busca algo que no existe en el banco offline:**
  - Muestra sugerencias cercanas si las hay.
  - Ofrece **"+ Guardar como frase propia"**.
  - Si hay internet **y** el usuario activó su clave opcional de Gemini en Ajustes, muestra un botón **"Consultar a la IA (Formal vs. Nativo)"** que devuelve versión Formal, Nativa, pronunciación en español, explicación y 2 posibles respuestas del pasajero, con un botón **"Guardar para usar sin internet"**.

---

## 3. Arquitectura Técnica y Límites de Módulos

### Stack tecnológico
- **Frontend:** React 19 + TypeScript + Vite
- **Estilos:** Tailwind CSS v4 (mobile-first, variables CSS para tema oscuro/claro de alto contraste)
- **Iconos:** `lucide-react`
- **PWA / Offline:** `vite-plugin-pwa` (Workbox con `registerType: 'autoUpdate'`, precacheo de todos los assets estáticos, manifest instalable con iconos y nombre `TransferEnglish`)
- **Pruebas:** Vitest + `@testing-library/react` + `@testing-library/user-event` + `jsdom`

### Estructura de módulos (`src/`)

```text
src/
├── types/
│   ├── content.ts        # Tipos de frases, respuestas, escenarios y oído nativo
│   └── state.ts          # Tipos de progreso, preferencias y frases personalizadas
├── data/
│   ├── phrases.ts        # Catálogo curado (~45+ tarjetas: Llegada, Salida, Imprevistos)
│   ├── roleplays.ts      # 5 escenarios ramificados de conversación
│   ├── nativeEar.ts      # 15+ lecciones de inglés rápido/reducciones
│   └── synonyms.ts       # Mapa de sinónimos en español/inglés para el buscador
├── services/
│   ├── speech.ts         # Adaptador Web Speech API (TTS lento/normal + STT opcional + playlist)
│   ├── search.ts         # Motor de búsqueda offline tolerante a acentos/errores/sinónimos
│   ├── storage.ts        # Persistencia tipada y validada en localStorage
│   └── aiLookup.ts       # Consulta opcional a Gemini API (solo si online + API key configurada)
├── hooks/
│   ├── useAppState.ts    # Estado global ligero (favoritas, repaso, frases propias, settings)
│   ├── useSpeech.ts      # Hook reactivo para reproducción y reconocimiento de voz
│   └── useOnlineStatus.ts# Detección reactiva de conectividad (navigator.onLine + eventos)
├── components/
│   ├── Header.tsx
│   ├── BottomNav.tsx
│   ├── PhraseCard.tsx
│   ├── AskHowToSayModal.tsx
│   ├── CustomPhraseForm.tsx
│   ├── SettingsModal.tsx
│   ├── TripGuideView.tsx
│   ├── RoleplayView.tsx
│   ├── NativeEarView.tsx
│   └── ReviewView.tsx
├── App.tsx
└── main.tsx
```

### Modelos de datos principales (`src/types/`)

- **`EnglishVariant`**: `{ text: string; phoneticEs: string }`
- **`PassengerReply`**: `{ id: string; intentEs: string; formal: EnglishVariant; native: EnglishVariant; driverFollowUpEs: string; driverFollowUpFormal: EnglishVariant; driverFollowUpNative: EnglishVariant }`
- **`PhraseCard`**: `{ id: string; tripType: 'arrival' | 'departure' | 'emergency' | 'custom'; stage: string; situationEs: string; spanish: string; keywords: string[]; formal: EnglishVariant; native: EnglishVariant; culturalTipEs: string; passengerReplies: PassengerReply[] }`
- **`RoleplayScenario`**: `{ id: string; titleEs: string; tripType: 'arrival' | 'departure' | 'emergency'; summaryEs: string; startNodeId: string; nodes: Record<string, RoleplayNode> }`
- **`RoleplayNode`**: `{ id: string; passengerFormal: EnglishVariant; passengerNative: EnglishVariant; passengerSpanish: string; speakerHintEs?: string; isEnding?: boolean; options: RoleplayOption[] }` *(cuando `isEnding` es `true`, `options` es `[]` y la vista muestra el resumen de cierre con botón para repetir el escenario)*
- **`RoleplayOption`**: `{ id: string; register: 'formal' | 'native'; spanish: string; english: EnglishVariant; feedbackEs: string; nextNodeId: string }`
- **`NativeEarDrill`**: `{ id: string; pattern: string; formalChunk: string; nativeChunk: string; phoneticEs: string; explanationEs: string; exampleFormal: EnglishVariant; exampleNative: EnglishVariant; exampleSpanish: string; quizOptionsEs: string[]; correctQuizIndex: number }`

---

## 4. Flujo de Datos

1. **Carga inicial (offline o online):**
   - El Service Worker entrega el bundle completo desde caché local.
   - `useAppState` carga el catálogo estático (`phrases`, `roleplays`, `nativeEar`) y lo combina en memoria con el estado persistido por `storage.ts` (`favoriteIds`, `practiceIds`, `completedRoleplayIds`, `customPhrases`, `settings`).
2. **Búsqueda "¿Cómo se dice...?":**
   - El texto del usuario entra a `searchPhrases(query, allPhrases)` → normaliza acentos/puntuación → expande sinónimos (`synonyms.ts`) → calcula puntuación por coincidencia en `spanish`, `situationEs`, `keywords`, `formal.text` y `native.text` → devuelve resultados ordenados en `<10ms`.
   - Si el usuario solicita consulta IA (online + clave configurada), `aiLookup.ts` envía el prompt estructurado a Gemini y devuelve un `PhraseCard` listo para guardar con `addCustomPhrase()` en `localStorage`, quedando disponible offline inmediatamente.
3. **Reproducción de audio y Modo Escucha:**
   - `speech.ts` cancela cualquier locución en curso antes de iniciar una nueva, selecciona la mejor voz disponible (`en-US` prioritaria, fallback a cualquier `en-*` o voz por defecto), y aplica la tasa solicitada (`0.7` lento o `1.0` normal).
   - En Modo Escucha Continua, un controlador secuencial reproduce `es-MX`/`es-*` → pausa → `en-US` formal → pausa → `en-US` nativo y detiene limpiamente el ciclo al pausar o cambiar de pestaña.

---

## 5. Manejo de Errores y Casos Borde

- **Compatibilidad de voces en iOS Safari y Android Chrome:**
  - `speechSynthesis.getVoices()` puede devolver lista vacía al primer render; `speech.ts` escucha el evento `voiceschanged` y también aplica un reintento seguro al primer toque del usuario.
  - Si no hay voz `en-US` específica, usa cualquier voz `en-*` disponible y fija `utterance.lang = 'en-US'`.
  - Si `speechSynthesis` no existiera en un navegador muy antiguo, muestra un aviso claro sin romper la interfaz.
- **Reconocimiento de voz (micrófono) no soportado o permiso denegado:**
  - `isSpeechRecognitionSupported()` verifica soporte real (`SpeechRecognition` / `webkitSpeechRecognition`). Si no existe o el usuario niega permisos, oculta o desactiva suavemente la práctica por micrófono y mantiene intacta la práctica por selección y escucha.
- **Persistencia local (`localStorage`):**
  - `storage.ts` usa prefijo versionado (`transfer-english:v1`), envuelve `JSON.parse`/`setItem` en `try/catch`, valida tipos básicos y hace fallback seguro al estado por defecto si el almacenamiento está lleno o corrupto.
- **Consulta IA opcional (`aiLookup.ts`):**
  - Nunca almacena ni expone claves en el código fuente; la clave (si el usuario la ingresa) se guarda solo en su dispositivo.
  - Aplica timeout de 12 segundos, valida la estructura JSON recibida y traduce errores comunes (sin conexión, clave inválida, cuota agotada) a mensajes claros en español.
- **Cambio de pestaña durante audio:**
  - Al navegar fuera de una vista o cerrar un modal, se cancela la reproducción activa para evitar audio huérfano.

---

## 6. Estrategia de Pruebas y Verificación

1. **Pruebas unitarias (`Vitest`):**
   - `search.test.ts`: búsqueda sin acentos, errores tipográficos simples, sinónimos en español (ej. *"banio"* → baño/restroom, *"clima"* → aire acondicionado), ranking de relevancia e inclusión de frases personalizadas.
   - `storage.test.ts`: lectura/escritura, manejo de JSON corrupto, migración/defaults, agregado y borrado de frases personalizadas.
   - `contentIntegrity.test.ts`: verifica que todas las tarjetas curadas tengan versión formal, nativa, pronunciación en español y al menos una respuesta de pasajero (las frases personalizadas pueden tener `passengerReplies` vacío); verifica que todos los `nextNodeId` de cada `RoleplayScenario` apunten a nodos existentes y que todo escenario llegue al menos a un nodo con `isEnding: true`.
   - `speech.test.ts`: selección de voz preferida, cancelación previa al reproducir, velocidades `0.7` y `1.0`, y manejo seguro cuando las APIs del navegador no están presentes.
   - `aiLookup.test.ts`: parseo de respuesta válida, rechazo de JSON malformado y mensajes de error ante fallo de red o clave inválida (usando `fetch` simulado).
2. **Pruebas de componentes e integración (`React Testing Library`):**
   - Cambio entre Llegada / Salida / Imprevistos y despliegue de posibles respuestas del pasajero.
   - Apertura de "¿Cómo se dice...?", búsqueda instantánea y creación de una frase propia.
   - Recorrido completo de un escenario del Simulador incluyendo ocultar/mostrar texto del pasajero.
   - Marcado de favoritas y visualización en la pestaña Repaso.
3. **Verificación de compilación y PWA:**
   - `npm run test` (todas las pruebas en verde).
   - `npm run build` (TypeScript sin errores + generación de `dist/sw.js` y `dist/manifest.webmanifest`).
   - Revisión visual en navegador móvil/responsivo en preview local.
