/* =========================================================================
   BLOQUE 1: CONSTANTE BASE Y PERSISTENCIA EN LOCALSTORAGE
   -------------------------------------------------------------------------
   - JSON.parse() convierte texto guardado en localStorage a un objeto JS.
   - JSON.stringify() convierte nuestro objeto JS a texto para guardarlo.
   ========================================================================= */
const PRESUPUESTO_DIARIO = 1440; // Regla 1: 24 horas x 60 minutos = 1.440 min

let estado = JSON.parse(localStorage.getItem('chronos_datos')) || {
  perfil: {
    nombre: 'Usuario',
    rol: 'Estudiante / Profesional',
    objetivo: 'Optimizar mis 1.440 minutos diarios'
  },
  compromisos: [
    { id: 1, nombre: 'Sueño y descanso (8h)', minutos: 480 }
  ],
  prioridades: [
    { id: 1, nombre: 'Proyecto Académico / Laboral', meta: 360, activa: true },
    { id: 2, nombre: 'Salud y Actividad Física', meta: 180, activa: true }
  ],
  actividades: []
};

// Guarda cualquier cambio en el navegador y vuelve a dibujar la pantalla
function guardarEstado() {
  localStorage.setItem('chronos_datos', JSON.stringify(estado));
  renderizarTodo();
}

// Muestra mensajes visuales de error o éxito debajo de los formularios
function mostrarAlerta(idElemento, mensaje, tipo = 'error') {
  const el = document.getElementById(idElemento);
  el.textContent = mensaje;
  el.className = `alerta ${tipo}`;
}

function ocultarAlerta(idElemento) {
  document.getElementById(idElemento).className = 'alerta oculta';
}

/* =========================================================================
   BLOQUE 2: NAVEGACIÓN LATERAL Y MODAL DE PERFIL
   -------------------------------------------------------------------------
   - dataset.vista lee el atributo HTML "data-vista" del botón pulsado.
   - classList.toggle() agrega o quita una clase CSS dinámicamente.
   ========================================================================= */
document.querySelectorAll('.nav-item').forEach((boton) => {
  boton.addEventListener('click', () => {
    // Quitamos la clase activa de todos los botones y secciones
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.vista').forEach((v) => v.classList.remove('activa'));

    // Activamos el botón seleccionado y su sección correspondiente
    boton.classList.add('active');
    document.getElementById(boton.dataset.vista).classList.add('activa');
    document.getElementById('tituloVista').textContent = boton.textContent;

    // En móvil, cerramos el menú lateral automáticamente al elegir opción
    document.getElementById('sidebar').classList.remove('abierto');
  });
});

// Botón hamburguesa para dispositivos móviles
document.getElementById('btnMenuMovil').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('abierto');
});

// Abrir y cerrar ventana modal del Perfil desde la barra superior
const modalPerfil = document.getElementById('modalPerfil');

document.getElementById('btnAbrirPerfil').addEventListener('click', () => {
  document.getElementById('perfilNombre').value = estado.perfil.nombre;
  document.getElementById('perfilRol').value = estado.perfil.rol;
  document.getElementById('perfilObjetivo').value = estado.perfil.objetivo;
  modalPerfil.classList.remove('oculto');
});

document.getElementById('btnCerrarPerfil').addEventListener('click', () => {
  modalPerfil.classList.add('oculto');
});

document.getElementById('formPerfil').addEventListener('submit', (e) => {
  e.preventDefault();
  estado.perfil.nombre = document.getElementById('perfilNombre').value.trim() || 'Usuario';
  estado.perfil.rol = document.getElementById('perfilRol').value.trim();
  estado.perfil.objetivo = document.getElementById('perfilObjetivo').value.trim();
  modalPerfil.classList.add('oculto');
  guardarEstado();
});

/* =========================================================================
   BLOQUE 3: MÓDULO 1 - CÁLCULO DINÁMICO DE 1.440 MINUTOS
   -------------------------------------------------------------------------
   - .reduce((acumulador, item) => ..., 0): recorre el arreglo sumando todos
     los minutos de los compromisos en un único número total.
   ========================================================================= */
document.getElementById('formCompromiso').addEventListener('submit', (e) => {
  e.preventDefault();
  ocultarAlerta('alertaPresupuesto');

  const nombre = document.getElementById('compNombre').value.trim();
  const minutos = Number(document.getElementById('compMinutos').value);
  const totalActual = estado.compromisos.reduce((suma, c) => suma + c.minutos, 0);

  if (!nombre || minutos <= 0) {
    return mostrarAlerta('alertaPresupuesto', 'Ingresa un nombre válido y minutos mayores a cero.');
  }

  // Validación: no se puede descontar más de los 1.440 minutos del día
  if (totalActual + minutos > PRESUPUESTO_DIARIO) {
    return mostrarAlerta('alertaPresupuesto', 'Error: superas el límite de 1.440 minutos diarios.');
  }

  // Date.now() genera un número único (milisegundos actuales) para usar como ID
  estado.compromisos.push({ id: Date.now(), nombre, minutos });
  e.target.reset();
  guardarEstado();
});

function eliminarCompromiso(id) {
  // .filter() crea un nuevo arreglo excluyendo el compromiso con ese ID
  estado.compromisos = estado.compromisos.filter((c) => c.id !== id);
  guardarEstado();
}

/* =========================================================================
   BLOQUE 4: MÓDULO 2 - PRIORIDADES SEMANALES (ENTRE 2 Y 4 ACTIVAS)
   -------------------------------------------------------------------------
   - Regla de negocio: bloquea activar una 5ª prioridad o bajar de 2 activas.
   ========================================================================= */
document.getElementById('formPrioridad').addEventListener('submit', (e) => {
  e.preventDefault();
  ocultarAlerta('alertaPrioridades');

  const activas = estado.prioridades.filter((p) => p.activa).length;

  if (activas >= 4) {
    return mostrarAlerta('alertaPrioridades', 'Límite alcanzado: solo puedes mantener máximo 4 prioridades activas.');
  }

  const nombre = document.getElementById('prioNombre').value.trim();
  const meta = Number(document.getElementById('prioMetaMin').value);

  estado.prioridades.push({ id: Date.now(), nombre, meta, activa: true });
  e.target.reset();
  guardarEstado();
});

function alternarPrioridad(id) {
  ocultarAlerta('alertaPrioridades');
  const prio = estado.prioridades.find((p) => p.id === id);
  const activas = estado.prioridades.filter((p) => p.activa).length;

  if (!prio.activa && activas >= 4) {
    return mostrarAlerta('alertaPrioridades', 'Ya tienes 4 prioridades activas. Pausa una primero.');
  }
  if (prio.activa && activas <= 2) {
    return mostrarAlerta('alertaPrioridades', 'Debes mantener mínimo 2 prioridades activas.');
  }

  prio.activa = !prio.activa;
  guardarEstado();
}

/* =========================================================================
   BLOQUE 5: MÓDULO 3 - PLANIFICADOR Y DETECCIÓN DE CRUCES HORARIOS
   -------------------------------------------------------------------------
   - horaAMinutos(): convierte "08:30" en 510 minutos para comparar rangos.
   - .some(): devuelve true si al menos una actividad existente se cruza.
   ========================================================================= */
function horaAMinutos(horaTexto) {
  // .split(':') divide "08:30" en ["08", "30"] y .map(Number) los vuelve números
  const [horas, minutos] = horaTexto.split(':').map(Number);
  return horas * 60 + minutos;
}

document.getElementById('formActividad').addEventListener('submit', (e) => {
  e.preventDefault();
  ocultarAlerta('alertaActividad');

  const nombre = document.getElementById('actNombre').value.trim();
  const fecha = document.getElementById('actFecha').value;
  const inicio = document.getElementById('actInicio').value;
  const fin = document.getElementById('actFin').value;
  const categoria = document.getElementById('actCategoria').value;
  const prioridadId = document.getElementById('actPrioridad').value;

  // Regla 2: Verificar campos obligatorios
  if (!nombre || !fecha || !inicio || !fin || !categoria) {
    return mostrarAlerta('alertaActividad', 'Completa todos los campos obligatorios.');
  }

  const minInicio = horaAMinutos(inicio);
  const minFin = horaAMinutos(fin);
  const duracion = minFin - minInicio;

  // Regla 3: Hora final estrictamente mayor a la inicial
  if (duracion <= 0) {
    return mostrarAlerta('alertaActividad', 'La hora final debe ser posterior a la hora inicial.');
  }

  // Regla 5: Algoritmo de detección de colisiones en la misma fecha
  const hayColision = estado.actividades.some((act) => {
    if (act.fecha !== fecha) return false;
    const actIni = horaAMinutos(act.inicio);
    const actFin = horaAMinutos(act.fin);
    // Hay cruce si el nuevo bloque empieza antes de que termine el existente
    // y termina después de que empiece el existente
    return minInicio < actFin && minFin > actIni;
  });

  if (hayColision) {
    return mostrarAlerta('alertaActividad', 'Cruce de horario detectado: ya existe un bloque en ese rango.');
  }

  estado.actividades.push({
    id: Date.now(),
    nombre,
    fecha,
    inicio,
    fin,
    duracion,
    categoria,
    prioridadId: prioridadId ? Number(prioridadId) : null,
    decision: 'Mantener',
    metaReduccion: null
  });

  e.target.reset();
  guardarEstado();
  mostrarAlerta('alertaActividad', 'Bloque agendado correctamente.', 'ok');
});

function eliminarActividad(id) {
  estado.actividades = estado.actividades.filter((a) => a.id !== id);
  guardarEstado();
}

document.getElementById('filtroCategoria').addEventListener('change', renderizarTodo);

/* =========================================================================
   BLOQUE 6: MÓDULO 4 - AUDITORÍA Y META DE REDUCCIÓN OBLIGATORIA
   -------------------------------------------------------------------------
   - Regla 6: Si el usuario elige "Reducir", habilita y exige la nueva meta.
   ========================================================================= */
function cambiarDecision(id, selectEl) {
  const inputMeta = document.getElementById(`meta-${id}`);
  inputMeta.disabled = selectEl.value !== 'Reducir';
  if (selectEl.value !== 'Reducir') {
    inputMeta.value = '';
  }
}

function guardarAuditoria(id) {
  ocultarAlerta('alertaAuditoria');
  const decision = document.getElementById(`dec-${id}`).value;
  const nuevaMeta = Number(document.getElementById(`meta-${id}`).value);
  const actividad = estado.actividades.find((a) => a.id === id);

  if (decision === 'Reducir' && (!nuevaMeta || nuevaMeta <= 0 || nuevaMeta >= actividad.duracion)) {
    return mostrarAlerta('alertaAuditoria', 'Para "Reducir", ingresa una meta válida menor al tiempo actual.');
  }

  actividad.decision = decision;
  actividad.metaReduccion = decision === 'Reducir' ? nuevaMeta : null;
  guardarEstado();
  mostrarAlerta('alertaAuditoria', `Auditoría actualizada para "${actividad.nombre}".`, 'ok');
}

/* =========================================================================
   BLOQUE 7: RENDERIZADO DINÁMICO EN EL DOM
   -------------------------------------------------------------------------
   - .map().join('') transforma cada arreglo de datos en filas HTML <tr>
     sin dejar comas sueltas entre elementos.
   ========================================================================= */
function renderizarTodo() {
  // 1. Actualizar cabecera y avatar de perfil
  const nombre = estado.perfil.nombre || 'Usuario';
  document.getElementById('headerNombreUsuario').textContent = nombre;
  document.getElementById('avatarIniciales').textContent = nombre.charAt(0).toUpperCase();

  // 2. Actualizar KPIs de 1.440 minutos
  const totalComp = estado.compromisos.reduce((suma, c) => suma + c.minutos, 0);
  const disponibles = PRESUPUESTO_DIARIO - totalComp;

  document.getElementById('kpiCompromisos').textContent = `${totalComp} min`;
  document.getElementById('kpiDisponibles').textContent = `${disponibles} min`;
  document.getElementById('headerDisponibles').textContent = `${disponibles} min`;

  // 3. Tabla de compromisos fijos
  document.getElementById('listaCompromisos').innerHTML = estado.compromisos.map((c) => `
    <tr>
      <td>${c.nombre}</td>
      <td>${c.minutos} min</td>
      <td><button class="btn-peligro" onclick="eliminarCompromiso(${c.id})">Quitar</button></td>
    </tr>
  `).join('');

  // 4. Tabla de prioridades semanales
  document.getElementById('listaPrioridades').innerHTML = estado.prioridades.map((p) => `
    <tr>
      <td>${p.nombre}</td>
      <td>${p.meta} min</td>
      <td>${p.activa ? 'Activa' : 'Pausada'}</td>
      <td><button class="btn-sec" onclick="alternarPrioridad(${p.id})">${p.activa ? 'Pausar' : 'Activar'}</button></td>
    </tr>
  `).join('');

  // 5. Llenar selector de prioridades activas en el Planificador
  const activas = estado.prioridades.filter((p) => p.activa);
  document.getElementById('actPrioridad').innerHTML =
    '<option value="">Sin prioridad asociada</option>' +
    activas.map((p) => `<option value="${p.id}">${p.nombre}</option>`).join('');

  // 6. Tabla de bloques del Planificador (aplicando filtro por categoría)
  const catFiltro = document.getElementById('filtroCategoria').value;
  const visibles = catFiltro
    ? estado.actividades.filter((a) => a.categoria === catFiltro)
    : estado.actividades;

  document.getElementById('listaActividades').innerHTML = visibles.map((a) => {
    const prio = estado.prioridades.find((p) => p.id === a.prioridadId);
    return `
      <tr>
        <td>${a.fecha}</td>
        <td>${a.inicio} - ${a.fin}</td>
        <td>${a.duracion} min</td>
        <td>${a.nombre}</td>
        <td>${a.categoria}</td>
        <td>${prio ? prio.nombre : '-'}</td>
        <td><button class="btn-peligro" onclick="eliminarActividad(${a.id})">Eliminar</button></td>
      </tr>
    `;
  }).join('');

  // 7. Barras de distribución por categoría en Auditoría
  const categorias = ['Estudio', 'Trabajo', 'Salud y Deporte', 'Familia y Hogar', 'Ocio / Distracción'];
  const totalInvertido = estado.actividades.reduce((suma, a) => suma + a.duracion, 0) || 1;

  document.getElementById('resumenCategorias').innerHTML = categorias.map((cat) => {
    const minCat = estado.actividades
      .filter((a) => a.categoria === cat)
      .reduce((suma, a) => suma + a.duracion, 0);
    const porcentaje = Math.round((minCat / totalInvertido) * 100);

    return `
      <div class="barra-item">
        <span><strong>${cat}</strong> <em>${minCat} min (${porcentaje}%)</em></span>
        <div class="barra-fondo"><div class="barra-relleno" style="width:${porcentaje}%"></div></div>
      </div>
    `;
  }).join('');

  // 8. Tabla de evaluación de Auditoría
  document.getElementById('listaAuditoria').innerHTML = estado.actividades.map((a) => `
    <tr>
      <td>${a.nombre}</td>
      <td>${a.duracion} min</td>
      <td>
        <select id="dec-${a.id}" onchange="cambiarDecision(${a.id}, this)">
          <option value="Mantener" ${a.decision === 'Mantener' ? 'selected' : ''}>Mantener</option>
          <option value="Reducir" ${a.decision === 'Reducir' ? 'selected' : ''}>Reducir</option>
          <option value="Eliminar" ${a.decision === 'Eliminar' ? 'selected' : ''}>Eliminar</option>
        </select>
      </td>
      <td>
        <input type="number" id="meta-${a.id}" value="${a.metaReduccion || ''}" placeholder="Nueva meta" min="1" ${a.decision !== 'Reducir' ? 'disabled' : ''}>
      </td>
      <td><button class="btn-sec" onclick="guardarAuditoria(${a.id})">Aplicar</button></td>
    </tr>
  `).join('');

  // 9. Tabla comparativa de Revisión Semanal (Planeado vs Ejecutado)
  document.getElementById('listaRevision').innerHTML = activas.map((p) => {
    const ejecutado = estado.actividades
      .filter((a) => a.prioridadId === p.id && a.decision !== 'Eliminar')
      .reduce((suma, a) => suma + a.duracion, 0);
    const cumplimiento = Math.round((ejecutado / p.meta) * 100);

    return `
      <tr>
        <td>${p.nombre}</td>
        <td>${p.meta} min</td>
        <td>${ejecutado} min</td>
        <td><strong>${cumplimiento}%</strong></td>
      </tr>
    `;
  }).join('');
}

// Ejecutamos el pintado inicial apenas carga la página
renderizarTodo();