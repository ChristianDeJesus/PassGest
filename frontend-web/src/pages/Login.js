import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

export default function Login() {
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [codigo2fa, setCodigo2fa] = useState('');
  const [requiere2FA, setRequiere2FA] = useState(false);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setCargando(true);

    try {
      const payload = { correo, contrasena };
      if (requiere2FA) {
        payload.codigo2fa = codigo2fa;
      }

      const res = await api.post('/auth/login', payload);

      if (res.data.requiere2FA) {
        setRequiere2FA(true);
        setError('');
        setCargando(false);
        return;
      }

      if (res.data.ok && res.data.token) {
        localStorage.setItem('passgest_token', res.data.token);
        localStorage.setItem('passgest_usuario', JSON.stringify(res.data.usuario));
        navigate('/');
      } else {
        setError(res.data.error || 'Credenciales inválidas');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Error de conexión con el servidor');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <div style={styles.logoIcon}>{requiere2FA ? '🛡️' : '🔐'}</div>
          <h2 style={styles.title}>
            {requiere2FA ? 'Verificación en Dos Pasos' : 'PassGest Web'}
          </h2>
          <p style={styles.subtitle}>
            {requiere2FA
              ? 'Ingresa el código dinámico de 6 dígitos de tu aplicación de autenticación'
              : 'Gestor seguro de contraseñas multiplataforma'}
          </p>
        </div>

        {error && <div style={styles.alertError}>{error}</div>}

        <form onSubmit={handleLogin} style={styles.form}>
          {!requiere2FA ? (
            <>
              <div style={styles.group}>
                <label style={styles.label}>Correo Electrónico</label>
                <input
                  type="email"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="ejemplo@correo.com"
                  required
                  style={styles.input}
                />
              </div>

              <div style={styles.group}>
                <label style={styles.label}>Contraseña</label>
                <input
                  type="password"
                  value={contrasena}
                  onChange={(e) => setContrasena(e.target.value)}
                  placeholder="••••••••"
                  required
                  style={styles.input}
                />
              </div>
            </>
          ) : (
            <div style={styles.group}>
              <label style={styles.label}>Código 2FA (Google Authenticator / Authy)</label>
              <input
                type="text"
                maxLength={6}
                value={codigo2fa}
                onChange={(e) => setCodigo2fa(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                autoFocus
                required
                style={{
                  ...styles.input,
                  textAlign: 'center',
                  fontSize: '24px',
                  letterSpacing: '6px',
                  fontWeight: 'bold'
                }}
              />
            </div>
          )}

          <button type="submit" disabled={cargando} style={styles.btnPrimary}>
            {cargando
              ? 'Verificando...'
              : requiere2FA
              ? 'Confirmar Código 2FA'
              : 'Iniciar Sesión'}
          </button>

          {requiere2FA && (
            <button
              type="button"
              onClick={() => {
                setRequiere2FA(false);
                setCodigo2fa('');
                setError('');
              }}
              style={styles.btnSecundario}
            >
              ← Regresar al login
            </button>
          )}
        </form>

        {!requiere2FA && (
          <div style={styles.footer}>
            ¿No tienes una cuenta? <Link to="/registro" style={styles.link}>Crear cuenta nueva</Link>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '80vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px'
  },
  card: {
    width: '100%',
    maxWidth: '420px',
    background: '#ffffff',
    borderRadius: '12px',
    boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
    padding: '32px',
    border: '1px solid #e5e7eb'
  },
  header: {
    textAlign: 'center',
    marginBottom: '24px'
  },
  logoIcon: {
    fontSize: '40px',
    marginBottom: '8px'
  },
  title: {
    margin: '0',
    fontSize: '24px',
    color: '#1e293b',
    fontWeight: '700'
  },
  subtitle: {
    margin: '6px 0 0 0',
    color: '#64748b',
    fontSize: '14px',
    lineHeight: '1.4'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  group: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  label: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#334155'
  },
  input: {
    padding: '12px 14px',
    fontSize: '15px',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    outline: 'none',
    boxSizing: 'border-box',
    width: '100%'
  },
  btnPrimary: {
    padding: '12px',
    fontSize: '16px',
    fontWeight: '600',
    color: '#ffffff',
    backgroundColor: '#2563eb',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    marginTop: '6px'
  },
  btnSecundario: {
    padding: '10px',
    fontSize: '14px',
    fontWeight: '600',
    color: '#64748b',
    backgroundColor: '#f1f5f9',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    cursor: 'pointer'
  },
  alertError: {
    padding: '12px',
    borderRadius: '8px',
    backgroundColor: '#fee2e2',
    color: '#991b1b',
    fontSize: '14px',
    marginBottom: '16px',
    border: '1px solid #fecaca'
  },
  footer: {
    marginTop: '24px',
    textAlign: 'center',
    fontSize: '14px',
    color: '#64748b'
  },
  link: {
    color: '#2563eb',
    textDecoration: 'none',
    fontWeight: '600'
  }
};
