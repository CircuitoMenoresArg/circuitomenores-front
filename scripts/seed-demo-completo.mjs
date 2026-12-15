const API_URL = (process.env.SEED_API_URL || 'http://localhost:5000').replace(/\/+$/, '')
const WEB_URL = (process.env.SEED_WEB_URL || 'http://localhost:5173').replace(/\/+$/, '')
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@circuitomenores.local'
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'DevSuperAdmin!ChangeMe2026'
const PROFE_PASSWORD = process.env.SEED_PROFE_PASSWORD || 'Profe1234!'

const ESCUELITAS_BASE = [
  {
    nombre: 'Berazategui',
    localidad: 'Berazategui',
    profeNombre: 'Profe Berazategui',
    profeEmail: 'profe.berazategui@zonasur.ar',
    prefijoDni: '5110',
  },
  {
    nombre: 'Quilmes',
    localidad: 'Quilmes',
    profeNombre: 'Profe Quilmes',
    profeEmail: 'profe.quilmes@zonasur.ar',
    prefijoDni: '5120',
  },
  {
    nombre: 'La Plata',
    localidad: 'La Plata',
    profeNombre: 'Profe La Plata',
    profeEmail: 'profe.laplata@zonasur.ar',
    prefijoDni: '5130',
  },
  {
    nombre: 'Canning',
    localidad: 'Canning',
    profeNombre: 'Profe Canning',
    profeEmail: 'profe.canning@zonasur.ar',
    prefijoDni: '5140',
  },
  {
    nombre: 'Lanús',
    localidad: 'Lanús',
    profeNombre: 'Profe Lanús',
    profeEmail: 'profe.lanus@zonasur.ar',
    prefijoDni: '5150',
  },
  {
    nombre: 'Hulk',
    localidad: 'Avellaneda',
    profeNombre: 'Profe Hulk',
    profeEmail: 'profe.hulk@zonasur.ar',
    prefijoDni: '5160',
  },
  {
    nombre: 'Real Padel',
    localidad: 'Lomas de Zamora',
    profeNombre: 'Profe Real Padel',
    profeEmail: 'profe.realpadel@zonasur.ar',
    prefijoDni: '5170',
  },
  {
    nombre: 'El Bosquecito',
    localidad: 'Temperley',
    profeNombre: 'Profe Bosquecito',
    profeEmail: 'profe.bosquecito@zonasur.ar',
    prefijoDni: '5180',
  },
]

const NOMBRES_POOL = [
  'Mateo',
  'Lucas',
  'Sofía',
  'Valentina',
  'Tomás',
  'Franco',
  'Martín',
  'Julián',
  'Camila',
  'Lucía',
  'Thiago',
  'Bautista',
  'Mía',
  'Catalina',
  'Joaquín',
  'Santino',
  'Emilia',
  'Renata',
  'Benjamín',
  'Lautaro',
  'Alma',
  'Delfina',
  'Ignacio',
  'Felipe',
  'Abril',
  'Josefina',
  'Gael',
  'Bruno',
  'Helena',
  'Olivia',
  'Facundo',
  'Nicolás',
]

const APELLIDOS_POOL = [
  'Gómez',
  'Pereyra',
  'Díaz',
  'Ruiz',
  'Sosa',
  'Benítez',
  'Fernández',
  'López',
  'Martínez',
  'González',
  'Rodríguez',
  'Romero',
  'Álvarez',
  'Torres',
  'Acosta',
  'Molina',
  'Castro',
  'Ortiz',
  'Silva',
  'Suárez',
  'Giménez',
  'Aguirre',
  'Herrera',
  'Medina',
  'Morales',
  'Rojas',
  'Vega',
  'Cabrera',
  'Navarro',
  'Peralta',
  'Domínguez',
  'Cardozo',
]

const ANIOS_NAC = [2012, 2013, 2014, 2015, 2016]

// Cantidades distintas por categoría para mostrar todos los tamaños de llaves y BYEs
const CUPOS_ETAPA_COMPLETA = {
  D5: 6,
  'D3 menor': 9,
  'D3 mayor': 12,
  'D2 menor': 4,
  'D2 mayor': 7,
  D1: 10,
  'Competencia A': 15,
  'Competencia B': 12,
  'Competencia C': 9,
  'Competencia D': 6,
  'Competencia E': 3,
}

const CUPOS_ETAPA_EN_CURSO = {
  D5: 6,
  'D3 menor': 9,
  D1: 8,
  'Competencia A': 9,
  'Competencia B': 6,
}

const JUGADORES_POR_ESCUELITA = 44

function normalizar(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

async function apiFetch(path, { method = 'GET', token, body } = {}) {
  const headers = {
    Accept: 'application/json, application/problem+json',
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let res
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch (err) {
    throw new Error(
      `No se pudo conectar con ${API_URL} (${err.message}). Levantá el backend primero (docker compose up -d --build).`,
    )
  }

  const text = await res.text()
  let parsed = null
  if (text) {
    try {
      parsed = JSON.parse(text)
    } catch {
      parsed = { detail: text }
    }
  }

  if (!res.ok) {
    const msg = parsed?.detail || parsed?.title || `HTTP ${res.status} en ${method} ${path}`
    const error = new Error(msg)
    error.status = res.status
    throw error
  }

  return parsed
}

async function generarHorariosSiPendientes(token, etapaId, body) {
  try {
    await apiFetch(`/api/etapas/${etapaId}/horarios/generar`, {
      method: 'POST',
      token,
      body,
    })
  } catch (err) {
    if (err.status !== 409 && err.status !== 400) {
      throw err
    }
  }
}

function formatearFechaIso(fecha) {
  const y = fecha.getFullYear()
  const m = String(fecha.getMonth() + 1).padStart(2, '0')
  const d = String(fecha.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function obtenerFechasFinesDeSemana() {
  const hoy = new Date()
  const dia = hoy.getDay()
  const diasHastaSabado = (6 - dia + 7) % 7 || 7

  const sabadoProximo = new Date(hoy)
  sabadoProximo.setDate(hoy.getDate() + diasHastaSabado)
  const domingoProximo = new Date(sabadoProximo)
  domingoProximo.setDate(sabadoProximo.getDate() + 1)

  const sabadoPasado = new Date(sabadoProximo)
  sabadoPasado.setDate(sabadoProximo.getDate() - 7)
  const domingoPasado = new Date(sabadoPasado)
  domingoPasado.setDate(sabadoPasado.getDate() + 1)

  return {
    sabadoPasadoIso: formatearFechaIso(sabadoPasado),
    domingoPasadoIso: formatearFechaIso(domingoPasado),
    sabadoProximoIso: formatearFechaIso(sabadoProximo),
    domingoProximoIso: formatearFechaIso(domingoProximo),
  }
}

function construirMarcadorValido(tipoFormato, indice, p1Id, p2Id) {
  const esEscuelita = tipoFormato === 'Escuelita4Games'
  const ganaPrimero = indice % 3 !== 1
  const ganadorId = ganaPrimero ? p1Id : p2Id

  if (esEscuelita) {
    const variante = indice % 4
    if (variante === 0) {
      return {
        estado: 2,
        sets: [
          { numeroSet: 1, gamesPareja1: 4, gamesPareja2: 2 },
          { numeroSet: 2, gamesPareja1: 4, gamesPareja2: 1 },
        ],
      }
    }
    if (variante === 1) {
      return {
        estado: 2,
        sets: [
          {
            numeroSet: 1,
            gamesPareja1: 3,
            gamesPareja2: 4,
            tiebreakPareja1: 5,
            tiebreakPareja2: 7,
          },
          { numeroSet: 2, gamesPareja1: 2, gamesPareja2: 4 },
        ],
      }
    }
    if (variante === 2) {
      return {
        estado: 2,
        sets: [
          { numeroSet: 1, gamesPareja1: 4, gamesPareja2: 2 },
          { numeroSet: 2, gamesPareja1: 1, gamesPareja2: 4 },
          {
            numeroSet: 3,
            gamesPareja1: 0,
            gamesPareja2: 0,
            tiebreakPareja1: 10,
            tiebreakPareja2: 7,
            esSuperTiebreak: true,
          },
        ],
      }
    }
    return {
      estado: 2,
      sets: [
        {
          numeroSet: 1,
          gamesPareja1: 4,
          gamesPareja2: 3,
          tiebreakPareja1: 7,
          tiebreakPareja2: 4,
        },
        { numeroSet: 2, gamesPareja1: 4, gamesPareja2: 2 },
      ],
    }
  }

  // Competencia6Games
  const variante = indice % 4
  if (variante === 0) {
    return {
      estado: 2,
      sets: [
        { numeroSet: 1, gamesPareja1: 6, gamesPareja2: 3 },
        { numeroSet: 2, gamesPareja1: 6, gamesPareja2: 4 },
      ],
    }
  }
  if (variante === 1) {
    return {
      estado: 2,
      sets: [
        {
          numeroSet: 1,
          gamesPareja1: 6,
          gamesPareja2: 7,
          tiebreakPareja1: 5,
          tiebreakPareja2: 7,
        },
        { numeroSet: 2, gamesPareja1: 4, gamesPareja2: 6 },
      ],
    }
  }
  if (variante === 2) {
    return {
      estado: 2,
      sets: [
        { numeroSet: 1, gamesPareja1: 6, gamesPareja2: 4 },
        { numeroSet: 2, gamesPareja1: 3, gamesPareja2: 6 },
        { numeroSet: 3, gamesPareja1: 6, gamesPareja2: 2 },
      ],
    }
  }
  if (indice % 11 === 10) {
    return {
      estado: 3,
      ganadorDeclaradoId: ganadorId,
      observacion: 'W.O. informado en mesa de control',
    }
  }
  return {
    estado: 2,
    sets: [
      {
        numeroSet: 1,
        gamesPareja1: 7,
        gamesPareja2: 6,
        tiebreakPareja1: 7,
        tiebreakPareja2: 5,
      },
      { numeroSet: 2, gamesPareja1: 6, gamesPareja2: 1 },
    ],
  }
}

async function asegurarEscuelitasYJugadores(token) {
  let usuarios = await apiFetch('/api/usuarios', { token })
  let escuelitas = await apiFetch('/api/escuelitas', { token })

  const escuelitasResueltas = []
  let profesCreados = 0
  let escuelitasCreadas = 0

  for (const cfg of ESCUELITAS_BASE) {
    const existente = escuelitas.find(
      (e) =>
        normalizar(e.nombre) === normalizar(cfg.nombre) ||
        normalizar(e.nombre).includes(normalizar(cfg.nombre)),
    )

    if (existente) {
      escuelitasResueltas.push({ cfg, escuelita: existente })
      continue
    }

    let profe = usuarios.find((u) => normalizar(u.email) === normalizar(cfg.profeEmail))
    if (!profe) {
      profe = await apiFetch('/api/usuarios', {
        method: 'POST',
        token,
        body: {
          nombre: cfg.profeNombre,
          email: cfg.profeEmail,
          password: PROFE_PASSWORD,
          rol: 2,
        },
      })
      usuarios.push(profe)
      profesCreados++
    }

    const creada = await apiFetch('/api/escuelitas', {
      method: 'POST',
      token,
      body: {
        nombre: cfg.nombre,
        localidad: cfg.localidad,
        profesorId: profe.id,
      },
    })
    escuelitas.push(creada)
    escuelitasCreadas++
    escuelitasResueltas.push({ cfg, escuelita: creada })
  }

  let categoriasCatalogo = await apiFetch('/api/categorias', { token })
  categoriasCatalogo = categoriasCatalogo.slice().sort((a, b) => a.orden - b.orden)

  let jugadores = await apiFetch('/api/jugadores', { token })
  const dnisOcupados = new Set(jugadores.map((j) => j.dni).filter(Boolean))
  const jugadoresPorEscuelita = new Map()
  let jugadoresCreados = 0
  let jugadoresActualizadosCat = 0

  for (let escIdx = 0; escIdx < escuelitasResueltas.length; escIdx++) {
    const { cfg, escuelita } = escuelitasResueltas[escIdx]
    const listaEsc = jugadores.filter((j) => j.escuelitaId === escuelita.id)

    for (let idxLista = 0; idxLista < listaEsc.length; idxLista++) {
      const jugExistente = listaEsc[idxLista]
      if (!jugExistente.categoriaHabitualId && categoriasCatalogo.length > 0) {
        const catAsignada =
          categoriasCatalogo[idxLista % categoriasCatalogo.length]
        const actualizado = await apiFetch(`/api/jugadores/${jugExistente.id}`, {
          method: 'PUT',
          token,
          body: {
            nombre: jugExistente.nombre,
            apellido: jugExistente.apellido,
            dni: jugExistente.dni,
            fechaNacimiento: jugExistente.fechaNacimiento,
            escuelitaId: jugExistente.escuelitaId,
            categoriaHabitualId: catAsignada.id,
          },
        })
        listaEsc[idxLista] = actualizado
        jugadoresActualizadosCat++
      }
    }

    for (let i = 0; listaEsc.length < JUGADORES_POR_ESCUELITA && i < 96; i++) {
      const nombre = NOMBRES_POOL[(i * 3 + escIdx * 5) % NOMBRES_POOL.length]
      const apellido =
        APELLIDOS_POOL[
          (i * 5 + Math.floor(i / NOMBRES_POOL.length) * 11 + escIdx * 7) %
            APELLIDOS_POOL.length
        ]
      const dni = `${cfg.prefijoDni}${String(i + 1).padStart(4, '0')}`
      const anioNac = ANIOS_NAC[(i + escIdx) % ANIOS_NAC.length]
      const mes = String(((i + 2) % 12) + 1).padStart(2, '0')
      const dia = String(((i * 3) % 27) + 1).padStart(2, '0')

      if (dnisOcupados.has(dni)) continue
      const duplicadoNombre = listaEsc.some(
        (j) =>
          normalizar(j.nombre) === normalizar(nombre) &&
          normalizar(j.apellido) === normalizar(apellido),
      )
      if (duplicadoNombre) continue

      const catAsignada =
        categoriasCatalogo[listaEsc.length % categoriasCatalogo.length]

      const creado = await apiFetch('/api/jugadores', {
        method: 'POST',
        token,
        body: {
          nombre,
          apellido,
          dni,
          fechaNacimiento: `${anioNac}-${mes}-${dia}`,
          escuelitaId: escuelita.id,
          categoriaHabitualId: catAsignada?.id ?? null,
        },
      })
      dnisOcupados.add(dni)
      jugadores.push(creado)
      listaEsc.push(creado)
      jugadoresCreados++
    }

    jugadoresPorEscuelita.set(escuelita.id, listaEsc)
  }

  return {
    escuelitasResueltas,
    jugadoresPorEscuelita,
    profesCreados,
    escuelitasCreadas,
    jugadoresCreados,
    jugadoresActualizadosCat,
  }
}

async function asegurarEtapaPorNombre({
  token,
  nombreEtapa,
  organizadorId,
  precioEscuelita,
  precioCompetencia,
}) {
  const etapas = await apiFetch('/api/etapas', { token })
  const anioActual = new Date().getFullYear()
  let etapa = etapas.find((e) => normalizar(e.nombre) === normalizar(nombreEtapa))
  let creada = false

  if (!etapa) {
    const maxNum = etapas
      .filter((e) => e.anio === anioActual)
      .reduce((max, e) => Math.max(max, e.numeroEtapa), 0)

    etapa = await apiFetch('/api/etapas', {
      method: 'POST',
      token,
      body: {
        nombre: nombreEtapa,
        anio: anioActual,
        numeroEtapa: maxNum + 1,
        organizadorId,
        precioEscuelita,
        precioCompetencia,
      },
    })
    creada = true
  }

  if (!etapa.publicada) {
    etapa = await apiFetch(`/api/etapas/${etapa.id}/publicacion`, {
      method: 'PATCH',
      token,
      body: { publicada: true },
    })
  }

  return { etapa, creada }
}

async function asegurarSedeYJornadas({
  token,
  etapaId,
  nombreComplejo,
  direccion,
  cantidadCanchas,
  sabadoIso,
  domingoIso,
}) {
  const sedes = await apiFetch(`/api/etapas/${etapaId}/sedes`, { token })
  let sede = sedes.find((s) => normalizar(s.nombreComplejo) === normalizar(nombreComplejo))
  let pinGenerado = null

  if (!sede) {
    const res = await apiFetch(`/api/etapas/${etapaId}/sedes`, {
      method: 'POST',
      token,
      body: { nombreComplejo, direccion },
    })
    sede = res.sede
    pinGenerado = res.pinPlanillero
  }

  let jornadaSabado = sede.jornadas.find((j) => j.tipoJornada === 'SabadoZonas')
  if (!jornadaSabado) {
    jornadaSabado = await apiFetch(`/api/etapas/${etapaId}/sedes/${sede.id}/jornadas`, {
      method: 'POST',
      token,
      body: {
        fecha: sabadoIso,
        tipoJornada: 1,
        cantidadCanchas,
        horaInicio: '08:00:00',
        horaInicioBreak: null,
        horaFinBreak: null,
        duracionTurnoMinutos: 40,
      },
    })
  }

  let jornadaDomingo = sede.jornadas.find((j) => j.tipoJornada === 'DomingoLlaves')
  if (!jornadaDomingo) {
    jornadaDomingo = await apiFetch(`/api/etapas/${etapaId}/sedes/${sede.id}/jornadas`, {
      method: 'POST',
      token,
      body: {
        fecha: domingoIso,
        tipoJornada: 2,
        cantidadCanchas,
        horaInicio: '08:00:00',
        horaInicioBreak: null,
        horaFinBreak: null,
        duracionTurnoMinutos: 60,
      },
    })
  }

  return { sede, jornadaSabado, jornadaDomingo, pinGenerado }
}

async function inscribirParejasPorPlan({
  token,
  etapaId,
  etapaDetalle,
  escuelitasResueltas,
  jugadoresPorEscuelita,
  cuposPorCategoria,
}) {
  const parejasActuales = await apiFetch(`/api/etapas/${etapaId}/parejas`, { token })
  const ocupados = new Set()
  for (const p of parejasActuales) {
    ocupados.add(p.jugador1Id)
    ocupados.add(p.jugador2Id)
  }

  const puedeInscribir =
    etapaDetalle.estado === 'InscripcionAbierta' ||
    etapaDetalle.estado === 'InscripcionCerrada'
  if (!puedeInscribir) return parejasActuales

  function tomarDisponibles(escuelitaId, cant, categoriaCatalogoId) {
    const lista = jugadoresPorEscuelita.get(escuelitaId) || []
    const libres = lista.filter((j) => !ocupados.has(j.id))
    const deCategoria = categoriaCatalogoId
      ? libres.filter((j) => j.categoriaHabitualId === categoriaCatalogoId)
      : libres
    if (deCategoria.length >= cant) {
      return deCategoria.slice(0, cant)
    }
    const resto = libres.filter((j) => j.categoriaHabitualId !== categoriaCatalogoId)
    return [...deCategoria, ...resto].slice(0, cant)
  }

  let punteroEscuelita = 0
  for (const cat of etapaDetalle.categorias) {
    const objetivo = cuposPorCategoria[cat.categoriaNombre] || 0
    if (objetivo <= 0) continue

    const actuales = parejasActuales.filter((p) => p.etapaCategoriaId === cat.id)
    let faltan = Math.max(0, objetivo - actuales.length)

    // Incluir 1 pareja mixta al inicio si faltan >= 2
    if (faltan >= 2) {
      const escA = escuelitasResueltas[punteroEscuelita % escuelitasResueltas.length].escuelita
      const escB = escuelitasResueltas[(punteroEscuelita + 1) % escuelitasResueltas.length].escuelita
      const [j1] = tomarDisponibles(escA.id, 1, cat.categoriaId)
      const [j2] = tomarDisponibles(escB.id, 1, cat.categoriaId)
      if (j1 && j2) {
        const creada = await apiFetch(`/api/etapas/${etapaId}/parejas`, {
          method: 'POST',
          token,
          body: { etapaCategoriaId: cat.id, jugador1Id: j1.id, jugador2Id: j2.id },
        })
        parejasActuales.push(creada)
        ocupados.add(j1.id)
        ocupados.add(j2.id)
        faltan--
      }
      punteroEscuelita++
    }

    let intentosSinAvance = 0
    while (faltan > 0 && intentosSinAvance < escuelitasResueltas.length * 2) {
      const esc = escuelitasResueltas[punteroEscuelita % escuelitasResueltas.length].escuelita
      punteroEscuelita++
      const [j1, j2] = tomarDisponibles(esc.id, 2, cat.categoriaId)
      if (!j1 || !j2) {
        intentosSinAvance++
        continue
      }

      const creada = await apiFetch(`/api/etapas/${etapaId}/parejas`, {
        method: 'POST',
        token,
        body: { etapaCategoriaId: cat.id, jugador1Id: j1.id, jugador2Id: j2.id },
      })
      parejasActuales.push(creada)
      ocupados.add(j1.id)
      ocupados.add(j2.id)
      faltan--
      intentosSinAvance = 0
    }
  }

  return parejasActuales
}

async function jugarYCerrarZonasCategoria({ token, etapaId, categoria, porcentajePartidos = 1 }) {
  let zonas = await apiFetch(
    `/api/etapas/${etapaId}/categorias/${categoria.id}/zonas`,
    { token },
  )

  for (let zIdx = 0; zIdx < zonas.length; zIdx++) {
    const zona = zonas[zIdx]
    const partidos = zona.partidos
    const limite =
      porcentajePartidos >= 1
        ? partidos.length
        : Math.max(1, Math.floor(partidos.length * porcentajePartidos))

    for (let pIdx = 0; pIdx < limite; pIdx++) {
      const partido = partidos[pIdx]
      if (partido.estado !== 'Programado' || !partido.pareja1Id || !partido.pareja2Id) {
        continue
      }
      const marcador = construirMarcadorValido(
        categoria.tipoFormato,
        zIdx * 10 + pIdx,
        partido.pareja1Id,
        partido.pareja2Id,
      )
      await apiFetch(`/api/etapas/${etapaId}/partidos/${partido.id}/resultado`, {
        method: 'PUT',
        token,
        body: {
          ...marcador,
          concurrencyToken: partido.concurrencyToken,
        },
      })
    }
  }

  if (porcentajePartidos < 1) return

  // Re-consultar tablas actualizadas y cerrar zonas
  zonas = await apiFetch(
    `/api/etapas/${etapaId}/categorias/${categoria.id}/zonas`,
    { token },
  )
  for (const zona of zonas) {
    if (zona.cerrada) continue
    const necesitaManual = zona.tabla.requiereDesempate
    await apiFetch(`/api/etapas/${etapaId}/zonas/${zona.id}/cerrar`, {
      method: 'POST',
      token,
      body: {
        ordenManualParejas: necesitaManual
          ? zona.tabla.filas.map((f) => f.parejaId)
          : null,
        motivoDesempateManual: necesitaManual
          ? 'Desempate automático de seed por diferencia deportiva'
          : null,
        concurrencyToken: zona.concurrencyToken,
      },
    })
  }
}

async function jugarLlaveCompleta({ token, etapaId, categoria }) {
  const ordenRondas = ['Dieciseisavos', 'Octavos', 'Cuartos', 'Semifinal', 'Final']
  let contador = 0

  for (const ronda of ordenRondas) {
    const llave = await apiFetch(
      `/api/etapas/${etapaId}/categorias/${categoria.id}/llaves`,
      { token },
    )
    const pendientesRonda = llave.partidos.filter(
      (p) =>
        p.instanciaLlave === ronda &&
        p.estado === 'Programado' &&
        !p.esBye &&
        p.pareja1Id &&
        p.pareja2Id,
    )

    for (const p of pendientesRonda) {
      const marcador = construirMarcadorValido(
        categoria.tipoFormato,
        contador++,
        p.pareja1Id,
        p.pareja2Id,
      )
      await apiFetch(`/api/etapas/${etapaId}/partidos/${p.id}/resultado`, {
        method: 'PUT',
        token,
        body: {
          ...marcador,
          concurrencyToken: p.concurrencyToken,
        },
      })
    }
  }

  const llaveFinal = await apiFetch(
    `/api/etapas/${etapaId}/categorias/${categoria.id}/llaves`,
    { token },
  )
  const partidoFinal = llaveFinal.partidos.find((p) => p.instanciaLlave === 'Final')
  const campeon =
    partidoFinal?.parejaGanadoraId === partidoFinal?.pareja1Id
      ? partidoFinal?.pareja1Nombre
      : partidoFinal?.parejaGanadoraId === partidoFinal?.pareja2Id
        ? partidoFinal?.pareja2Nombre
        : '—'
  return { tamano: llaveFinal.tamanoCuadro, campeon }
}

async function seedEtapaCompleta({
  token,
  escuelitasResueltas,
  jugadoresPorEscuelita,
  fechas,
}) {
  const itemBerazategui = escuelitasResueltas.find((x) =>
    normalizar(x.escuelita.nombre).includes('berazategui'),
  )
  const { etapa } = await asegurarEtapaPorNombre({
    token,
    nombreEtapa: 'Copa Berazategui · Torneo Completo',
    organizadorId: itemBerazategui.escuelita.profesorId,
    precioEscuelita: 12000,
    precioCompetencia: 15000,
  })

  if (etapa.estado === 'Finalizada') {
    const detalleFinal = await apiFetch(`/api/etapas/${etapa.id}`, { token })
    console.log('==> Etapa A ya está Finalizada, reutilizando datos existentes.')
    return { etapa: detalleFinal, campeones: [] }
  }

  if (etapa.estado === 'Borrador') {
    await apiFetch(`/api/etapas/${etapa.id}/estado`, {
      method: 'PATCH',
      token,
      body: { estado: 2 },
    })
  }

  const detalle = await apiFetch(`/api/etapas/${etapa.id}`, { token })
  const sedesInfo = [
    await asegurarSedeYJornadas({
      token,
      etapaId: etapa.id,
      nombreComplejo: 'Complejo Berazategui Padel',
      direccion: 'Av. 14 N° 4250, Berazategui',
      cantidadCanchas: 12,
      sabadoIso: fechas.sabadoPasadoIso,
      domingoIso: fechas.domingoPasadoIso,
    }),
  ]

  const parejas = await inscribirParejasPorPlan({
    token,
    etapaId: etapa.id,
    etapaDetalle: detalle,
    escuelitasResueltas,
    jugadoresPorEscuelita,
    cuposPorCategoria: CUPOS_ETAPA_COMPLETA,
  })

  if (detalle.estado === 'InscripcionAbierta') {
    await apiFetch(`/api/etapas/${etapa.id}/estado`, {
      method: 'PATCH',
      token,
      body: { estado: 3 },
    })
  }

  // Generar zonas en las 11 categorías
  for (const cat of detalle.categorias) {
    const existentes = await apiFetch(
      `/api/etapas/${etapa.id}/categorias/${cat.id}/zonas`,
      { token },
    )
    if (existentes.length === 0) {
      await apiFetch(`/api/etapas/${etapa.id}/categorias/${cat.id}/zonas/generar`, {
        method: 'POST',
        token,
        body: { regenerarSiExisten: false },
      })
    }
  }

  // Grillado sábado (antes de cerrar jornadas de sábado)
  const jornadasSabado = sedesInfo.filter((s) => !s.jornadaSabado.cerrada)
  if (jornadasSabado.length > 0) {
    await generarHorariosSiPendientes(token, etapa.id, {
      jornadaIds: jornadasSabado.map((s) => s.jornadaSabado.id),
      descansoTurnos: 0,
      permitirSeguidos: true,
      reprogramarExistentes: false,
      tipoJornada: 1,
    })
  }

  // Cargar todos los resultados del sábado y cerrar zonas + jornadas sábado
  for (const cat of detalle.categorias) {
    await jugarYCerrarZonasCategoria({
      token,
      etapaId: etapa.id,
      categoria: cat,
      porcentajePartidos: 1,
    })
  }
  for (const s of jornadasSabado) {
    await apiFetch(
      `/api/etapas/${etapa.id}/sedes/${s.sede.id}/jornadas/${s.jornadaSabado.id}/cerrar`,
      { method: 'POST', token },
    )
  }

  // Pasar a EnCurso si sigue en InscripcionCerrada
  const estadoActual = await apiFetch(`/api/etapas/${etapa.id}`, { token })
  if (estadoActual.estado === 'InscripcionCerrada') {
    await apiFetch(`/api/etapas/${etapa.id}/estado`, {
      method: 'PATCH',
      token,
      body: { estado: 4 },
    })
  }

  // Generar llaves en las 11 categorías
  for (const cat of detalle.categorias) {
    const llave = await apiFetch(
      `/api/etapas/${etapa.id}/categorias/${cat.id}/llaves`,
      { token },
    )
    if (llave.partidos.length === 0) {
      await apiFetch(`/api/etapas/${etapa.id}/categorias/${cat.id}/llaves/generar`, {
        method: 'POST',
        token,
        body: { subirSiguiente: true, regenerarSiExisten: false },
      })
    }
  }

  // Promover 1 pareja de D5 -> D3 menor antes de cargar resultados de llaves
  const catD5 = detalle.categorias.find((c) => c.categoriaNombre === 'D5')
  const catD3Menor = detalle.categorias.find((c) => c.categoriaNombre === 'D3 menor')
  if (catD5 && catD3Menor) {
    const llaveD5 = await apiFetch(
      `/api/etapas/${etapa.id}/categorias/${catD5.id}/llaves`,
      { token },
    )
    const llaveD3 = await apiFetch(
      `/api/etapas/${etapa.id}/categorias/${catD3Menor.id}/llaves`,
      { token },
    )
    const yaJugada =
      llaveD5.partidos.some((p) => p.estado !== 'Programado') ||
      llaveD3.partidos.some((p) => p.estado !== 'Programado')
    const parejaD5 = parejas.find((p) => p.etapaCategoriaId === catD5.id)
    if (!yaJugada && parejaD5) {
      try {
        await apiFetch(`/api/etapas/${etapa.id}/llaves/promover`, {
          method: 'POST',
          token,
          body: {
            parejaId: parejaD5.id,
            etapaCategoriaDestinoId: catD3Menor.id,
            subirSiguiente: true,
          },
        })
      } catch {
        // Ignorar si ya fue promovida en una corrida previa
      }
    }
  }

  // Grillado domingo (antes de cerrar jornadas de domingo)
  const jornadasDomingo = sedesInfo.filter((s) => !s.jornadaDomingo.cerrada)
  if (jornadasDomingo.length > 0) {
    await generarHorariosSiPendientes(token, etapa.id, {
      jornadaIds: jornadasDomingo.map((s) => s.jornadaDomingo.id),
      descansoTurnos: 0,
      permitirSeguidos: true,
      reprogramarExistentes: false,
      tipoJornada: 2,
    })
  }

  // Jugar todas las llaves ronda por ronda
  const campeones = []
  for (const cat of detalle.categorias) {
    const res = await jugarLlaveCompleta({ token, etapaId: etapa.id, categoria: cat })
    campeones.push({
      categoria: cat.categoriaNombre,
      parejas: CUPOS_ETAPA_COMPLETA[cat.categoriaNombre] || 0,
      tamanoCuadro: res.tamano,
      campeon: res.campeon,
    })
  }

  for (const s of jornadasDomingo) {
    await apiFetch(
      `/api/etapas/${etapa.id}/sedes/${s.sede.id}/jornadas/${s.jornadaDomingo.id}/cerrar`,
      { method: 'POST', token },
    )
  }

  // Finalizar etapa
  await apiFetch(`/api/etapas/${etapa.id}/estado`, {
    method: 'PATCH',
    token,
    body: { estado: 5 },
  })

  return { etapa, campeones }
}

async function seedEtapaEnCursoQuilmes({
  token,
  escuelitasResueltas,
  jugadoresPorEscuelita,
  fechas,
}) {
  const itemQuilmes = escuelitasResueltas.find((x) =>
    normalizar(x.escuelita.nombre).includes('quilmes'),
  )
  const { etapa } = await asegurarEtapaPorNombre({
    token,
    nombreEtapa: 'Copa Quilmes · En Vivo',
    organizadorId: itemQuilmes.escuelita.profesorId,
    precioEscuelita: 12000,
    precioCompetencia: 15000,
  })

  if (etapa.estado === 'Borrador') {
    await apiFetch(`/api/etapas/${etapa.id}/estado`, {
      method: 'PATCH',
      token,
      body: { estado: 2 },
    })
  }

  const detalle = await apiFetch(`/api/etapas/${etapa.id}`, { token })
  const sedeInfo = await asegurarSedeYJornadas({
    token,
    etapaId: etapa.id,
    nombreComplejo: 'Complejo Quilmes Padel',
    direccion: 'Av. Calchaquí 3400, Quilmes',
    cantidadCanchas: 6,
    sabadoIso: fechas.sabadoProximoIso,
    domingoIso: fechas.domingoProximoIso,
  })

  await inscribirParejasPorPlan({
    token,
    etapaId: etapa.id,
    etapaDetalle: detalle,
    escuelitasResueltas,
    jugadoresPorEscuelita,
    cuposPorCategoria: CUPOS_ETAPA_EN_CURSO,
  })

  if (detalle.estado === 'InscripcionAbierta') {
    await apiFetch(`/api/etapas/${etapa.id}/estado`, {
      method: 'PATCH',
      token,
      body: { estado: 3 },
    })
  }

  const categoriasConCupo = detalle.categorias.filter(
    (c) => (CUPOS_ETAPA_EN_CURSO[c.categoriaNombre] || 0) > 0,
  )

  for (const cat of categoriasConCupo) {
    const existentes = await apiFetch(
      `/api/etapas/${etapa.id}/categorias/${cat.id}/zonas`,
      { token },
    )
    if (existentes.length === 0) {
      await apiFetch(`/api/etapas/${etapa.id}/categorias/${cat.id}/zonas/generar`, {
        method: 'POST',
        token,
        body: { regenerarSiExisten: false },
      })
    }
  }

  if (!sedeInfo.jornadaSabado.cerrada) {
    await generarHorariosSiPendientes(token, etapa.id, {
      jornadaIds: [sedeInfo.jornadaSabado.id],
      etapaCategoriaIds: categoriasConCupo.map((c) => c.id),
      descansoTurnos: 0,
      permitirSeguidos: true,
      reprogramarExistentes: false,
      tipoJornada: 1,
    })
  }

  const estadoActual = await apiFetch(`/api/etapas/${etapa.id}`, { token })
  if (estadoActual.estado === 'InscripcionCerrada') {
    await apiFetch(`/api/etapas/${etapa.id}/estado`, {
      method: 'PATCH',
      token,
      body: { estado: 4 },
    })
  }

  // D5: zonas cerradas + llave generada + 1 semifinal jugada (para probar llaves/SignalR en vivo)
  const catD5 = categoriasConCupo.find((c) => c.categoriaNombre === 'D5')
  if (catD5) {
    await jugarYCerrarZonasCategoria({
      token,
      etapaId: etapa.id,
      categoria: catD5,
      porcentajePartidos: 1,
    })

    let llaveD5 = await apiFetch(
      `/api/etapas/${etapa.id}/categorias/${catD5.id}/llaves`,
      { token },
    )
    if (llaveD5.partidos.length === 0) {
      llaveD5 = await apiFetch(
        `/api/etapas/${etapa.id}/categorias/${catD5.id}/llaves/generar`,
        {
          method: 'POST',
          token,
          body: { subirSiguiente: true, regenerarSiExisten: false },
        },
      )
      await generarHorariosSiPendientes(token, etapa.id, {
        jornadaIds: [sedeInfo.jornadaDomingo.id],
        etapaCategoriaIds: [catD5.id],
        descansoTurnos: 0,
        permitirSeguidos: true,
        reprogramarExistentes: false,
        tipoJornada: 2,
      })
    }

    const primeraSemi = llaveD5.partidos.find(
      (p) =>
        p.instanciaLlave === 'Semifinal' &&
        p.estado === 'Programado' &&
        !p.esBye &&
        p.pareja1Id &&
        p.pareja2Id,
    )
    const yaHayResultadoD5 = llaveD5.partidos.some((p) => p.estado !== 'Programado')
    if (primeraSemi && !yaHayResultadoD5) {
      const marcador = construirMarcadorValido(
        catD5.tipoFormato,
        0,
        primeraSemi.pareja1Id,
        primeraSemi.pareja2Id,
      )
      await apiFetch(`/api/etapas/${etapa.id}/partidos/${primeraSemi.id}/resultado`, {
        method: 'PUT',
        token,
        body: {
          ...marcador,
          concurrencyToken: primeraSemi.concurrencyToken,
        },
      })
    }
  }

  // Resto de categorías: ~50% de partidos de zona cargados y ~50% pendientes para Planillero/SignalR
  for (const cat of categoriasConCupo.filter((c) => c.categoriaNombre !== 'D5')) {
    const zonas = await apiFetch(
      `/api/etapas/${etapa.id}/categorias/${cat.id}/zonas`,
      { token },
    )
    const yaHayJugados = zonas.some((z) =>
      z.partidos.some((p) => p.estado !== 'Programado'),
    )
    if (!yaHayJugados) {
      await jugarYCerrarZonasCategoria({
        token,
        etapaId: etapa.id,
        categoria: cat,
        porcentajePartidos: 0.5,
      })
    }
  }

  return { etapa, sedeInfo }
}

async function main() {
  console.log(`\n==> Seed DEMO COMPLETO contra ${API_URL}`)
  const loginRes = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  })
  const token = loginRes.accessToken

  const base = await asegurarEscuelitasYJugadores(token)
  console.log(
    `==> Base lista: ${base.escuelitasResueltas.length} escuelitas (nuevas: ${base.escuelitasCreadas}, profes nuevos: ${base.profesCreados}, alumnos nuevos: ${base.jugadoresCreados}, con categoría asignada: ${base.jugadoresCreados + base.jugadoresActualizadosCat})`,
  )

  const fechas = obtenerFechasFinesDeSemana()

  console.log('==> Generando Etapa A (Copa Berazategui · Torneo Completo en 11 categorías)...')
  const resCompleta = await seedEtapaCompleta({
    token,
    escuelitasResueltas: base.escuelitasResueltas,
    jugadoresPorEscuelita: base.jugadoresPorEscuelita,
    fechas,
  })

  console.log('==> Generando Etapa B (Copa Quilmes · En Vivo)...')
  const resQuilmes = await seedEtapaEnCursoQuilmes({
    token,
    escuelitasResueltas: base.escuelitasResueltas,
    jugadoresPorEscuelita: base.jugadoresPorEscuelita,
    fechas,
  })

  console.log('\n==================== RESUMEN SEED DEMO ====================')
  console.log(`1) Etapa TERMINADA: ${resCompleta.etapa.nombre}`)
  console.log(`   Vista Pública:   ${WEB_URL}/etapas/${resCompleta.etapa.id}`)
  if (resCompleta.campeones.length > 0) {
    console.log('   Campeones por categoría:')
    for (const c of resCompleta.campeones) {
      console.log(
        `     • ${c.categoria.padEnd(15)} | ${String(c.parejas).padStart(2)} parejas | cuadro de ${String(c.tamanoCuadro).padStart(2)} | Campeón: ${c.campeon}`,
      )
    }
  }
  console.log(`\n2) Etapa EN CURSO:  ${resQuilmes.etapa.nombre}`)
  console.log(`   Vista Pública:   ${WEB_URL}/etapas/${resQuilmes.etapa.id}`)
  console.log(`   URL Planillero:  ${WEB_URL}/planillero/${resQuilmes.sedeInfo.sede.id}`)
  console.log(
    `   PIN Planillero:  ${resQuilmes.sedeInfo.pinGenerado || '(sede ya existente — usá Rotar PIN en el panel)'}`,
  )
  console.log('\nProfesores (password para cuentas nuevas: ' + PROFE_PASSWORD + '):')
  for (const cfg of ESCUELITAS_BASE) {
    console.log(`  • ${cfg.nombre.padEnd(13)} | ${cfg.profeEmail}`)
  }
  console.log('===========================================================\n')
}

main().catch((err) => {
  console.error('\n[ERROR SEED DEMO]', err.message)
  process.exit(1)
})
