import { useState, useEffect } from 'react';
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
  const [visibilidad, setVisibilidad] = useState({}); // { [id]: boolean }
  const [copiadoId, setCopiadoId] = useState(null);
  const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
  const [cargando, setCargando] = useState(false);
  const navigate = useNavigate();

  const usuarioSesion = JSON.parse(localStorage.getItem('passgest_usuario') || '{}');

  useEffect(() => {
    cargarDatos();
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
      console.error('Error al cargar datos:', err);
      mostrarAlerta('No se pudieron cargar las contraseñas', 'error');
    } finally {
      setCargando(false);
    }
  };

  const generar = async () => {
    try {
      const res = await api.post('/passwords/generar', { longitud });
      if (res.data.ok) {
        setForm((prev) => ({ ...prev, contrasena: res.data.contrasena }));
        setMostrarPassForm(true);
        mostrarAlerta('Contraseña segura generada');
      }
    } catch (err) {
      console.error('Error al generar:', err);
    }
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
    } catch (err) {
      console.error('Error al guardar:', err);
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
    } catch (err) {
      console.error('Error al borrar:', err);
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
      {/* Barra superior de usuario */}
      <header style={styles.topBar}>
        <div>
          <h2 style={{ margin: 0, color: '#1e293b' }}>🔐 PassGest</h2>
          <span style={{ fontSize: '13px', color: '#64748b' }}>
            Usuario: <strong>{usuarioSesion.nombre || 'Usuario'}</strong> ({usuarioSesion.correo})
            {usuarioSesion.rol === 'admin' && (
              <span style={styles.badgeAdmin}>Admin</span>
            )}
          </span>
        </div>
        <button onClick={cerrarSesion} style={styles.btnSalir}>
          Cerrar Sesión 🚪
        </button>
      </header>

      {/* Alerta de notificación */}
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
                title="Mostrar/Ocultar"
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

          {/* Generador seguro */}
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

      {/* Barra de búsqueda y listado */}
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
                  <button
                    onClick={() => toggleVerContrasena(item._id)}
                    style={styles.btnMini}
                    title="Revelar/Ocultar"
                  >
                    {visibilidad[item._id] ? '🙈' : '👁️'}
                  </button>
                  <button
                    onClick={() => copiarPortapapeles(item._id, item.contrasena)}
                    style={styles.btnCopiar}
                  >
                    {copiadoId === item._id ? '✅ Copiada' : '📋 Copiar'}
                  </button>
                </div>
                {item.notas && (
                  <div style={{ fontSize: 13, color: '#64748b', marginTop: 6, fontStyle: 'italic' }}>
                    Notas: {item.notas}
                  </div>
                )}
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
    </div>
  );
}

const styles = {
  contenedor: {
    maxWidth: 900,
    margin: '0 auto',
    padding: '20px',
    fontFamily: 'system-ui, -apple-system, sans-serif'
  },
  topBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: '#ffffff',
    padding: '16px 20px',
    borderRadius: '10px',
    marginBottom: '20px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  badgeAdmin: {
    marginLeft: 8,
    background: '#dc2626',
    color: '#fff',
    padding: '2px 8px',
    borderRadius: '12px',
    fontSize: '11px',
    fontWeight: 'bold'
  },
  btnSalir: {
    padding: '8px 14px',
    background: '#f1f5f9',
    color: '#475569',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: '600'
  },
  alertaExito: {
    padding: '12px 16px',
    borderRadius: '8px',
    backgroundColor: '#dcfce7',
    color: '#166534',
    marginBottom: '16px',
    border: '1px solid #bbf7d0'
  },
  alertaError: {
    padding: '12px 16px',
    borderRadius: '8px',
    backgroundColor: '#fee2e2',
    color: '#991b1b',
    marginBottom: '16px',
    border: '1px solid #fecaca'
  },
  cardForm: {
    background: '#ffffff',
    padding: '22px',
    borderRadius: '10px',
    marginBottom: '24px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
  },
  grid2: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '12px'
  },
  input: {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    fontSize: '14px',
    boxSizing: 'border-box'
  },
  btnOjo: {
    position: 'absolute',
    right: '8px',
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '16px'
  },
  panelGenerador: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginTop: '14px',
    padding: '10px 14px',
    background: '#f8fafc',
    borderRadius: '6px',
    border: '1px solid #e2e8f0',
    flexWrap: 'wrap'
  },
  btnGenerar: {
    padding: '6px 12px',
    background: '#0d9488',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '600'
  },
  btnGuardar: {
    flex: 1,
    padding: '12px',
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer'
  },
  btnCancelar: {
    padding: '12px 20px',
    background: '#94a3b8',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    fontSize: '15px',
    cursor: 'pointer'
  },
  seccionLista: {
    marginTop: '20px'
  },
  tarjeta: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: '#ffffff',
    padding: '16px',
    borderRadius: '8px',
    marginBottom: '10px',
    boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
    border: '1px solid #e2e8f0'
  },
  badgeCategoria: {
    background: '#e0e7ff',
    color: '#3730a3',
    padding: '2px 8px',
    borderRadius: '10px',
    fontSize: '11px',
    fontWeight: '600'
  },
  codigoPass: {
    background: '#f1f5f9',
    padding: '4px 8px',
    borderRadius: '4px',
    fontFamily: 'monospace',
    fontSize: '14px',
    color: '#0f172a'
  },
  btnMini: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '14px',
    padding: '2px 4px'
  },
  btnCopiar: {
    padding: '4px 8px',
    fontSize: '12px',
    background: '#f1f5f9',
    border: '1px solid #cbd5e1',
    borderRadius: '4px',
    cursor: 'pointer'
  },
  accionesTarjeta: {
    display: 'flex',
    gap: '6px',
    marginLeft: '12px'
  },
  btnEditar: {
    padding: '6px 12px',
    background: '#fef3c7',
    color: '#92400e',
    border: '1px solid #fde68a',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '600'
  },
  btnBorrar: {
    padding: '6px 10px',
    background: '#fee2e2',
    color: '#b91c1c',
    border: '1px solid #fecaca',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px'
  },
  vacio: {
    textAlign: 'center',
    padding: '40px',
    color: '#64748b',
    background: '#fff',
    borderRadius: '8px',
    border: '1px dashed #cbd5e1'
  }
};
