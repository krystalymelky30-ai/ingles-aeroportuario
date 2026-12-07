# Especificación de Diseño: TransferEnglish (PWA Offline para Choferes de Traslados)

**Fecha:** 2026-12-06  
**Estado:** Borrador v2 — revisado (listo para plan de implementación)  
**Tipo de proyecto:** Aplicación Web Progresiva (PWA) offline-first

---

## 1. Propósito y Criterios de Éxito

### Contexto y objetivo
Aplicación personal diseñada para un **chofer de traslados turísticos** (rutas largas como **Aeropuerto de Cancún ↔ Tulum / hoteles**), con nivel básico de inglés, que necesita:
1. Saber qué decir a los pasajeros tanto en **inglés estudiado/formal** (profesional y cortés) como en **inglés nativo/natural** (como realmente hablan los turistas).
2. Entender las **posibles respuestas de los pasajeros** (formales y coloquiales/rápidas) y saber cómo continuar la conversación, tanto en **llegadas** (aeropuerto → hotel) como en **salidas** (hotel → aeropuerto) e **imprevistos**.
3. Consultar en segundos **"¿Cómo se dice...?"** en español y recibir al instante la versión **Formal** y la **Nativa** con guía de pronunciación en español y audio.
4. Tener siempre a la mano **frases salvavidas** para cuando no entiende al pasajero (*"Sorry, could you say that again, slowly?"*).
5. Practicar en ratos libres con **audio lento/normal** y **simulaciones interactivas de ida y vuelta**, así como consultar frases rápido antes de recoger un servicio.

### Criterios de éxito
- **Funciona sin internet** una vez instalada en Android o iPhone (PWA): catálogo, buscador, frases salvavidas, simulador (por selección), Oído Nativo, Modo Escucha y progreso guardado.
  - **Audio sin internet:** depende de que el teléfono tenga voces de inglés (y español, para el Modo Escucha) instaladas localmente. La app incluye un botón **"Probar voces"** para verificarlo en modo avión y guía al usuario para descargar las voces si faltan.
  - **Funciones que requieren internet (opcionales):** práctica por micrófono, dictado en el buscador y consulta a la IA. Se ocultan o desactivan automáticamente sin conexión.
- **Cero costo obligatorio y cero cuentas para el usuario:** no requiere registro, servidor propio ni suscripción. Se publica en un hosting estático gratuito con HTTPS.
- **Comprensible para nivel básico:** cada frase en inglés muestra traducción clara, pronunciación aproximada en español (con convenciones fijas, ver §2.7), botón de audio normal (`1.0x`) y lento (`0.7x`), y diferencia explícita entre Formal y Nativo.
- **Seguridad al volante:** diseñada para usarse detenido (antes del servicio o esperando vuelos), más un **Modo Escucha Continua** para repasar únicamente con audio/audífonos.

### Fuera de alcance (No-Goals)
- Backend en la nube, cuentas de usuario o sincronización automática entre dispositivos (sí existe exportar/importar manual).
- Audio pregrabado: se usan las voces del dispositivo (Web Speech API).
- Gramática académica extensa o lecciones genéricas desconectadas del trabajo de chofer/turismo.
- Dependencia obligatoria de APIs de pago para el funcionamiento diario.

---

## 2. Experiencia de Usuario (UX) y Pantallas

Diseño **mobile-first** de alto contraste, pensado para operarse con una sola mano, con soporte de **Modo Oscuro y Modo Claro** (para turnos nocturnos y diurnos) y **tamaño de texto ajustable** (Normal / Grande / Muy grande).

### 2.1 Barra superior fija (Header)
- **Botón/Barra "¿Cómo se dice...?"** siempre accesible desde cualquier pestaña.
- **Botón 🆘 "Salvavidas"** siempre visible (ver §2.5).
- **Indicador discreto de estado** (`Offline listo` / `En línea`).
- **Botón de tema** (Claro / Oscuro) y **Ajustes**:
  - Velocidad de audio y selección de voz en inglés y en español.
  - **"Probar voces"**: reproduce una frase en inglés y otra en español e indica si funcionan; incluye instrucciones para descargar voces sin conexión (Android: Ajustes → Texto a voz → Instalar datos de voz; iPhone: Ajustes → Accesibilidad → Contenido leído → Voces).
  - Tamaño de texto.
  - Clave opcional de Gemini y **modelo de Gemini configurable** (con un valor por defecto vigente) para consultas libres cuando haya internet.
  - **Exportar progreso** (descarga un archivo `.json`) e **Importar progreso** (restaura desde ese archivo), más Reiniciar progreso.

### 2.2 Primera apertura: guía de instalación
- Si la app no está instalada, muestra una pantalla breve (que se puede cerrar y volver a abrir desde Ajustes) con los pasos:
  - **iPhone (Safari):** Compartir → "Agregar a pantalla de inicio". Se explica que **instalarla evita que iPhone borre el progreso** tras días sin uso.
  - **Android (Chrome):** botón "Instalar app" (usa el evento `beforeinstallprompt` cuando está disponible) o menú ⋮ → "Instalar aplicación".
- Al iniciar, la app solicita almacenamiento persistente (`navigator.storage.persist()`) cuando el navegador lo soporta.

### 2.3 Navegación inferior fija (4 pestañas)

#### Pestaña 1: Viajes (Guía Rápida)
- Selector superior de modo:
  - **Llegada (Aeropuerto → Hotel)**
  - **Salida (Hotel → Aeropuerto)**
  - **Imprevistos**
  - **Números y dinero**
- Etapas por modo (chips filtrables, lista fija definida en `data/stages.ts`):
  - *Llegada:* `1. Recibimiento y confirmación` → `2. Equipaje y abordar` → `3. Comodidad (A/C, agua, Wi-Fi)` → `4. Plática Cancún–Tulum` → `5. Tips locales (cenotes, comida, dinero)` → `6. Llegada al hotel`.
    - *Recibimiento y confirmación* incluye: saludo con letrero, confirmar nombre y reservación, confirmar número de personas y maletas, preguntar si falta alguien del grupo.
  - *Salida:* `1. Recogida en hotel` → `2. Confirmar vuelo y terminal` → `3. Charla sobre sus vacaciones` → `4. Camino y tiempo al aeropuerto` → `5. Llegada a terminal y despedida`.
  - *Imprevistos:* `Tráfico y retrasos` · `Paradas (baño, OXXO, cajero)` · `Vuelo y terminal (retraso, terminal equivocada)` · `Objetos olvidados` · `Salud y comodidad (mareo, clima)` · `Pasajero no localizado`.
  - *Números y dinero:* `Tiempo y distancia` (*"About an hour and forty-five minutes"*) · `Precios y pagos` (pesos vs. dólares, tarjeta, propinas) · `Terminales y vuelos` (Terminal 2, 3, 4; números de vuelo) · `Horas y horarios` (hora de recogida, hora de vuelo).
- **Anatomía de cada Tarjeta de Frase (`PhraseCard`):**
  - Título corto de la situación en español (`situationEs`, ej. *"Ofrecer agua"*) y botones de **Favorita (★)** y **Repasar más (↻)**.
  - Frase completa en español (`spanish`, ej. *"¿Gusta una botella de agua?"*).
  - Bloque **Estudiado / Formal** y bloque **Nativo / Natural**, cada uno con:
    - Texto en inglés.
    - Guía de pronunciación en español (ej. *"Jáu long iz it góing tu téik?"* vs. *"Jáu longs it góna téik?"*).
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
  3. El chofer elige entre opciones reales (identificadas como **Formal** o **Nativa**, con pronunciación escrita).
  4. **Solo con internet:** botón de micrófono opcional para decir la frase en voz alta y recibir retroalimentación de coincidencia de palabras clave (compara las palabras de `english.text` con lo reconocido). Sin conexión o sin soporte, el botón no aparece.
  5. La conversación ramifica de forma natural según la opción elegida hasta completar el servicio, mostrando un resumen de frases practicadas al final.

#### Pestaña 3: Oído Nativo (Entrenamiento de inglés rápido)
- Tarjetas enfocadas en decodificar **reducciones y enlaces de palabras** frecuentes en turistas norteamericanos (ej. *going to → gonna*, *want to → wanna*, *could you → cudja*, *how long is it → how long's it*, *kind of → kinda*, *let me → lemme*, *a lot of → alotta*).
- Incluye tarjetas de **números que se confunden al oído** (*fifteen vs. fifty*, *thirteen vs. thirty*, *"two-thirty"* como hora).
- Cada tarjeta compara:
  - **Escrito / Formal** vs. **Cómo suena realmente rápido** + explicación breve en español de qué palabras se pegaron o suavizaron.
  - Ejemplos aplicados a traslados (con audio lento y rápido).
  - **Mini prueba de oído:** reproduce un audio sin texto y el usuario elige, entre opciones en español, qué quiso decir el pasajero.

#### Pestaña 4: Repaso (Favoritas, Frases Propias y Modo Escucha)
- Sub-filtros: **Favoritas**, **Para repasar más**, **Mis frases propias**.
- **Modo Escucha Continua (manos libres):**
  - Reproduce automáticamente la lista filtrada en ciclo: *Español → pausa corta (1.5s) → Inglés Formal → pausa (1s) → Inglés Nativo (si existe) → siguiente tarjeta*.
  - Controles grandes de Reproducir / Pausar / Siguiente / Velocidad.
  - **Mantiene la pantalla encendida** mientras reproduce, usando la Screen Wake Lock API (`navigator.wakeLock`). Si el navegador no la soporta, muestra el aviso: *"Mantén la pantalla encendida: si se bloquea, el audio se detiene."*
  - **Limitación conocida:** una app web no puede seguir reproduciendo voz con la pantalla bloqueada; el Modo Escucha se pausa si la pantalla se apaga o la app pasa a segundo plano, y se puede reanudar donde quedó.
- Botón **"+ Agregar frase propia"** para guardar frases aprendidas en el trabajo. Solo el español y el inglés formal son obligatorios; la versión nativa, la pronunciación y las notas son opcionales.

### 2.4 Modal / Vista "¿Cómo se dice...?"
- Campo de búsqueda que busca **instantáneamente sin internet** en todas las frases curadas, frases salvavidas y frases propias.
- Botón de dictado **solo con internet** y si el navegador lo soporta.
- Tolera falta de acentos, mayúsculas, puntuación y sinónimos comunes en español (ej. *"aire"*, *"clima"*, *"frío"*, *"banio"*, *"trafico"*, *"propina"*, *"cuanto falta"*).
- Cada resultado muestra directamente **Formal vs. Nativo**, pronunciación en español, audio `1x`/`0.7x` y botón para abrir la tarjeta completa con posibles respuestas.
- **Cuando el usuario busca algo que no existe en el banco offline:**
  - Muestra sugerencias cercanas si las hay.
  - Ofrece **"+ Guardar como frase propia"** (con el texto buscado ya prellenado en español).
  - Si hay internet **y** el usuario activó su clave opcional de Gemini en Ajustes, muestra un botón **"Consultar a la IA (Formal vs. Nativo)"** que devuelve versión Formal, Nativa, pronunciación en español, explicación y 2 posibles respuestas del pasajero, con un botón **"Guardar para usar sin internet"**.
  - Las frases generadas por IA se marcan con la etiqueta **"Generada por IA — verifica"** en todas las vistas.

### 2.5 Hoja "🆘 Salvavidas"
- Se abre desde el header en cualquier pantalla, con botones grandes y audio inmediato (un toque = reproduce en inglés).
- 8–12 frases de supervivencia, por ejemplo:
  - *"Sorry, could you say that again, slowly?"* (¿Me lo repite despacio?)
  - *"One moment, please."* (Un momento, por favor.)
  - *"Let me check."* (Déjeme revisar.)
  - *"Sorry, my English is not very good."* (Mi inglés no es muy bueno.)
  - *"Can you write it down / show me on your phone?"* (¿Me lo escribe o me lo enseña en su celular?)
  - *"Yes, no problem."* / *"I'm not sure, let me call the office."*
- Cada una muestra el español, el inglés, la pronunciación y cuándo usarla.

### 2.6 Retroalimentación de estado
- Sin conexión: los botones de micrófono, dictado e IA desaparecen sin dejar errores en pantalla.
- Si no hay voz disponible para un idioma, los botones de audio muestran un aviso con enlace a **"Probar voces"**.

### 2.7 Convenciones de pronunciación escrita (`phoneticEs`)
Todas las pronunciaciones del catálogo siguen estas reglas para mantener consistencia:
- **Sílaba fuerte con tilde:** *téik*, *jotél*, *érport*.
- **"j" = sonido de la h inglesa (aspirada suave):** *how → jáu*, *hotel → jotél*.
- **Vocales largas se duplican:** *see → síi*, *you → yúu*, *food → fúud*.
- **"th":** se escribe **"d"** cuando es sonora (*the → da*, *this → dis*) y **"t"** cuando es sorda (*think → tink*, *thank you → ténkiu*), con nota en Oído Nativo sobre poner la lengua entre los dientes.
- **Palabras que se pegan al hablar se escriben juntas:** *going to → góna*, *want to → uána*, *let me → lémi*.
- **Vocal relajada (schwa) se aproxima con "a":** *about → abáut*, *the airport → di érport*.
- **"w" inicial se escribe "u":** *water → uórer*, *where → uér*.
- **La "t" suave entre vocales (inglés americano) se escribe "r":** *water → uórer*, *a lot of → alóra*.
- **Terminación "-ture" se escribe "-cher":** *temperature → témpracher*, *picture → píkcher*.
- **Terminación "-ble" se escribe "-bol":** *comfortable → cámfterbol*, *double → dábol*.
- **Sonido /k/: "c" antes de a/o/u y "k" antes de e/i** (como en español, sin mezclar): *conditioning → candíshaning*, *correct → carékt*, *American → Américan*, *check → chek*, *keep → kíip*.
- **"AC" se escribe "éi-síi".**

---

## 3. Arquitectura Técnica y Límites de Módulos

### Stack tecnológico
- **Frontend:** React 19 + TypeScript + Vite
- **Estilos:** Tailwind CSS v4 (mobile-first, variables CSS para tema oscuro/claro de alto contraste y escala de texto)
- **Iconos:** `lucide-react`
- **PWA / Offline:** `vite-plugin-pwa` (Workbox con `registerType: 'autoUpdate'`, precacheo de todos los assets estáticos, manifest instalable con iconos y nombre `TransferEnglish`)
- **Pruebas:** Vitest + `@testing-library/react` + `@testing-library/user-event` + `jsdom`
- **Control de versiones:** Git (el repositorio se inicializa como primer paso del plan).

### Despliegue
- Hosting estático gratuito con HTTPS (necesario para instalar la PWA en el teléfono). Recomendado: **GitHub Pages** con publicación automática mediante GitHub Actions al hacer push a `main`; alternativa: Cloudflare Pages o Netlify.
- Si se usa GitHub Pages en subruta, Vite se configura con `base` acorde y el manifest usa `start_url`/`scope` relativos.
- La cuenta de hosting es del desarrollador; el usuario final no necesita cuenta.

### Estructura de módulos (`src/`)

```text
src/
├── types/
│   ├── content.ts        # Tipos de frases, respuestas, escenarios, salvavidas y oído nativo
│   └── state.ts          # Tipos de progreso, preferencias y frases propias
├── data/
│   ├── stages.ts         # Lista fija de modos y etapas (Llegada, Salida, Imprevistos, Números)
│   ├── phrases.ts        # Catálogo curado (~45+ tarjetas)
│   ├── lifelines.ts      # 8–12 frases salvavidas
│   ├── roleplays.ts      # 5 escenarios ramificados de conversación
│   ├── nativeEar.ts      # 15+ lecciones de inglés rápido/reducciones/números
│   └── synonyms.ts       # Mapa de sinónimos en español/inglés para el buscador
├── services/
│   ├── speech.ts         # Adaptador Web Speech API (TTS lento/normal + STT opcional + playlist + prueba de voces)
│   ├── search.ts         # Motor de búsqueda offline tolerante a acentos/errores/sinónimos
│   ├── storage.ts        # Persistencia tipada y validada en localStorage + solicitud de almacenamiento persistente
│   ├── backup.ts         # Exportar/importar progreso como archivo JSON validado
│   ├── wakeLock.ts       # Mantener pantalla encendida en Modo Escucha (con fallback)
│   └── aiLookup.ts       # Consulta opcional a Gemini API (solo si online + API key configurada)
├── hooks/
│   ├── useAppState.ts    # Estado global ligero (favoritas, repaso, frases propias, settings)
│   ├── useSpeech.ts      # Hook reactivo para reproducción y reconocimiento de voz
│   ├── useOnlineStatus.ts# Detección reactiva de conectividad (navigator.onLine + eventos)
│   └── useInstallPrompt.ts # Detección de instalación (standalone) y evento beforeinstallprompt
├── components/
│   ├── Header.tsx
│   ├── BottomNav.tsx
│   ├── PhraseCard.tsx
│   ├── LifelineSheet.tsx
│   ├── AskHowToSayModal.tsx
│   ├── CustomPhraseForm.tsx
│   ├── SettingsModal.tsx  # Incluye "Probar voces", tamaño de texto, exportar/importar
│   ├── InstallGuide.tsx
│   ├── TripGuideView.tsx
│   ├── RoleplayView.tsx
│   ├── NativeEarView.tsx
│   └── ReviewView.tsx
├── App.tsx
└── main.tsx
```

### Modelos de datos principales (`src/types/`)

- **`EnglishVariant`**: `{ text: string; phoneticEs: string }`
- **`TripType`**: `'arrival' | 'departure' | 'emergency' | 'numbers'`
- **`StageId`**: unión de identificadores fijos definidos en `data/stages.ts` (ej. `'arrival.greeting'`, `'departure.terminal'`, `'emergency.stops'`, `'numbers.prices'`); cada etapa pertenece a exactamente un `TripType`.
- **`PassengerReply`**: `{ id: string; intentEs: string; formal: EnglishVariant; native: EnglishVariant; driverFollowUpEs: string; driverFollowUpFormal: EnglishVariant; driverFollowUpNative: EnglishVariant }`
- **`PhraseCard`** (curada): `{ id: string; tripType: TripType; stage: StageId; situationEs: string; spanish: string; keywords: string[]; formal: EnglishVariant; native: EnglishVariant; culturalTipEs: string; passengerReplies: PassengerReply[] }`
  - `situationEs`: título corto de la situación (ej. *"Ofrecer agua"*).
  - `spanish`: la frase completa en español que se está traduciendo (ej. *"¿Gusta una botella de agua?"*).
- **`LifelinePhrase`**: `{ id: string; spanish: string; english: EnglishVariant; whenToUseEs: string }`
- **`CustomPhrase`**: `{ id: string; source: 'custom' | 'ai'; spanish: string; situationEs?: string; formal: EnglishVariant; native?: EnglishVariant; notesEs?: string; passengerReplies?: PassengerReply[]; createdAt: string }`
  - En frases propias, `formal.phoneticEs` puede ser cadena vacía. Las de `source: 'ai'` muestran la etiqueta "Generada por IA — verifica".
- **`SearchResult`**: `{ kind: 'card' | 'lifeline' | 'custom'; id: string; score: number }`
- **`RoleplayScenario`**: `{ id: string; titleEs: string; tripType: 'arrival' | 'departure' | 'emergency'; summaryEs: string; startNodeId: string; nodes: Record<string, RoleplayNode> }`
- **`RoleplayNode`**: `{ id: string; passengerFormal: EnglishVariant; passengerNative: EnglishVariant; passengerSpanish: string; speakerHintEs?: string; isEnding?: boolean; options: RoleplayOption[] }` *(cuando `isEnding` es `true`, `options` es `[]` y la vista muestra el resumen de cierre con botón para repetir el escenario)*
- **`RoleplayOption`**: `{ id: string; register: 'formal' | 'native'; spanish: string; english: EnglishVariant; feedbackEs: string; nextNodeId: string }`
- **`NativeEarDrill`**: `{ id: string; pattern: string; formalChunk: string; nativeChunk: string; phoneticEs: string; explanationEs: string; exampleFormal: EnglishVariant; exampleNative: EnglishVariant; exampleSpanish: string; quizOptionsEs: string[]; correctQuizIndex: number }`
- **`Settings`**: `{ theme: 'light' | 'dark'; textScale: 'normal' | 'large' | 'xlarge'; normalRate: number; slowRate: number; voiceEn?: string; voiceEs?: string; geminiApiKey?: string; geminiModel: string; installGuideDismissed: boolean }`
- **`PersistedState`**: `{ version: 1; favoriteIds: string[]; practiceIds: string[]; completedRoleplayIds: string[]; customPhrases: CustomPhrase[]; settings: Settings }`

---

## 4. Flujo de Datos

1. **Carga inicial (offline o online):**
   - El Service Worker entrega el bundle completo desde caché local.
   - `useAppState` carga el catálogo estático (`phrases`, `lifelines`, `roleplays`, `nativeEar`) y lo combina en memoria con el estado persistido por `storage.ts` (`favoriteIds`, `practiceIds`, `completedRoleplayIds`, `customPhrases`, `settings`).
   - `storage.ts` solicita `navigator.storage.persist()` una vez, si está disponible.
2. **Búsqueda "¿Cómo se dice...?":**
   - El texto del usuario entra a `searchPhrases(query, { cards, lifelines, customPhrases })` → normaliza acentos/puntuación → expande sinónimos (`synonyms.ts`) → calcula puntuación por coincidencia en `spanish`, `situationEs`, `keywords`, `formal.text` y `native.text` → devuelve `SearchResult[]` ordenados en `<10ms`.
   - Si el usuario solicita consulta IA (online + clave configurada), `aiLookup.ts` envía el prompt estructurado al modelo configurado de Gemini y devuelve un `CustomPhrase` con `source: 'ai'` listo para guardar con `addCustomPhrase()` en `localStorage`, quedando disponible offline inmediatamente.
3. **Reproducción de audio y Modo Escucha:**
   - `speech.ts` cancela cualquier locución en curso antes de iniciar una nueva, selecciona la voz elegida en Ajustes o la mejor disponible (`en-US` prioritaria, fallback a cualquier `en-*` o voz por defecto), y aplica la tasa solicitada (`0.7` lento o `1.0` normal).
   - En Modo Escucha Continua, un controlador secuencial activa `wakeLock.ts`, reproduce `es-MX`/`es-*` → pausa → `en-US` formal → pausa → `en-US` nativo, guarda el índice actual y detiene limpiamente el ciclo (liberando el wake lock) al pausar, cambiar de pestaña u ocultarse la página (`visibilitychange`).
4. **Exportar / importar:**
   - `backup.ts` serializa `PersistedState` a un archivo `transfer-english-respaldo-AAAA-MM-DD.json`. Al importar, valida estructura y versión; si es válido reemplaza el estado (previa confirmación), si no muestra un error claro y no toca los datos actuales.

---

## 5. Manejo de Errores y Casos Borde

- **Compatibilidad de voces en iOS Safari y Android Chrome:**
  - `speechSynthesis.getVoices()` puede devolver lista vacía al primer render; `speech.ts` escucha el evento `voiceschanged` y también aplica un reintento seguro al primer toque del usuario.
  - Si no hay voz `en-US` específica, usa cualquier voz `en-*` disponible y fija `utterance.lang = 'en-US'`.
  - Voces que dependen de la red (p. ej. algunas voces "Google" en Android) pueden fallar sin internet; `speech.ts` prefiere voces con `localService: true` cuando existen, y si una locución termina en error intenta una vez con otra voz local del mismo idioma.
  - Si `speechSynthesis` no existiera en un navegador muy antiguo, muestra un aviso claro sin romper la interfaz.
- **Reconocimiento de voz (micrófono/dictado):**
  - `isSpeechRecognitionSupported()` verifica soporte real (`SpeechRecognition` / `webkitSpeechRecognition`). Los botones solo se muestran si hay soporte **y** conexión. Si el usuario niega permisos o el reconocimiento falla por red, se desactiva suavemente y la práctica por selección y escucha sigue intacta.
- **Modo Escucha y pantalla:**
  - Si `navigator.wakeLock` no existe o la solicitud falla, se muestra el aviso de mantener la pantalla encendida. El wake lock se vuelve a solicitar al regresar la página a primer plano si el Modo Escucha seguía activo.
- **Persistencia local (`localStorage`):**
  - `storage.ts` usa prefijo versionado (`transfer-english:v1`), envuelve `JSON.parse`/`setItem` en `try/catch`, valida tipos básicos y hace fallback seguro al estado por defecto si el almacenamiento está lleno o corrupto.
  - Riesgo en iPhone: Safari puede borrar datos de sitios no instalados tras 7 días sin uso. Mitigación: guía de instalación (§2.2), `navigator.storage.persist()` y exportar/importar.
- **Importar respaldo:** archivo inválido, de otra versión o corrupto → mensaje en español y sin cambios en los datos.
- **Consulta IA opcional (`aiLookup.ts`):**
  - Nunca almacena ni expone claves en el código fuente; la clave (si el usuario la ingresa) se guarda solo en su dispositivo.
  - El modelo se lee de `settings.geminiModel` (no se fija en el código).
  - Aplica timeout de 12 segundos, valida la estructura JSON recibida y traduce errores comunes (sin conexión, clave inválida, modelo no disponible, cuota agotada) a mensajes claros en español.
- **Cambio de pestaña durante audio:**
  - Al navegar fuera de una vista o cerrar un modal, se cancela la reproducción activa para evitar audio huérfano.

---

## 6. Estrategia de Pruebas y Verificación

1. **Pruebas unitarias (`Vitest`):**
   - `search.test.ts`: búsqueda sin acentos, errores tipográficos simples, sinónimos en español (ej. *"banio"* → baño/restroom, *"clima"* → aire acondicionado), ranking de relevancia e inclusión de frases salvavidas y personalizadas.
   - `storage.test.ts`: lectura/escritura, manejo de JSON corrupto, migración/defaults, agregado y borrado de frases personalizadas.
   - `backup.test.ts`: exportar y volver a importar produce el mismo estado; rechaza archivos inválidos o de otra versión sin modificar el estado.
   - `contentIntegrity.test.ts`:
     - Todas las tarjetas curadas tienen versión formal, nativa, pronunciación en español no vacía y al menos una respuesta de pasajero.
     - Cada `stage` existe en `data/stages.ts` y pertenece al `tripType` de la tarjeta; cada etapa tiene al menos una tarjeta.
     - Los IDs son únicos en todo el contenido.
     - Las frases salvavidas tienen inglés y pronunciación.
     - Todos los `nextNodeId` de cada `RoleplayScenario` apuntan a nodos existentes y todo escenario llega al menos a un nodo con `isEnding: true`.
     - En `NativeEarDrill`, `correctQuizIndex` está dentro de `quizOptionsEs`.
   - `speech.test.ts`: selección de voz preferida (incluida preferencia por voces locales), cancelación previa al reproducir, velocidades `0.7` y `1.0`, y manejo seguro cuando las APIs del navegador no están presentes.
   - `wakeLock.test.ts`: solicita y libera el bloqueo; fallback cuando la API no existe.
   - `aiLookup.test.ts`: parseo de respuesta válida, rechazo de JSON malformado y mensajes de error ante fallo de red o clave inválida (usando `fetch` simulado).
2. **Pruebas de componentes e integración (`React Testing Library`):**
   - Cambio entre Llegada / Salida / Imprevistos / Números y despliegue de posibles respuestas del pasajero.
   - Apertura de "¿Cómo se dice...?", búsqueda instantánea y creación de una frase propia.
   - Apertura de la hoja Salvavidas desde cualquier pestaña.
   - Recorrido completo de un escenario del Simulador incluyendo ocultar/mostrar texto del pasajero.
   - Marcado de favoritas y visualización en la pestaña Repaso.
   - Botones de micrófono/dictado/IA ocultos cuando `navigator.onLine` es `false`.
3. **Verificación de compilación y PWA:**
   - `npm run test` (todas las pruebas en verde).
   - `npm run build` (TypeScript sin errores + generación de `dist/sw.js` y `dist/manifest.webmanifest`).
   - Revisión visual en navegador móvil/responsivo en preview local.
4. **Verificación manual en teléfono real (tras desplegar):**
   - Instalar en Android y en iPhone, activar modo avión y comprobar: catálogo, buscador, salvavidas, simulador, audio en inglés y español ("Probar voces") y que el progreso se conserva al cerrar y abrir.

---

## 7. Fases de Entrega

El mayor esfuerzo es el **contenido** (tarjetas con respuestas, pronunciación y escenarios), por lo que se entrega por fases, cada una usable en el trabajo:

- **Fase 0 — Base:** repositorio git, proyecto Vite + React + TS + Tailwind + PWA, pruebas configuradas, publicación automática en hosting con HTTPS.
- **Fase 1 — Lo esencial para trabajar:** pestaña Viajes (los 4 modos con contenido inicial), buscador "¿Cómo se dice...?", hoja Salvavidas, audio con "Probar voces", favoritas/repasar, tema y tamaño de texto, guía de instalación, funcionamiento offline.
- **Fase 2 — Práctica:** Simulador (5 escenarios) y Oído Nativo (15+ lecciones).
- **Fase 3 — Personalización:** Modo Escucha Continua con wake lock, frases propias, exportar/importar y consulta opcional a la IA.
- **Fase 4 — Ampliación de contenido:** completar el catálogo a 45+ tarjetas, revisar pronunciaciones con las convenciones de §2.7 y verificar datos locales (terminales, distancias, costumbres de propina).
