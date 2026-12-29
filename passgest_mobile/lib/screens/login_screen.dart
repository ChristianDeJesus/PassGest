// screens/login_screen.dart
import 'package:flutter/material.dart';
import '../services/api_service.dart';
import '../services/biometric_service.dart';

class PantallaLogin extends StatefulWidget {
  const PantallaLogin({super.key});

  @override
  State<PantallaLogin> createState() => _PantallaLoginState();
}

class _PantallaLoginState extends State<PantallaLogin> {
  final _correoCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  final _codigo2faCtrl = TextEditingController();
  bool _requiere2FA = false;
  bool _cargando = false;
  bool _soportaBiometria = false;
  bool _biometriaHabilitada = false;
  bool _tieneSesionPrevia = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _verificarBiometria();
  }

  Future<void> _verificarBiometria() async {
    final soporta = await BiometricService.puedeAutenticar();
    final habilitada = await BiometricService.estaHabilitada();
    final token = await ApiService.obtenerToken();
    final tieneSesion = token != null && token.isNotEmpty;

    if (mounted) {
      setState(() {
        _soportaBiometria = soporta;
        _biometriaHabilitada = habilitada;
        _tieneSesionPrevia = tieneSesion;
      });

      // Si tiene biometría configurada y sesión guardada, ofrecer desbloqueo rápido
      if (soporta && habilitada && tieneSesion) {
        _iniciarConBiometria();
      }
    }
  }

  Future<void> _iniciarConBiometria() async {
    final exito = await BiometricService.autenticar(
      mensaje: 'Escanea tu huella o rostro para acceder a PassGest',
    );

    if (exito && mounted) {
      Navigator.pushReplacementNamed(context, '/inicio');
    }
  }

  Future<void> _iniciarSesion() async {
    setState(() {
      _cargando = true;
      _error = null;
    });

    final resultado = await ApiService.login(
      _correoCtrl.text.trim(),
      _passCtrl.text,
      codigo2fa: _requiere2FA ? _codigo2faCtrl.text.trim() : null,
    );

    if (!mounted) return;
    setState(() => _cargando = false);

    if (resultado['requiere2FA'] == true) {
      setState(() {
        _requiere2FA = true;
        _error = null;
      });
      return;
    }

    if (resultado['ok'] == true) {
      Navigator.pushReplacementNamed(context, '/inicio');
    } else {
      setState(() => _error = resultado['error']);
    }
  }

  void _mostrarConfiguracionServidor() {
    final controller = TextEditingController(text: ApiService.urlServidorActual);
    String? estadoPrueba;
    bool probando = false;

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: const Row(
            children: [
              Icon(Icons.dns, color: Colors.blue),
              SizedBox(width: 8),
              Text('Servidor PassGest', style: TextStyle(fontSize: 18)),
            ],
          ),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Selecciona o ingresa la URL de la API del servidor:',
                  style: TextStyle(fontSize: 13, color: Colors.grey),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: controller,
                  decoration: const InputDecoration(
                    labelText: 'URL de la API',
                    border: OutlineInputBorder(),
                    prefixIcon: Icon(Icons.link),
                  ),
                ),
                const SizedBox(height: 12),
                const Text('Accesos rápidos:', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: [
                    ActionChip(
                      label: const Text('Auto (PC / Wi-Fi)', style: TextStyle(fontSize: 11)),
                      onPressed: () {
                        controller.clear();
                      },
                    ),
                    ActionChip(
                      label: const Text('Wi-Fi PC (192.168.1.230)', style: TextStyle(fontSize: 11)),
                      onPressed: () => controller.text = 'http://192.168.1.230:3001/api',
                    ),
                    ActionChip(
                      label: const Text('Emulador (10.0.2.2)', style: TextStyle(fontSize: 11)),
                      onPressed: () => controller.text = 'http://10.0.2.2:3001/api',
                    ),
                    ActionChip(
                      label: const Text('Localhost / USB ADB', style: TextStyle(fontSize: 11)),
                      onPressed: () => controller.text = 'http://localhost:3001/api',
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: [
                    OutlinedButton.icon(
                      onPressed: probando
                          ? null
                          : () async {
                              setDialogState(() {
                                probando = true;
                                estadoPrueba = 'Probando conexión...';
                              });
                              final res = await ApiService.probarConexion(controller.text);
                              if (ctx.mounted) {
                                setDialogState(() {
                                  probando = false;
                                  estadoPrueba = res['ok'] == true
                                      ? '✅ ${res['mensaje']}'
                                      : '❌ ${res['error']}';
                                });
                              }
                            },
                      icon: const Icon(Icons.network_check, size: 18),
                      label: const Text('Probar'),
                    ),
                    OutlinedButton.icon(
                      onPressed: probando
                          ? null
                          : () async {
                              setDialogState(() {
                                probando = true;
                                estadoPrueba = 'Buscando servidor PassGest en tu Wi-Fi...';
                              });
                              final encontrado = await ApiService.descubrirServidorEnRedLocal();
                              if (ctx.mounted) {
                                setDialogState(() {
                                  probando = false;
                                  if (encontrado != null) {
                                    controller.text = encontrado;
                                    estadoPrueba = '✅ Servidor encontrado: $encontrado';
                                  } else {
                                    estadoPrueba = '❌ No se encontró el servidor en la red Wi-Fi';
                                  }
                                });
                              }
                            },
                      icon: const Icon(Icons.wifi_find, size: 18),
                      label: const Text('Buscar en Wi-Fi'),
                    ),
                  ],
                ),
                if (estadoPrueba != null) ...[
                  const SizedBox(height: 8),
                  Text(
                    estadoPrueba!,
                    style: TextStyle(
                      fontSize: 12,
                      color: estadoPrueba!.startsWith('✅') ? Colors.green[700] : Colors.red[700],
                    ),
                  ),
                ],
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancelar'),
            ),
            ElevatedButton(
              onPressed: () async {
                await ApiService.cambiarUrlServidor(controller.text.trim());
                if (ctx.mounted) Navigator.pop(ctx);
                if (mounted) {
                  setState(() {});
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('Servidor configurado: ${ApiService.urlServidorActual}')),
                  );
                }
              },
              child: const Text('Guardar'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        actions: [
          IconButton(
            icon: const Icon(Icons.settings_ethernet, color: Colors.blueGrey),
            tooltip: 'Configurar Servidor',
            onPressed: _mostrarConfiguracionServidor,
          ),
        ],
      ),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 440),
            child: Column(
              mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                _requiere2FA ? Icons.shield : Icons.lock_outline,
                size: 64,
                color: Colors.blue[800],
              ),
              const SizedBox(height: 12),
              Text(
                _requiere2FA ? 'Verificación 2FA' : '🔐 PassGest',
                style: const TextStyle(fontSize: 26, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 6),
              Text(
                _requiere2FA
                    ? 'Ingresa el código dinámico de tu aplicación de autenticación'
                    : 'Bóveda Segura de Contraseñas',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 14, color: Colors.grey[600]),
              ),
              const SizedBox(height: 8),
              ActionChip(
                avatar: const Icon(Icons.dns_outlined, size: 16, color: Colors.blue),
                label: Text(
                  ApiService.urlServidorActual,
                  style: const TextStyle(fontSize: 11),
                ),
                onPressed: _mostrarConfiguracionServidor,
              ),
              const SizedBox(height: 20),

              if (!_requiere2FA) ...[
                TextField(
                  controller: _correoCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Correo Electrónico',
                    prefixIcon: Icon(Icons.email_outlined),
                    border: OutlineInputBorder(),
                  ),
                  keyboardType: TextInputType.emailAddress,
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: _passCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Contraseña Maestra',
                    prefixIcon: Icon(Icons.key_outlined),
                    border: OutlineInputBorder(),
                  ),
                  obscureText: true,
                ),
              ] else ...[
                TextField(
                  controller: _codigo2faCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Código 2FA de 6 dígitos',
                    prefixIcon: Icon(Icons.security),
                    border: OutlineInputBorder(),
                    hintText: '123456',
                  ),
                  keyboardType: TextInputType.number,
                  maxLength: 6,
                  textAlign: TextAlign.center,
                  style: const TextStyle(fontSize: 22, letterSpacing: 4, fontWeight: FontWeight.bold),
                ),
              ],

              if (_error != null) ...[
                const SizedBox(height: 12),
                Text(_error!, style: const TextStyle(color: Colors.red), textAlign: TextAlign.center),
              ],
              const SizedBox(height: 20),

              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _cargando ? null : _iniciarSesion,
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    backgroundColor: Colors.blue[800],
                    foregroundColor: Colors.white,
                  ),
                  child: _cargando
                      ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                      : Text(_requiere2FA ? 'Confirmar Código' : 'Iniciar Sesión'),
                ),
              ),

              // Botón de Desbloqueo Biométrico rápido
              if (!_requiere2FA && _soportaBiometria && _biometriaHabilitada && _tieneSesionPrevia) ...[
                const SizedBox(height: 16),
                OutlinedButton.icon(
                  onPressed: _iniciarConBiometria,
                  icon: const Icon(Icons.fingerprint, size: 24, color: Colors.blue),
                  label: const Text('Desbloquear con Huella / Face ID'),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 16),
                  ),
                ),
              ],

              if (_requiere2FA) ...[
                const SizedBox(height: 12),
                TextButton(
                  onPressed: () {
                    setState(() {
                      _requiere2FA = false;
                      _codigo2faCtrl.clear();
                      _error = null;
                    });
                  },
                  child: const Text('← Regresar'),
                ),
              ],

              if (!_requiere2FA) ...[
                const SizedBox(height: 16),
                TextButton.icon(
                  icon: const Icon(Icons.person_add),
                  label: const Text('¿No tienes cuenta? Crear una'),
                  onPressed: () {
                    Navigator.pushNamed(context, '/registro');
                  },
                ),
              ],
            ],
          ),
          ),
        ),
      ),
    );
  }
}
