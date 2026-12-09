import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function Gestor() {
  const [lista, setLista] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [form, setForm] = useState({
    _id: null,
    servicio: '',
    usuario: '',
    contrasena: '',
    notas: '',
    categoria: 'General'
  });
  const [longitud, setLongitud] = useState(16);
  const [mostrarPassForm, setMostrarPassForm] = useState(false);
  const [visibilidad, setVisibilidad] = useState({});
  const [copiadoId, setCopiadoId] = useState(null);
  const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
  const [cargando, setCargando] = useState(false);
  
  // Estado para modal de perfil y seguridad
  const [mostrarModalPerfil, setMostrarModalPerfil] = useState(false);
  const [perfil, setPerfil] = useState(null);
  const [salud, setSalud] = useState(null);
  const [filtraciones, setFiltraciones] = useState(null);
  const [revisandoFiltraciones, setRevisandoFiltraciones] = useState(false);
  
  // Estados para cambio de contraseña maestra
  const [passActual, setPassActual] = useState('');
  const [passNueva, setPassNueva] = useState('');
  
  // Estados para 2FA
  const [qr2FA, setQr2FA] = useState(null);
  const [secretoTemporal2FA, setSecretoTemporal2FA] = useState('');
  const [token2FAInput, setToken2FAInput] = useState('');

  const navigate = useNavigate();
  const usuarioSesion = JSON.parse(localStorage.getItem('passgest_usuario') || '{}');

  useEffect(() => {
    cargarDatos();
    cargarSalud();

    // Sincronización en tiempo real mediante Server-Sent Events (SSE)
    const token = localStorage.getItem('passgest_token');
    let sse = null;

    if (token) {
      const apiBase = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';
      sse = new EventSource(`${apiBase}/sync/stream?token=${token}`);

      sse.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          if (data.accion) {
            // Actualización instantánea automática en segundo plano
            cargarDatos();
            cargarSalud();
          }
        } catch (_) {}
      };
    }

    return () => {
      if (sse) sse.close();
    };
  }, []);

  const mostrarAlerta = (texto, tipo = 'success') => {
    setMensaje({ texto, tipo });
    setTimeout(() => setMensaje({ texto: '', tipo: '' }), 4000);
  };

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const res = await api.get('/passwords');
      if (res.data.ok) {
        setLista(res.data.datos || []);
      }
    } catch (err) {
      mostrarAlerta('No se pudieron cargar las contraseñas', 'error');
    } finally {
      setCargando(false);
    }
  };

  const cargarSalud = async () => {
    try {
      const res = await api.get('/passwords/salud');
      if (res.data.ok) setSalud(res.data);
    } catch (_) {}
  };

  const revisarFiltraciones = async () => {
    setRevisandoFiltraciones(true);
    try {
      const res = await api.get('/passwords/filtraciones');
      if (res.data.ok) {
        setFiltraciones(res.data);
        if (res.data.totalFiltradas > 0) {
          mostrarAlerta(
            `⚠️ Se detectaron ${res.data.totalFiltradas} contraseñas expuestas en filtraciones públicas`,
            'error'
          );
        } else {
          mostrarAlerta('✅ Ninguna de tus contraseñas aparece en filtraciones conocidas (HIBP)');
        }
      }
    } catch (err) {
      mostrarAlerta(err.response?.data?.error || 'Error al consultar filtraciones públicas', 'error');
    } finally {
      setRevisandoFiltraciones(false);
    }
  };

  const abrirPerfil = async () => {
    setMostrarModalPerfil(true);
    try {
      const res = await api.get('/auth/perfil');
      if (res.data.ok) setPerfil(res.data.usuario);
      cargarSalud();
    } catch (_) {}
  };

  const cambiarPassMaestra = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/auth/cambiar-contrasena', {
        contrasenaActual: passActual,
        contrasenaNueva: passNueva
      });
      if (res.data.ok) {
        mostrarAlerta('✅ Contraseña maestra actualizada');
        setPassActual('');
        setPassNueva('');
      }
    } catch (err) {
      mostrarAlerta(err.response?.data?.error || 'Error al cambiar contraseña', 'error');
    }
  };

  const iniciarConfiguracion2FA = async () => {
    try {
      const res = await api.post('/auth/2fa/generar');
      if (res.data.ok) {
        setQr2FA(res.data.qrDataUrl);
        setSecretoTemporal2FA(res.data.secretoTemporal);
      }
    } catch (err) {
      mostrarAlerta('Error al generar código 2FA', 'error');
    }
  };

  const confirmarActivacion2FA = async () => {
    try {
      const res = await api.post('/auth/2fa/activar', {
        token2FA: token2FAInput,
        secretoTemporal: secretoTemporal2FA
      });
      if (res.data.ok) {
        mostrarAlerta('✅ 2FA Activado exitosamente');
        setQr2FA(null);
        setSecretoTemporal2FA('');
        setToken2FAInput('');
        setPerfil((prev) => ({ ...prev, mfaHabilitado: true }));
      }
    } catch (err) {
      mostrarAlerta(err.response?.data?.error || 'Código 2FA incorrecto', 'error');
    }
  };

  const desactivar2FA = async () => {
    const pass = prompt('Ingresa tu contraseña maestra para desactivar 2FA:');
    if (!pass) return;
    try {
      const res = await api.post('/auth/2fa/desactivar', { contrasena: pass });
      if (res.data.ok) {
        mostrarAlerta('2FA Desactivado');
        setPerfil((prev) => ({ ...prev, mfaHabilitado: false }));
      }
    } catch (err) {
      mostrarAlerta(err.response?.data?.error || 'Error al desactivar', 'error');
    }
  };

  const archivoRespaldoRef = useRef(null);

  const descargarRespaldo = async () => {
    try {
      const res = await api.get('/passwords/respaldo/exportar');
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `passgest_backup_${(usuarioSesion.correo || 'cuenta').replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      window.URL.revokeObjectURL(url);
      mostrarAlerta('📥 Respaldo de cuenta descargado exitosamente');
    } catch (err) {
      mostrarAlerta('Error al descargar respaldo de la cuenta', 'error');
    }
  };

  const importarRespaldo = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evento) => {
      try {
        const contenido = JSON.parse(evento.target.result);
        const boveda = contenido.boveda || (Array.isArray(contenido) ? contenido : null);
        if (!boveda || !Array.isArray(boveda)) {
          mostrarAlerta('El archivo no tiene un formato de respaldo válido de PassGest', 'error');
          return;
        }

        const confirmacion = window.confirm(
          `¿Deseas restaurar e importar ${boveda.length} contraseñas a tu cuenta?`
        );
        if (!confirmacion) return;

        const res = await api.post('/passwords/respaldo/importar', { boveda });
        if (res.data.ok) {
          mostrarAlerta(`✅ ${res.data.mensaje}`);
          cargarDatos();
          cargarSalud();
        }
      } catch (err) {
        mostrarAlerta('Error al leer o procesar el archivo JSON de respaldo', 'error');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const generar = async () => {
    try {
      const res = await api.post('/passwords/generar', { longitud });
      if (res.data.ok) {
        setForm((prev) => ({ ...prev, contrasena: res.data.contrasena }));
        setMostrarPassForm(true);
        mostrarAlerta('Contraseña segura generada');
      }
    } catch (err) {}
  };

  const guardar = async (e) => {
    e.preventDefault();
    try {
      if (form._id) {
        await api.put(`/passwords/${form._id}`, form);
        mostrarAlerta('Contraseña actualizada correctamente');
      } else {
        await api.post('/passwords', form);
        mostrarAlerta('Contraseña guardada y cifrada con AES-256');
      }
      cancelarEdicion();
      cargarDatos();
      cargarSalud();
    } catch (err) {
      mostrarAlerta(err.response?.data?.error || 'Error al guardar', 'error');
    }
  };

  const editar = (item) => {
    setForm({
      _id: item._id,
      servicio: item.servicio,
      usuario: item.usuario,
      contrasena: item.contrasena,
      notas: item.notas || '',
      categoria: item.categoria || 'General'
    });
    setMostrarPassForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelarEdicion = () => {
    setForm({ _id: null, servicio: '', usuario: '', contrasena: '', notas: '', categoria: 'General' });
    setMostrarPassForm(false);
  };

  const borrar = async (id, servicio) => {
    if (!window.confirm(`¿Seguro que deseas eliminar la cuenta de "${servicio}"?`)) return;
    try {
      await api.delete(`/passwords/${id}`);
      mostrarAlerta(`Cuenta "${servicio}" eliminada`);
      cargarDatos();
      cargarSalud();
    } catch (err) {
      mostrarAlerta('No se pudo eliminar la contraseña', 'error');
    }
  };

  const copiarPortapapeles = (id, texto) => {
    navigator.clipboard.writeText(texto);
    setCopiadoId(id);
    setTimeout(() => setCopiadoId(null), 2500);
  };

  const toggleVerContrasena = (id) => {
    setVisibilidad((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const cerrarSesion = () => {
    localStorage.removeItem('passgest_token');
    localStorage.removeItem('passgest_usuario');
    navigate('/login');
  };

  const listaFiltrada = lista.filter((item) => {
    const termino = busqueda.toLowerCase();
    return (
      (item.servicio && item.servicio.toLowerCase().includes(termino)) ||
      (item.usuario && item.usuario.toLowerCase().includes(termino)) ||
      (item.categoria && item.categoria.toLowerCase().includes(termino))
    );
  });

  return (
    <div style={styles.contenedor}>
      {/* Barra superior */}
      <header style={styles.topBar}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h2 style={{ margin: 0, color: '#1e293b' }}>🔐 PassGest</h2>
            <span style={styles.badgeSync} title="Sincronización en tiempo real activa">⚡ En vivo</span>
          </div>
          <span style={{ fontSize: '13px', color: '#64748b' }}>
            Bóveda de <strong>{usuarioSesion.nombre || 'Usuario'}</strong> ({usuarioSesion.correo})
            {usuarioSesion.rol === 'admin' && <span style={styles.badgeAdmin}>Admin</span>}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={abrirPerfil} style={styles.btnPerfil}>
            ⚙️ Mi Cuenta & 2FA
          </button>
          <button onClick={cerrarSesion} style={styles.btnSalir}>
            Salir 🚪
          </button>
        </div>
      </header>

      {/* Widget de Salud de la Bóveda */}
      {salud && salud.total > 0 && (
        <div style={styles.widgetSalud}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontWeight: '600', color: '#1e293b' }}>
              🛡️ Seguridad de tu Bóveda: <strong>{salud.puntaje}%</strong>
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13, color: '#64748b' }}>
                {salud.fuertes} Fuertes • {salud.debiles} Débiles • {salud.reutilizadas} Repetidas
              </span>
              <button
                type="button"
                onClick={revisarFiltraciones}
                disabled={revisandoFiltraciones}
                style={styles.btnGenerar}
              >
                {revisandoFiltraciones ? '⏳ Consultando HIBP...' : '🔎 Verificar Filtraciones'}
              </button>
            </div>
          </div>
          <div style={styles.barraContenedor}>
            <div
              style={{
                ...styles.barraProgreso,
                width: `${salud.puntaje}%`,
                background: salud.puntaje > 80 ? '#10b981' : salud.puntaje > 50 ? '#f59e0b' : '#ef4444'
              }}
            />
          </div>
          {filtraciones && (
            <div style={{ marginTop: 10, fontSize: 13, color: filtraciones.totalFiltradas > 0 ? '#b91c1c' : '#15803d' }}>
              {filtraciones.totalFiltradas > 0 ? (
                <>
                  ⚠️ <strong>{filtraciones.totalFiltradas}</strong> cuenta(s) comprometida(s):{' '}
                  {filtraciones.detalles
                    .filter((d) => d.filtrada)
                    .map((d) => `${d.servicio} (${d.exposiciones.toLocaleString()} veces)`)
                    .join(', ')}
                </>
              ) : (
                <>✅ Auditoría HIBP completada ({filtraciones.totalAnalizadas} cuentas verificadas sin filtraciones).</>
              )}
            </div>
          )}
        </div>
      )}

      {mensaje.texto && (
        <div style={mensaje.tipo === 'error' ? styles.alertaError : styles.alertaExito}>
          {mensaje.texto}
        </div>
      )}

      {/* Formulario de Agregar / Editar */}
      <section style={styles.cardForm}>
        <h3 style={{ margin: '0 0 16px 0', color: '#334155' }}>
          {form._id ? '✏️ Editar Contraseña' : '➕ Guardar Nueva Cuenta'}
        </h3>
        <form onSubmit={guardar}>
          <div style={styles.grid2}>
            <input
              placeholder="Servicio o Sitio (ej: Netflix, GitHub)"
              value={form.servicio}
              onChange={(e) => setForm({ ...form, servicio: e.target.value })}
              required
              style={styles.input}
            />
            <input
              placeholder="Usuario o Correo"
              value={form.usuario}
              onChange={(e) => setForm({ ...form, usuario: e.target.value })}
              required
              style={styles.input}
            />
          </div>

          <div style={{ ...styles.grid2, marginTop: 12 }}>
            <div style={{ position: 'relative' }}>
              <input
                type={mostrarPassForm ? 'text' : 'password'}
                placeholder="Contraseña"
                value={form.contrasena}
                onChange={(e) => setForm({ ...form, contrasena: e.target.value })}
                required
                style={{ ...styles.input, paddingRight: 40 }}
              />
              <button
                type="button"
                onClick={() => setMostrarPassForm(!mostrarPassForm)}
                style={styles.btnOjo}
              >
                {mostrarPassForm ? '👁️' : '🙈'}
              </button>
            </div>

            <select
              value={form.categoria}
              onChange={(e) => setForm({ ...form, categoria: e.target.value })}
              style={styles.input}
            >
              <option value="General">General</option>
              <option value="Redes Sociales">Redes Sociales</option>
              <option value="Trabajo">Trabajo</option>
              <option value="Finanzas">Finanzas</option>
              <option value="Streaming">Streaming</option>
              <option value="Juegos">Juegos</option>
            </select>
          </div>

          <input
            placeholder="Notas adicionales (opcional)"
            value={form.notas}
            onChange={(e) => setForm({ ...form, notas: e.target.value })}
            style={{ ...styles.input, marginTop: 12 }}
          />

          <div style={styles.panelGenerador}>
            <span style={{ fontSize: 14, color: '#475569' }}>
              Longitud: <strong>{longitud}</strong>
            </span>
            <input
              type="range"
              min="8"
              max="32"
              value={longitud}
              onChange={(e) => setLongitud(Number(e.target.value))}
              style={{ width: 140 }}
            />
            <button type="button" onClick={generar} style={styles.btnGenerar}>
              ⚡ Generar Segura
            </button>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button type="submit" style={styles.btnGuardar}>
              {form._id ? 'Actualizar Cuenta' : 'Guardar y Cifrar Cuenta'}
            </button>
            {form._id && (
              <button type="button" onClick={cancelarEdicion} style={styles.btnCancelar}>
                Cancelar
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Listado */}
      <div style={styles.seccionLista}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ margin: 0, color: '#1e293b' }}>
            Mis Cuentas ({listaFiltrada.length})
          </h3>
          <input
            placeholder="🔍 Buscar servicio, usuario..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            style={{ ...styles.input, maxWidth: 260 }}
          />
        </div>

        {cargando ? (
          <p style={{ textAlign: 'center', color: '#64748b' }}>Cargando contraseñas seguras...</p>
        ) : listaFiltrada.length === 0 ? (
          <div style={styles.vacio}>
            <p style={{ fontSize: 40, margin: '0 0 10px 0' }}>📂</p>
            <p style={{ margin: 0 }}>
              {busqueda ? 'No se encontraron resultados' : 'Aún no tienes contraseñas guardadas.'}
            </p>
          </div>
        ) : (
          listaFiltrada.map((item) => (
            <div key={item._id} style={styles.tarjeta}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <strong style={{ fontSize: 17, color: '#0f172a' }}>{item.servicio}</strong>
                  <span style={styles.badgeCategoria}>{item.categoria || 'General'}</span>
                </div>
                <div style={{ fontSize: 14, color: '#475569', marginTop: 4 }}>
                  Usuario: <strong>{item.usuario}</strong>
                </div>
                <div style={{ fontSize: 14, color: '#334155', marginTop: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>Contraseña:</span>
                  <code style={styles.codigoPass}>
                    {visibilidad[item._id] ? item.contrasena : '••••••••••••'}
                  </code>
                  <button onClick={() => toggleVerContrasena(item._id)} style={styles.btnMini}>
                    {visibilidad[item._id] ? '🙈' : '👁️'}
                  </button>
                  <button onClick={() => copiarPortapapeles(item._id, item.contrasena)} style={styles.btnCopiar}>
                    {copiadoId === item._id ? '✅ Copiada' : '📋 Copiar'}
                  </button>
                </div>
              </div>

              <div style={styles.accionesTarjeta}>
                <button onClick={() => editar(item)} style={styles.btnEditar}>
                  ✏️ Editar
                </button>
                <button onClick={() => borrar(item._id, item.servicio)} style={styles.btnBorrar}>
                  🗑️
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* MODAL DE MI CUENTA, SEGURIDAD & 2FA */}
      {mostrarModalPerfil && (
        <div style={styles.overlayModal}>
          <div style={styles.modal}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, color: '#1e293b' }}>👤 Mi Cuenta & Seguridad</h3>
              <button onClick={() => { setMostrarModalPerfil(false); setQr2FA(null); }} style={styles.btnCerrarModal}>✕</button>
            </div>

            {perfil && (
              <div style={{ marginBottom: 20, padding: 14, background: '#f8fafc', borderRadius: 8 }}>
                <div><strong>Nombre:</strong> {perfil.nombre}</div>
                <div><strong>Correo:</strong> {perfil.correo}</div>
                <div><strong>Rol:</strong> {perfil.rol}</div>
                <div><strong>Total de Contraseñas:</strong> {perfil.totalContrasenas}</div>
              </div>
            )}

            {/* SECCIÓN 2FA */}
            <div style={{ marginBottom: 24, padding: 16, border: '1px solid #e2e8f0', borderRadius: 8 }}>
              <h4 style={{ margin: '0 0 10px 0', color: '#0f172a' }}>🛡️ Autenticación en Dos Pasos (2FA)</h4>
              <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 12px 0' }}>
                Protege tu cuenta exigiendo un código dinámico de 6 dígitos al iniciar sesión.
              </p>

              {perfil?.mfaHabilitado ? (
                <div>
                  <div style={{ color: '#16a34a', fontWeight: 'bold', marginBottom: 10 }}>
                    ✅ 2FA está ACTIVADO y protegiendo tu cuenta
                  </div>
                  <button onClick={desactivar2FA} style={styles.btnDesactivar2FA}>
                    Desactivar 2FA
                  </button>
                </div>
              ) : (
                <div>
                  {!qr2FA ? (
                    <button onClick={iniciarConfiguracion2FA} style={styles.btnActivar2FA}>
                      Configurar 2FA con Google Authenticator
                    </button>
                  ) : (
                    <div style={{ textAlign: 'center' }}>
                      <p style={{ fontSize: 13, fontWeight: '600' }}>1. Escanea este código QR:</p>
                      <img src={qr2FA} alt="QR 2FA" style={{ width: 160, height: 160 }} />
                      <p style={{ fontSize: 12, color: '#64748b' }}>Clave manual: <code>{secretoTemporal2FA}</code></p>
                      
                      <p style={{ fontSize: 13, fontWeight: '600', marginTop: 12 }}>2. Ingresa el código de 6 dígitos que aparece en la app:</p>
                      <input
                        type="text"
                        maxLength={6}
                        value={token2FAInput}
                        onChange={(e) => setToken2FAInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="123456"
                        style={{ ...styles.input, width: 140, textAlign: 'center', fontSize: 18, margin: '8px auto' }}
                      />
                      <br/>
                      <button onClick={confirmarActivacion2FA} style={styles.btnActivar2FA}>
                        Confirmar y Activar
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* CAMBIAR CONTRASEÑA MAESTRA */}
            <div style={{ marginBottom: 24, padding: 16, border: '1px solid #e2e8f0', borderRadius: 8 }}>
              <h4 style={{ margin: '0 0 10px 0', color: '#0f172a' }}>🔑 Cambiar Contraseña Maestra</h4>
              <form onSubmit={cambiarPassMaestra} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input
                  type="password"
                  placeholder="Contraseña actual"
                  value={passActual}
                  onChange={(e) => setPassActual(e.target.value)}
                  required
                  style={styles.input}
                />
                <input
                  type="password"
                  placeholder="Nueva contraseña maestra"
                  value={passNueva}
                  onChange={(e) => setPassNueva(e.target.value)}
                  required
                  style={styles.input}
                />
                <button type="submit" style={styles.btnGuardar}>Actualizar Contraseña</button>
              </form>
            </div>

            {/* RESPALDO DE CUENTA */}
            <div style={{ padding: 16, border: '1px solid #e2e8f0', borderRadius: 8 }}>
              <h4 style={{ margin: '0 0 8px 0', color: '#0f172a' }}>💾 Respaldo de Bóveda</h4>
              <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 12px 0' }}>
                Exporta tus credenciales en formato JSON o restaura un respaldo previo sin duplicar registros.
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" onClick={descargarRespaldo} style={{ ...styles.btnActivar2FA, flex: 1 }}>
                  📥 Descargar respaldo
                </button>
                <button
                  type="button"
                  onClick={() => archivoRespaldoRef.current?.click()}
                  style={{ ...styles.btnPerfil, flex: 1 }}
                >
                  📤 Importar respaldo
                </button>
                <input
                  ref={archivoRespaldoRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={importarRespaldo}
                  style={{ display: 'none' }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  contenedor: { maxWidth: 900, margin: '0 auto', padding: '20px', fontFamily: 'system-ui, -apple-system, sans-serif' },
  topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ffffff', padding: '16px 20px', borderRadius: '10px', marginBottom: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  badgeSync: { background: '#dcfce7', color: '#15803d', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center' },
  badgeAdmin: { marginLeft: 8, background: '#dc2626', color: '#fff', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' },
  btnPerfil: { padding: '8px 14px', background: '#e0e7ff', color: '#3730a3', border: '1px solid #c7d2fe', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' },
  btnSalir: { padding: '8px 14px', background: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' },
  widgetSalud: { background: '#ffffff', padding: '12px 18px', borderRadius: '8px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)', border: '1px solid #e2e8f0' },
  barraContenedor: { width: '100%', height: 8, background: '#e2e8f0', borderRadius: 4, marginTop: 8, overflow: 'hidden' },
  barraProgreso: { height: '100%', borderRadius: 4, transition: 'width 0.3s ease' },
  alertaExito: { padding: '12px 16px', borderRadius: '8px', backgroundColor: '#dcfce7', color: '#166534', marginBottom: '16px', border: '1px solid #bbf7d0' },
  alertaError: { padding: '12px 16px', borderRadius: '8px', backgroundColor: '#fee2e2', color: '#991b1b', marginBottom: '16px', border: '1px solid #fecaca' },
  cardForm: { background: '#ffffff', padding: '22px', borderRadius: '10px', marginBottom: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  grid2: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' },
  input: { width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' },
  btnOjo: { position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' },
  panelGenerador: { display: 'flex', alignItems: 'center', gap: '12px', marginTop: '14px', padding: '10px 14px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', flexWrap: 'wrap' },
  btnGenerar: { padding: '6px 12px', background: '#0d9488', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
  btnGuardar: { flex: 1, padding: '12px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '15px', fontWeight: '600', cursor: 'pointer' },
  btnCancelar: { padding: '12px 20px', background: '#94a3b8', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '15px', cursor: 'pointer' },
  seccionLista: { marginTop: '20px' },
  tarjeta: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ffffff', padding: '16px', borderRadius: '8px', marginBottom: '10px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)', border: '1px solid #e2e8f0' },
  badgeCategoria: { background: '#e0e7ff', color: '#3730a3', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: '600' },
  codigoPass: { background: '#f1f5f9', padding: '4px 8px', borderRadius: '4px', fontFamily: 'monospace', fontSize: '14px', color: '#0f172a' },
  btnMini: { background: 'none', border: 'none', cursor: 'pointer', fontSize: '14px', padding: '2px 4px' },
  btnCopiar: { padding: '4px 8px', fontSize: '12px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer' },
  accionesTarjeta: { display: 'flex', gap: '6px', marginLeft: '12px' },
  btnEditar: { padding: '6px 12px', background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
  btnBorrar: { padding: '6px 10px', background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca', borderRadius: '6px', cursor: 'pointer', fontSize: '13px' },
  vacio: { textAlign: 'center', padding: '40px', color: '#64748b', background: '#fff', borderRadius: '8px', border: '1px dashed #cbd5e1' },
  overlayModal: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 },
  modal: { width: '100%', maxWidth: 520, background: '#fff', borderRadius: 12, padding: 24, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' },
  btnCerrarModal: { background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#64748b' },
  btnActivar2FA: { padding: '10px 16px', background: '#10b981', color: '#fff', border: 'none', borderRadius: 6, fontWeight: '600', cursor: 'pointer' },
  btnDesactivar2FA: { padding: '8px 14px', background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca', borderRadius: 6, fontWeight: '600', cursor: 'pointer' }
};
