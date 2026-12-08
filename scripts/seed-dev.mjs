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
    prefijoDni: '4810',
  },
  {
    nombre: 'Quilmes',
    localidad: 'Quilmes',
    profeNombre: 'Profe Quilmes',
    profeEmail: 'profe.quilmes@zonasur.ar',
    prefijoDni: '4820',
  },
  {
    nombre: 'La Plata',
    localidad: 'La Plata',
    profeNombre: 'Profe La Plata',
    profeEmail: 'profe.laplata@zonasur.ar',
    prefijoDni: '4830',
  },
  {
    nombre: 'Canning',
    localidad: 'Canning',
    profeNombre: 'Profe Canning',
    profeEmail: 'profe.canning@zonasur.ar',
    prefijoDni: '4840',
  },
  {
    nombre: 'Lanús',
    localidad: 'Lanús',
    profeNombre: 'Profe Lanús',
    profeEmail: 'profe.lanus@zonasur.ar',
    prefijoDni: '4850',
  },
  {
    nombre: 'Hulk',
    localidad: 'Avellaneda',
    profeNombre: 'Profe Hulk',
    profeEmail: 'profe.hulk@zonasur.ar',
    prefijoDni: '4860',
  },
  {
    nombre: 'Real Padel',
    localidad: 'Lomas de Zamora',
    profeNombre: 'Profe Real Padel',
    profeEmail: 'profe.realpadel@zonasur.ar',
    prefijoDni: '4870',
  },
  {
    nombre: 'El Bosquecito',
    localidad: 'Temperley',
    profeNombre: 'Profe Bosquecito',
    profeEmail: 'profe.bosquecito@zonasur.ar',
    prefijoDni: '4880',
  },
]

const NOMBRES_ALUMNOS = [
  ['Mateo', 'Gómez', '2014-03-14'],
  ['Lucas', 'Pereyra', '2014-07-22'],
  ['Sofía', 'Díaz', '2015-01-09'],
  ['Valentina', 'Ruiz', '2015-06-18'],
  ['Tomás', 'Sosa', '2013-09-05'],
  ['Franco', 'Benítez', '2013-11-27'],
]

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
      `No se pudo conectar con ${API_URL} (${err.message}). Asegurate de tener levantado el backend (docker compose up -d --build).`,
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

function formatearFechaIso(fecha) {
  const y = fecha.getFullYear()
  const m = String(fecha.getMonth() + 1).padStart(2, '0')
  const d = String(fecha.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function obtenerProximoFinDeSemanaIso() {
  const hoy = new Date()
  const dia = hoy.getDay()
  const diasHastaSabado = (6 - dia + 7) % 7 || 7
  const sabado = new Date(hoy)
  sabado.setDate(hoy.getDate() + diasHastaSabado)
  const domingo = new Date(sabado)
  domingo.setDate(sabado.getDate() + 1)
  return {
    sabadoIso: formatearFechaIso(sabado),
    domingoIso: formatearFechaIso(domingo),
  }
}

async function main() {
  console.log(`\n==> Seed de desarrollo contra ${API_URL}`)
  console.log(`==> Autenticando SuperAdmin (${ADMIN_EMAIL})...`)

  const loginRes = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  })
  const token = loginRes.accessToken

  let usuarios = await apiFetch('/api/usuarios', { token })
  let escuelitas = await apiFetch('/api/escuelitas', { token })

  const escuelitasResueltas = []
  const credencialesProfes = []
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
      const profeExistente = usuarios.find((u) => u.id === existente.profesorId)
      credencialesProfes.push({
        escuelita: existente.nombre,
        nombre: profeExistente?.nombre || existente.profesorNombre,
        email: profeExistente?.email || '(usuario existente)',
        estado: 'reutilizada',
      })
      continue
    }

    let profe = usuarios.find(
      (u) => normalizar(u.email) === normalizar(cfg.profeEmail),
    )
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
    credencialesProfes.push({
      escuelita: creada.nombre,
      nombre: profe.nombre,
      email: profe.email,
      estado: 'creada',
    })
  }

  // Cargar alumnos (6 por escuelita) sin duplicar por DNI ni por nombre+apellido
  let jugadores = await apiFetch('/api/jugadores', { token })
  let jugadoresCreados = 0
  const jugadoresPorEscuelita = new Map()

  for (const { cfg, escuelita } of escuelitasResueltas) {
    const actuales = jugadores.filter((j) => j.escuelitaId === escuelita.id)
    const listaEsc = [...actuales]

    for (let i = 0; i < NOMBRES_ALUMNOS.length; i++) {
      const [nombreBase, apellidoBase, fechaNac] = NOMBRES_ALUMNOS[i]
      const sufijo = cfg.nombre.split(' ')[0]
      const apellido = `${apellidoBase} (${sufijo})`
      const dni = `${cfg.prefijoDni}0${i + 1}${String(i + 3)}`

      const yaExisteEnEsc = listaEsc.some(
        (j) =>
          (j.dni && j.dni === dni) ||
          (normalizar(j.nombre) === normalizar(nombreBase) &&
            normalizar(j.apellido) === normalizar(apellido)),
      )
      const dniOcupadoGlobal = jugadores.some((j) => j.dni === dni)

      if (yaExisteEnEsc || dniOcupadoGlobal) {
        continue
      }

      const creado = await apiFetch('/api/jugadores', {
        method: 'POST',
        token,
        body: {
          nombre: nombreBase,
          apellido,
          dni,
          fechaNacimiento: fechaNac,
          escuelitaId: escuelita.id,
        },
      })
      jugadores.push(creado)
      listaEsc.push(creado)
      jugadoresCreados++
    }

    jugadoresPorEscuelita.set(escuelita.id, listaEsc)
  }

  // Buscar etapa existente organizada por Quilmes (o crear una si no hubiera ninguna)
  const itemQuilmes = escuelitasResueltas.find((x) =>
    normalizar(x.escuelita.nombre).includes('quilmes'),
  )
  if (!itemQuilmes) {
    throw new Error('No se encontró la escuelita Quilmes para asignar como organizadora.')
  }

  const quilmesProfesorId = itemQuilmes.escuelita.profesorId
  let etapas = await apiFetch('/api/etapas', { token })
  let etapa =
    etapas.find((e) => e.organizadorId === quilmesProfesorId) || etapas[0] || null

  let etapaCreada = false
  if (!etapa) {
    etapa = await apiFetch('/api/etapas', {
      method: 'POST',
      token,
      body: {
        nombre: 'Etapa 1 · Apertura Quilmes',
        anio: new Date().getFullYear(),
        numeroEtapa: 1,
        organizadorId: quilmesProfesorId,
        precioEscuelita: 12000,
        precioCompetencia: 15000,
      },
    })
    etapaCreada = true
  }

  if (!etapa.publicada) {
    etapa = await apiFetch(`/api/etapas/${etapa.id}/publicacion`, {
      method: 'PATCH',
      token,
      body: { publicada: true },
    })
  }

  if (etapa.estado === 'Borrador') {
    etapa = await apiFetch(`/api/etapas/${etapa.id}/estado`, {
      method: 'PATCH',
      token,
      body: { estado: 2 },
    })
  }

  const etapaDetalle = await apiFetch(`/api/etapas/${etapa.id}`, { token })
  let parejasActuales = await apiFetch(`/api/etapas/${etapa.id}/parejas`, { token })

  const jugadoresInscriptosIds = new Set()
  for (const p of parejasActuales) {
    jugadoresInscriptosIds.add(p.jugador1Id)
    jugadoresInscriptosIds.add(p.jugador2Id)
  }

  const puedeInscribir =
    etapaDetalle.estado === 'InscripcionAbierta' ||
    etapaDetalle.estado === 'InscripcionCerrada'

  let parejasCreadas = 0

  function tomarDisponibles(escuelitaId, cantidad) {
    const lista = jugadoresPorEscuelita.get(escuelitaId) || []
    const disponibles = lista.filter((j) => !jugadoresInscriptosIds.has(j.id))
    return disponibles.slice(0, cantidad)
  }

  async function completarParejasCategoria(etapaCat, objetivoParejas) {
    if (!etapaCat || !puedeInscribir) return
    const actualesCat = parejasActuales.filter(
      (p) => p.etapaCategoriaId === etapaCat.id,
    )
    let faltan = Math.max(0, objetivoParejas - actualesCat.length)
    if (faltan === 0) return

    // 1) Armar primero 2 parejas mixtas entre escuelitas distintas
    const paresMixtos = [
      [0, 1],
      [2, 3],
    ]
    for (const [idxA, idxB] of paresMixtos) {
      if (faltan <= 0) break
      const escA = escuelitasResueltas[idxA]?.escuelita
      const escB = escuelitasResueltas[idxB]?.escuelita
      if (!escA || !escB) continue
      const [j1] = tomarDisponibles(escA.id, 1)
      const [j2] = tomarDisponibles(escB.id, 1)
      if (!j1 || !j2) continue

      const creada = await apiFetch(`/api/etapas/${etapa.id}/parejas`, {
        method: 'POST',
        token,
        body: {
          etapaCategoriaId: etapaCat.id,
          jugador1Id: j1.id,
          jugador2Id: j2.id,
        },
      })
      parejasActuales.push(creada)
      jugadoresInscriptosIds.add(j1.id)
      jugadoresInscriptosIds.add(j2.id)
      parejasCreadas++
      faltan--
    }

    // 2) Completar con parejas propias recorriendo escuelitas
    for (const { escuelita } of escuelitasResueltas) {
      if (faltan <= 0) break
      const [j1, j2] = tomarDisponibles(escuelita.id, 2)
      if (!j1 || !j2) continue

      const creada = await apiFetch(`/api/etapas/${etapa.id}/parejas`, {
        method: 'POST',
        token,
        body: {
          etapaCategoriaId: etapaCat.id,
          jugador1Id: j1.id,
          jugador2Id: j2.id,
        },
      })
      parejasActuales.push(creada)
      jugadoresInscriptosIds.add(j1.id)
      jugadoresInscriptosIds.add(j2.id)
      parejasCreadas++
      faltan--
    }
  }

  const catEscuelita = etapaDetalle.categorias.find(
    (c) => c.tipoFormato === 'Escuelita4Games',
  )
  const catCompetencia = etapaDetalle.categorias.find(
    (c) => c.tipoFormato === 'Competencia6Games',
  )

  await completarParejasCategoria(catEscuelita, 6)
  await completarParejasCategoria(catCompetencia, 8)

  // Verificar / crear sede y jornada de sábado para probar grillado y planillero
  let sedes = await apiFetch(`/api/etapas/${etapa.id}/sedes`, { token })
  let sedePrincipal = sedes[0] || null
  let pinGenerado = null

  if (!sedePrincipal) {
    const sedeRes = await apiFetch(`/api/etapas/${etapa.id}/sedes`, {
      method: 'POST',
      token,
      body: {
        nombreComplejo: 'Complejo Quilmes Padel',
        direccion: 'Av. Calchaquí 3400, Quilmes',
      },
    })
    sedePrincipal = sedeRes.sede
    pinGenerado = sedeRes.pinPlanillero
    sedes.push(sedePrincipal)
  }

  const { sabadoIso, domingoIso } = obtenerProximoFinDeSemanaIso()
  const tieneJornadaSabado = sedePrincipal.jornadas.some(
    (j) => j.tipoJornada === 'SabadoZonas',
  )
  const tieneJornadaDomingo = sedePrincipal.jornadas.some(
    (j) => j.tipoJornada === 'DomingoLlaves',
  )
  let jornadaSabadoCreada = false
  let jornadaDomingoCreada = false

  if (!tieneJornadaSabado) {
    await apiFetch(
      `/api/etapas/${etapa.id}/sedes/${sedePrincipal.id}/jornadas`,
      {
        method: 'POST',
        token,
        body: {
          fecha: sabadoIso,
          tipoJornada: 1,
          cantidadCanchas: 4,
          horaInicio: '09:00:00',
          horaInicioBreak: '13:00:00',
          horaFinBreak: '14:00:00',
          duracionTurnoMinutos: 40,
        },
      },
    )
    jornadaSabadoCreada = true
  }

  if (!tieneJornadaDomingo) {
    await apiFetch(
      `/api/etapas/${etapa.id}/sedes/${sedePrincipal.id}/jornadas`,
      {
        method: 'POST',
        token,
        body: {
          fecha: domingoIso,
          tipoJornada: 2,
          cantidadCanchas: 4,
          horaInicio: '09:00:00',
          horaInicioBreak: '13:00:00',
          horaFinBreak: '14:00:00',
          duracionTurnoMinutos: 60,
        },
      },
    )
    jornadaDomingoCreada = true
  }

  console.log('\n==================== RESUMEN SEED ====================')
  console.log(`Profesores creados:     ${profesCreados}`)
  console.log(`Escuelitas creadas:     ${escuelitasCreadas} (total activas: ${escuelitasResueltas.length})`)
  console.log(`Alumnos nuevos:         ${jugadoresCreados}`)
  console.log(`Etapa activa:           ${etapaDetalle.nombre} (${etapaCreada ? 'creada' : 'existente'}, estado: ${etapaDetalle.estado})`)
  console.log(`Organizador de etapa:   ${etapaDetalle.organizadorNombre}`)
  console.log(`Parejas nuevas:         ${parejasCreadas} (total en etapa: ${parejasActuales.length})`)
  if (catEscuelita) {
    const count = parejasActuales.filter((p) => p.etapaCategoriaId === catEscuelita.id).length
    console.log(`  - ${catEscuelita.categoriaNombre} (4G): ${count} parejas`)
  }
  if (catCompetencia) {
    const count = parejasActuales.filter((p) => p.etapaCategoriaId === catCompetencia.id).length
    console.log(`  - ${catCompetencia.categoriaNombre} (6G): ${count} parejas`)
  }
  console.log(
    `Sede planillero:        ${sedePrincipal.nombreComplejo}${jornadaSabadoCreada ? ' (+ jornada sábado)' : ''}${jornadaDomingoCreada ? ' (+ jornada domingo)' : ''}`,
  )
  console.log(`URL Planillero:         ${WEB_URL}/planillero/${sedePrincipal.id}`)
  if (pinGenerado) {
    console.log(`PIN Planillero (único): ${pinGenerado}`)
  } else {
    console.log('PIN Planillero:         (sede ya existente — usá "Rotar PIN" en el panel si no lo tenés)')
  }

  console.log('\nCredenciales de profesores (password para nuevos: ' + PROFE_PASSWORD + '):')
  for (const item of credencialesProfes) {
    console.log(`  • ${item.escuelita.padEnd(15)} | ${item.nombre.padEnd(20)} | ${item.email} [${item.estado}]`)
  }
  console.log('======================================================\n')
}

main().catch((err) => {
  console.error('\n[ERROR SEED]', err.message)
  process.exit(1)
})
