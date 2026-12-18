/* =========================================================
   JORNADA DE RECONOCIMIENTO LABORAL 2026
   Validaciones, UX del formulario e integración Google Forms
   ========================================================= */

(() => {
  'use strict';

  /**
   * 1. CATÁLOGO OFICIAL DE DEPARTAMENTOS (EDITABLE)
   * Cargar el listado oficial antes de habilitar el registro al personal.
   */
  const DEPARTAMENTOS_OFICIALES = [
    // Ejemplo (reemplazar por catálogo oficial):
    // 'Dirección Específica de Urbanismo',
  ];

  /**
   * 2. CONFIGURACIÓN DE INTEGRACIÓN (ETAPA 5)
   * Borrador por verificar: confirma que cada entry coincida con su columna
   * en la hoja de respuestas vinculada al formulario.
   */
  const INTEGRACION_CONFIG = {
    modo: 'google-forms', // 'google-forms' | 'apps-script'
    formResponseUrl:
      'https://docs.google.com/forms/d/e/1FAIpQLSeCD9QehKm6lS7sqsWFutUPCuAfYX_bEy5J0fviCigCkTlClw/formResponse',
    appsScriptUrl: '',
    entries: {
      nombre: 'entry.536229035',
      cedula: 'entry.1269123314',
      celular: 'entry.200168827',
      departamento: 'entry.1059058673',
      cargo: 'entry.292699605',
    },
    timeoutMs: 12000,
  };

  // Referencias del DOM
  const form = document.getElementById('registro-form');
  const confirmacionPanel = document.getElementById('confirmacion-estado');
  const btnEnviar = document.getElementById('btn-enviar');
  const btnNuevoRegistro = document.getElementById('btn-nuevo-registro');
  const formStatus = document.getElementById('form-status');

  const campos = {
    nombre: document.getElementById('nombre'),
    cedula: document.getElementById('cedula'),
    celular: document.getElementById('celular'),
    departamento: document.getElementById('departamento'),
    cargo: document.getElementById('cargo'),
  };

  const errores = {
    nombre: document.getElementById('error-nombre'),
    cedula: document.getElementById('error-cedula'),
    celular: document.getElementById('error-celular'),
    departamento: document.getElementById('error-departamento'),
    cargo: document.getElementById('error-cargo'),
  };

  let envioEnCurso = false;

  /**
   * Puebla el <select> de departamentos sin duplicar opciones.
   */
  function poblarDepartamentos() {
    if (!campos.departamento || !Array.isArray(DEPARTAMENTOS_OFICIALES)) return;

    const fragment = document.createDocumentFragment();
    DEPARTAMENTOS_OFICIALES.forEach((depto) => {
      const limpio = String(depto).trim();
      if (!limpio) return;
      const option = document.createElement('option');
      option.value = limpio;
      option.textContent = limpio;
      fragment.appendChild(option);
    });
    campos.departamento.appendChild(fragment);
  }

  /**
   * Formato automático para cédula nicaragüense: 000-000000-0000X
   */
  function formatearCedula(valor) {
    const limpio = valor.toUpperCase().replace(/[^0-9A-Z]/g, '');
    const digitos = limpio.slice(0, 13).replace(/[^0-9]/g, '');
    const letraMatch = limpio.slice(13).match(/[A-Z]/);
    const letra = letraMatch ? letraMatch[0] : '';

    let out = digitos.slice(0, 3);
    if (digitos.length > 3) out += '-' + digitos.slice(3, 9);
    if (digitos.length > 9) out += '-' + digitos.slice(9, 13);
    if (digitos.length === 13 && letra) out += letra;
    return out;
  }

  /**
   * Formato automático para celular de Nicaragua: 8 dígitos (0000-0000)
   */
  function formatearCelular(valor) {
    const digitos = valor.replace(/\D/g, '').slice(0, 8);
    if (digitos.length > 4) {
      return `${digitos.slice(0, 4)}-${digitos.slice(4)}`;
    }
    return digitos;
  }

  function establecerEstadoCampo(nombreCampo, mensajeError) {
    const input = campos[nombreCampo];
    const errorEl = errores[nombreCampo];
    if (!input || !errorEl) return;

    if (mensajeError) {
      input.classList.add('is-invalid');
      input.classList.remove('is-valid');
      input.setAttribute('aria-invalid', 'true');
      errorEl.textContent = mensajeError;
    } else {
      input.classList.remove('is-invalid');
      input.classList.add('is-valid');
      input.setAttribute('aria-invalid', 'false');
      errorEl.textContent = '';
    }
  }

  function validarCampo(nombreCampo) {
    const input = campos[nombreCampo];
    if (!input) return false;

    const valor = input.value.trim();

    switch (nombreCampo) {
      case 'nombre': {
        if (!valor) {
          establecerEstadoCampo('nombre', 'Ingresa tu nombre completo.');
          return false;
        }
        const partes = valor.split(/\s+/).filter(Boolean);
        if (partes.length < 2 || valor.length < 5) {
          establecerEstadoCampo('nombre', 'Escribe al menos nombre y apellido.');
          return false;
        }
        establecerEstadoCampo('nombre', '');
        return true;
      }

      case 'cedula': {
        const normalizada = valor.toUpperCase();
        const regexCedula = /^\d{3}-\d{6}-\d{4}[A-Z]$/;
        if (!normalizada) {
          establecerEstadoCampo('cedula', 'La cédula de identidad es obligatoria.');
          return false;
        }
        if (!regexCedula.test(normalizada)) {
          establecerEstadoCampo('cedula', 'Usa el formato 000-000000-0000X (ej. 001-010190-0001A).');
          return false;
        }
        establecerEstadoCampo('cedula', '');
        return true;
      }

      case 'celular': {
        const digitos = valor.replace(/\D/g, '');
        const regexCelular = /^[578]\d{7}$/;
        if (!digitos) {
          establecerEstadoCampo('celular', 'El número de celular es obligatorio.');
          return false;
        }
        if (!regexCelular.test(digitos)) {
          establecerEstadoCampo('celular', 'Ingresa un celular válido de Nicaragua de 8 dígitos.');
          return false;
        }
        establecerEstadoCampo('celular', '');
        return true;
      }

      case 'departamento': {
        if (!valor) {
          establecerEstadoCampo('departamento', 'Selecciona tu departamento.');
          return false;
        }
        establecerEstadoCampo('departamento', '');
        return true;
      }

      case 'cargo': {
        if (!valor || valor.length < 2) {
          establecerEstadoCampo('cargo', 'Ingresa el cargo que desempeñas.');
          return false;
        }
        establecerEstadoCampo('cargo', '');
        return true;
      }

      default:
        return false;
    }
  }

  function validarFormulario() {
    const orden = ['nombre', 'cedula', 'celular', 'departamento', 'cargo'];
    let primerInvalido = null;
    let todoValido = true;

    orden.forEach((campo) => {
      const valido = validarCampo(campo);
      if (!valido) {
        todoValido = false;
        if (!primerInvalido) primerInvalido = campos[campo];
      }
    });

    if (primerInvalido) {
      primerInvalido.focus();
    }
    return todoValido;
  }

  function mostrarEstadoGeneral(mensaje) {
    if (!formStatus) return;
    formStatus.textContent = mensaje;
    formStatus.classList.add('is-error');
    formStatus.hidden = false;
  }

  function ocultarEstadoGeneral() {
    if (!formStatus) return;
    formStatus.textContent = '';
    formStatus.classList.remove('is-error');
    formStatus.hidden = true;
  }

  function setCargando(cargando) {
    envioEnCurso = cargando;
    if (!btnEnviar) return;

    btnEnviar.disabled = cargando;
    btnEnviar.classList.toggle('is-loading', cargando);
    const label = btnEnviar.querySelector('.btn-label');
    if (label) {
      label.textContent = cargando ? 'Enviando registro...' : 'Confirmar registro';
    }
  }

  function integracionConfigurada() {
    const entriesOk = Object.values(INTEGRACION_CONFIG.entries).every(
      (entry) => typeof entry === 'string' && /^entry\.\d+$/.test(entry.trim())
    );

    if (INTEGRACION_CONFIG.modo === 'apps-script') {
      return Boolean(INTEGRACION_CONFIG.appsScriptUrl.trim()) && entriesOk;
    }
    return Boolean(INTEGRACION_CONFIG.formResponseUrl.trim()) && entriesOk;
  }

  /**
   * Envío directo a Google Forms vía fetch no-cors con timeout.
   * Limitación: no permite leer el código HTTP de respuesta; verifica la fila
   * en la hoja vinculada durante las pruebas.
   */
  async function enviarAGoogleForms(payload) {
    const params = new URLSearchParams();
    params.append(INTEGRACION_CONFIG.entries.nombre, payload.nombre);
    params.append(INTEGRACION_CONFIG.entries.cedula, payload.cedula);
    params.append(INTEGRACION_CONFIG.entries.celular, payload.celular);
    params.append(INTEGRACION_CONFIG.entries.departamento, payload.departamento);
    params.append(INTEGRACION_CONFIG.entries.cargo, payload.cargo);

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), INTEGRACION_CONFIG.timeoutMs);

    try {
      await fetch(INTEGRACION_CONFIG.formResponseUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        },
        body: params.toString(),
        signal: controller.signal,
      });
      return { ok: true };
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function enviarAAppsScript(payload) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), INTEGRACION_CONFIG.timeoutMs);

    try {
      const response = await fetch(INTEGRACION_CONFIG.appsScriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      if (!response.ok) return { ok: false };
      const data = await response.json().catch(() => ({}));
      return { ok: Boolean(data.ok ?? true) };
    } finally {
      window.clearTimeout(timer);
    }
  }

  function mostrarConfirmacion() {
    if (form) form.hidden = true;
    if (confirmacionPanel) {
      confirmacionPanel.hidden = false;
      confirmacionPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function reiniciarFormulario() {
    if (!form) return;
    form.reset();
    ocultarEstadoGeneral();
    Object.keys(campos).forEach((key) => {
      campos[key].classList.remove('is-invalid', 'is-valid');
      campos[key].removeAttribute('aria-invalid');
      if (errores[key]) errores[key].textContent = '';
    });
    if (confirmacionPanel) confirmacionPanel.hidden = true;
    form.hidden = false;
    campos.nombre?.focus();
  }

  // Eventos de formato y validación en tiempo real
  campos.cedula?.addEventListener('input', (e) => {
    e.target.value = formatearCedula(e.target.value);
    if (e.target.classList.contains('is-invalid')) validarCampo('cedula');
  });

  campos.celular?.addEventListener('input', (e) => {
    e.target.value = formatearCelular(e.target.value);
    if (e.target.classList.contains('is-invalid')) validarCampo('celular');
  });

  Object.keys(campos).forEach((key) => {
    const el = campos[key];
    if (!el) return;
    el.addEventListener('blur', () => validarCampo(key));
    if (key === 'departamento') {
      el.addEventListener('change', () => validarCampo('departamento'));
    }
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (envioEnCurso) return;

    ocultarEstadoGeneral();
    if (!validarFormulario()) return;

    if (!integracionConfigurada()) {
      mostrarEstadoGeneral(
        'La conexión de registro aún no está configurada. Completa los identificadores antes de enviar.'
      );
      return;
    }

    const payload = {
      nombre: campos.nombre.value.trim(),
      cedula: campos.cedula.value.trim().toUpperCase(),
      celular: campos.celular.value.trim(),
      departamento: campos.departamento.value.trim(),
      cargo: campos.cargo.value.trim(),
    };

    setCargando(true);

    try {
      const resultado =
        INTEGRACION_CONFIG.modo === 'apps-script'
          ? await enviarAAppsScript(payload)
          : await enviarAGoogleForms(payload);

      if (!resultado.ok) {
        mostrarEstadoGeneral('No se pudo completar el registro. Intenta nuevamente en unos momentos.');
        return;
      }

      form.reset();
      mostrarConfirmacion();
    } catch (_err) {
      mostrarEstadoGeneral('No se pudo completar el registro. Verifica tu conexión e inténtalo de nuevo.');
    } finally {
      setCargando(false);
    }
  });

  btnNuevoRegistro?.addEventListener('click', reiniciarFormulario);

  // Inicialización
  poblarDepartamentos();
})();
