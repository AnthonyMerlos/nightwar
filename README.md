# ☠ NIGHTWAR — Horror Deathmatch Multijugador

Un juego de guerra 2D Top-Down con temática de terror nocturno, multijugador, hasta 10 jugadores.

---

## 🚀 Instalación y arranque

### Requisitos
- **Node.js** v18 o superior
- Conexión a internet (para cargar las fuentes de Google Fonts)

### Pasos

```bash
# 1. Instalar dependencias
npm install

# 2. Arrancar el servidor
npm start

# 3. Abrir en el navegador
http://localhost:3000
```

Para desarrollo con auto-reload:
```bash
npm run dev
```

---

## 🎮 Controles

### PC / Teclado
| Acción         | Tecla              |
|----------------|--------------------|
| Mover          | WASD / Flechas     |
| Correr         | Shift (gasta energía) |
| Apuntar        | Mouse              |
| Disparar       | Click izquierdo / Espacio |
| Linterna       | F                  |
| Arma 1-4       | Teclas 1, 2, 3, 4  |

### Móvil
- **Joystick izquierdo**: Mover y apuntar
- **Botón 🔥**: Disparar
- **Botón 🔦**: Linterna
- **Botones 1-4**: Cambiar arma

---

## 🗺️ Mapas disponibles
1. 🏰 **Calabozo Oscuro** — Dungeon con habitaciones y pasillos
2. 🏭 **Base Abandonada** — Rejilla militar con corredores largos
3. 🩸 **Laberinto de Sangre** — Laberinto generado proceduralmente
4. ⛏ **Búnker Subterráneo** — Espacio abierto con muros internos
5. 🌲 **Bosque de la Niebla** — Campo abierto con clusters de árboles

---

## ⚔️ Armas
| Arma          | Daño | Cadencia | Tipo         |
|---------------|------|----------|--------------|
| Pistola       | 18   | 400ms    | Semi-auto    |
| Escopeta      | 12×5 | 800ms    | 5 perdigones |
| Metralleta    | 9    | 120ms    | Automática   |
| Francotirador | 75   | 1500ms   | Largo alcance|

---

## 🤖 IA de Bots
- **9 bots** llenan la arena en Modo Práctica
- Los bots se atacan **entre ellos** y al jugador real
- **Sin aimbot**: dispersión aleatoria, tiempo de reacción simulado
- Patrullan el mapa cuando no hay objetivo visible
- Línea de visión real (los muros bloquean la vista)

---

## 🌐 Modo Online
- Hasta **10 jugadores** reales simultáneos
- Sincronización via **Socket.io** (WebSockets)
- Rondas de **5 minutos** con reinicio automático
- Sin bots en este modo

---

## 🔊 Audio (100% Web Audio API)
- Música ambiental de terror (dron sintético + ruido filtrado)
- Efectos de disparo sintetizados en tiempo real por tipo de arma
- Efectos de impacto y muerte

---

## 📁 Estructura del proyecto
```
nightwar/
├── server.js          # Servidor Node.js + Socket.io
├── package.json
└── public/
    └── index.html     # Cliente completo (HTML + CSS + JS)
```

---

## 🔧 Configuración avanzada

En `server.js` puedes cambiar:
- `MAX_PLAYERS` (por defecto: 10)
- `ROUND_DURATION` (por defecto: 5 minutos)
- `PORT` (por defecto: 3000, o variable de entorno `PORT`)

En `index.html` (constantes al inicio del `<script>`):
- `PLAYER_SPEED` — Velocidad del jugador
- `BOT_VISION` — Rango de visión de bots
- `RESPAWN_TIME` — Tiempo de respawn en ms
