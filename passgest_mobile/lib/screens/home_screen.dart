import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../services/api_service.dart';
import '../services/biometric_service.dart';
import 'formulario_agregar.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<dynamic> _contrasenas = [];
  bool _cargando = true;
  bool _enVivo = false;
  String _filtro = '';
  final Map<String, bool> _visibles = {};
  StreamSubscription? _syncSub;

  @override
  void initState() {
    super.initState();
    _cargarContrasenas();
    _iniciarSincronizacionTiempoReal();
  }

  @override
  void dispose() {
    _syncSub?.cancel();
    super.dispose();
  }

  void _iniciarSincronizacionTiempoReal() async {
    final token = await ApiService.obtenerToken();
    if (token == null) return;

    try {
      final client = http.Client();
      final request = http.Request('GET', Uri.parse('$baseUrl/sync/stream?token=$token'));
      request.headers['Accept'] = 'text/event-stream';

      final response = await client.send(request);
      if (response.statusCode == 200) {
        if (mounted) setState(() => _enVivo = true);

        _syncSub = response.stream
            .transform(utf8.decoder)
            .transform(const LineSplitter())
            .listen((line) {
              if (line.startsWith('data:')) {
                final jsonStr = line.replaceFirst('data:', '').trim();
                try {
                  final data = jsonDecode(jsonStr);
                  if (data['accion'] != null) {
                    _cargarContrasenas();
                    _mostrarMensaje('⚡ Bóveda sincronizada en tiempo real');
                  }
                } catch (_) {}
              }
            }, onDone: () {
              if (mounted) setState(() => _enVivo = false);
            }, onError: (_) {
              if (mounted) setState(() => _enVivo = false);
            });
      }
    } catch (_) {
      if (mounted) setState(() => _enVivo = false);
    }
  }

  Future<void> _cargarContrasenas() async {
    setState(() => _cargando = true);
    try {
      final lista = await ApiService.obtenerMisContrasenas();
      setState(() => _contrasenas = lista);
    } catch (e) {
      _mostrarMensaje('Error al cargar contraseñas: $e');
    } finally {
      setState(() => _cargando = false);
    }
  }

  void _abrirFormulario({Map<String, dynamic>? item}) {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => FormularioAgregar(itemExistente: item),
      ),
    ).then((recargar) {
      if (recargar == true) {
        _cargarContrasenas();
      }
    });
  }

  Future<void> _eliminarContrasena(String id, String servicio) async {
    final confirmar = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Eliminar Contraseña'),
        content: Text('¿Seguro que deseas eliminar la cuenta de "$servicio"?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancelar'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
            child: const Text('Eliminar', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );

    if (confirmar != true) return;

    final exito = await ApiService.eliminarContrasena(id);
    if (exito) {
      _mostrarMensaje('✅ Cuenta de "$servicio" eliminada');
      _cargarContrasenas();
    } else {
      _mostrarMensaje('❌ No se pudo eliminar la contraseña');
    }
  }

  void _copiarAlPortapapeles(String texto, String nombreCampo) {
    Clipboard.setData(ClipboardData(text: texto));
    _mostrarMensaje('📋 $nombreCampo copiada al portapapeles');
  }

  Future<void> _cerrarSesion() async {
    final confirmar = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Cerrar sesión'),
        content: const Text('¿Seguro que deseas salir de PassGest?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancelar'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Salir', style: TextStyle(color: Colors.red)),
          ),
        ],
      ),
    );

    if (confirmar != true) return;

    await ApiService.cerrarSesion();
    if (mounted) {
      Navigator.pushReplacementNamed(context, '/login');
    }
  }

  void _mostrarInfoCuenta() async {
    final usuario = ApiService.usuarioActual;
    final soportaBiometria = await BiometricService.puedeAutenticar();
    bool biometriaActiva = await BiometricService.estaHabilitada();

    if (!mounted) return;

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: const Row(
            children: [
              Icon(Icons.person, color: Colors.blue),
              SizedBox(width: 8),
              Text('Mi Cuenta Única'),
            ],
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Nombre: ${usuario?['nombre'] ?? 'Usuario'}', style: const TextStyle(fontWeight: FontWeight.bold)),
              const SizedBox(height: 6),
              Text('Correo: ${usuario?['correo'] ?? ''}'),
              const SizedBox(height: 6),
              Text('Rol: ${usuario?['rol'] ?? 'usuario'}'),
              const SizedBox(height: 6),
              Text('Total en Bóveda: ${_contrasenas.length} contraseñas'),
              const Divider(height: 24),
              Row(
                children: [
                  Icon(
                    usuario?['mfaHabilitado'] == true ? Icons.verified_user : Icons.gpp_maybe,
                    color: usuario?['mfaHabilitado'] == true ? Colors.green : Colors.orange,
                    size: 20,
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      usuario?['mfaHabilitado'] == true 
                          ? '2FA Activado y Seguro' 
                          : '2FA Desactivado (Configúralo en la Web)',
                      style: TextStyle(
                        fontSize: 12, 
                        color: usuario?['mfaHabilitado'] == true ? Colors.green[800] : Colors.orange[800],
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ],
              ),
              if (soportaBiometria) ...[
                const Divider(height: 20),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  secondary: const Icon(Icons.fingerprint, color: Colors.blue),
                  title: const Text('Desbloqueo Biométrico', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                  subtitle: const Text('Huella Dactilar o Face ID', style: TextStyle(fontSize: 12)),
                  value: biometriaActiva,
                  onChanged: (bool valor) async {
                    if (valor) {
                      final ok = await BiometricService.autenticar(mensaje: 'Confirma para activar el desbloqueo biométrico');
                      if (ok) {
                        await BiometricService.setHabilitada(true);
                        setDialogState(() => biometriaActiva = true);
                        _mostrarMensaje('✅ Desbloqueo biométrico activado');
                      }
                    } else {
                      await BiometricService.setHabilitada(false);
                      setDialogState(() => biometriaActiva = false);
                      _mostrarMensaje('Desbloqueo biométrico desactivado');
                    }
                  },
                ),
              ],
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cerrar'),
            ),
          ],
        ),
      ),
    );
  }

  void _mostrarMensaje(String texto) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(texto), duration: const Duration(seconds: 2)),
    );
  }

  Future<void> _auditarFiltracionesHIBP() async {
    _mostrarMensaje('🔎 Verificando contraseñas contra Have I Been Pwned...');
    final res = await ApiService.auditarFiltraciones();
    if (!mounted) return;

    if (res['ok'] != true) {
      _mostrarMensaje('❌ ${res['error'] ?? 'Error al auditar filtraciones'}');
      return;
    }

    final int filtradas = res['totalFiltradas'] ?? 0;
    final int analizadas = res['totalAnalizadas'] ?? 0;
    final List detalles = (res['detalles'] as List? ?? []).where((d) => d['filtrada'] == true).toList();

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Row(
          children: [
            Icon(
              filtradas > 0 ? Icons.warning_amber_rounded : Icons.verified_user,
              color: filtradas > 0 ? Colors.red : Colors.green,
            ),
            const SizedBox(width: 8),
            const Text('Monitor HIBP', style: TextStyle(fontSize: 18)),
          ],
        ),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Cuentas analizadas: $analizadas'),
              Text(
                filtradas > 0
                    ? '⚠️ $filtradas contraseña(s) expuesta(s) en filtraciones públicas:'
                    : '✅ Ninguna de tus contraseñas aparece en filtraciones públicas.',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  color: filtradas > 0 ? Colors.red[800] : Colors.green[800],
                ),
              ),
              if (detalles.isNotEmpty) const SizedBox(height: 10),
              ...detalles.map((d) => Padding(
                    padding: const EdgeInsets.only(bottom: 6),
                    child: Text(
                      '• ${d['servicio']} (${d['usuario']}): vista ${d['exposiciones']} veces',
                      style: const TextStyle(fontSize: 13),
                    ),
                  )),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cerrar')),
        ],
      ),
    );
  }

  Widget _construirTarjetaContrasena(Map<String, dynamic> item, int index) {
    final id = (item['_id'] ?? index).toString();
    final servicio = item['servicio'] ?? item['nombre'] ?? 'Sin nombre';
    final cuenta = item['usuario'] ?? item['correo'] ?? '';
    final contrasena = item['contrasena'] ?? '';
    final notas = item['notas'] ?? '';
    final categoria = item['categoria'] ?? 'General';
    final visible = _visibles[id] ?? false;

    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      elevation: 2,
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Row(
                    children: [
                      const Icon(Icons.vpn_key, color: Colors.blue, size: 20),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          servicio,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Chip(
                  label: Text(
                    categoria,
                    style: const TextStyle(fontSize: 11, color: Colors.indigo),
                  ),
                  backgroundColor: Colors.indigo[50],
                  padding: EdgeInsets.zero,
                  visualDensity: VisualDensity.compact,
                ),
              ],
            ),
            const SizedBox(height: 6),
            Text(
              'Usuario: $cuenta',
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(color: Colors.black87),
            ),
            const SizedBox(height: 6),
            Row(
              children: [
                const Text('Contraseña: ', style: TextStyle(color: Colors.black54)),
                Expanded(
                  child: Text(
                    visible ? contrasena : '••••••••••••',
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontFamily: visible ? 'monospace' : null,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
                IconButton(
                  icon: Icon(
                    visible ? Icons.visibility_off : Icons.visibility,
                    size: 20,
                  ),
                  onPressed: () => setState(() => _visibles[id] = !visible),
                  tooltip: visible ? 'Ocultar' : 'Mostrar',
                ),
                IconButton(
                  icon: const Icon(Icons.copy, size: 20, color: Colors.green),
                  onPressed: () => _copiarAlPortapapeles(contrasena, 'Contraseña'),
                  tooltip: 'Copiar contraseña',
                ),
              ],
            ),
            if (notas.isNotEmpty) ...[
              const SizedBox(height: 4),
              Text(
                'Notas: $notas',
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(fontSize: 12, color: Colors.grey[600], fontStyle: FontStyle.italic),
              ),
            ],
            const Divider(),
            Wrap(
              alignment: WrapAlignment.end,
              spacing: 8,
              children: [
                TextButton.icon(
                  icon: const Icon(Icons.edit, size: 16),
                  label: const Text('Editar'),
                  onPressed: () => _abrirFormulario(item: item),
                ),
                TextButton.icon(
                  icon: const Icon(Icons.delete, size: 16, color: Colors.red),
                  label: const Text('Eliminar', style: TextStyle(color: Colors.red)),
                  onPressed: () => _eliminarContrasena(id, servicio),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final usuario = ApiService.usuarioActual;
    final esAdmin = usuario?['rol'] == 'admin';
    final anchoPantalla = MediaQuery.sizeOf(context).width;
    final esPantallaCompacta = anchoPantalla < 560;

    final listaFiltrada = _contrasenas.where((item) {
      final query = _filtro.toLowerCase();
      final servicio = (item['servicio'] ?? item['nombre'] ?? '').toString().toLowerCase();
      final cuenta = (item['usuario'] ?? item['correo'] ?? '').toString().toLowerCase();
      final categoria = (item['categoria'] ?? '').toString().toLowerCase();
      return servicio.contains(query) || cuenta.contains(query) || categoria.contains(query);
    }).toList();

    return Scaffold(
      appBar: AppBar(
        automaticallyImplyLeading: false,
        titleSpacing: 12,
        title: Row(
          children: [
            const Flexible(
              child: Text(
                '🔐 PassGest',
                overflow: TextOverflow.ellipsis,
                style: TextStyle(fontSize: 18),
              ),
            ),
            const SizedBox(width: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
              decoration: BoxDecoration(
                color: _enVivo ? Colors.green[100] : Colors.blue[900],
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(
                _enVivo ? '⚡ En vivo' : 'Local',
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.bold,
                  color: _enVivo ? Colors.green[900] : Colors.white70,
                ),
              ),
            ),
          ],
        ),
        backgroundColor: Colors.blue[800],
        foregroundColor: Colors.white,
        actions: [
          if (!esPantallaCompacta) ...[
            IconButton(
              icon: const Icon(Icons.security),
              tooltip: 'Verificar Filtraciones (HIBP)',
              onPressed: _auditarFiltracionesHIBP,
            ),
            IconButton(
              icon: const Icon(Icons.account_circle),
              tooltip: 'Mi Cuenta',
              onPressed: _mostrarInfoCuenta,
            ),
            if (esAdmin)
              IconButton(
                icon: const Icon(Icons.admin_panel_settings),
                tooltip: 'Panel de Administrador',
                onPressed: () => Navigator.pushNamed(context, '/admin'),
              ),
            IconButton(
              icon: const Icon(Icons.refresh),
              tooltip: 'Sincronizar',
              onPressed: _cargarContrasenas,
            ),
            IconButton(
              icon: const Icon(Icons.logout),
              tooltip: 'Cerrar Sesión',
              onPressed: _cerrarSesion,
            ),
          ] else ...[
            IconButton(
              icon: const Icon(Icons.refresh),
              tooltip: 'Sincronizar',
              onPressed: _cargarContrasenas,
            ),
            IconButton(
              icon: const Icon(Icons.account_circle),
              tooltip: 'Mi Cuenta',
              onPressed: _mostrarInfoCuenta,
            ),
            PopupMenuButton<String>(
              tooltip: 'Más opciones',
              onSelected: (opcion) {
                switch (opcion) {
                  case 'hibp':
                    _auditarFiltracionesHIBP();
                    break;
                  case 'admin':
                    Navigator.pushNamed(context, '/admin');
                    break;
                  case 'logout':
                    _cerrarSesion();
                    break;
                }
              },
              itemBuilder: (ctx) => [
                const PopupMenuItem(
                  value: 'hibp',
                  child: ListTile(
                    leading: Icon(Icons.security, color: Colors.blue),
                    title: Text('Verificar Filtraciones (HIBP)'),
                    contentPadding: EdgeInsets.zero,
                    dense: true,
                  ),
                ),
                if (esAdmin)
                  const PopupMenuItem(
                    value: 'admin',
                    child: ListTile(
                      leading: Icon(Icons.admin_panel_settings, color: Colors.indigo),
                      title: Text('Panel de Administrador'),
                      contentPadding: EdgeInsets.zero,
                      dense: true,
                    ),
                  ),
                const PopupMenuItem(
                  value: 'logout',
                  child: ListTile(
                    leading: Icon(Icons.logout, color: Colors.red),
                    title: Text('Cerrar Sesión'),
                    contentPadding: EdgeInsets.zero,
                    dense: true,
                  ),
                ),
              ],
            ),
          ],
        ],
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 1120),
          child: Column(
            children: [
              // Barra de búsqueda
              Padding(
                padding: const EdgeInsets.all(12),
                child: TextField(
                  decoration: InputDecoration(
                    hintText: 'Buscar servicio, correo o categoría...',
                    prefixIcon: const Icon(Icons.search),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
                    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  ),
                  onChanged: (val) => setState(() => _filtro = val),
                ),
              ),

              // Listado de contraseñas responsivo (1, 2 o 3 columnas según ancho)
              Expanded(
                child: _cargando
                    ? const Center(child: CircularProgressIndicator())
                    : listaFiltrada.isEmpty
                        ? Center(
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(Icons.lock_outline, size: 70, color: Colors.grey[400]),
                                const SizedBox(height: 14),
                                Text(
                                  _filtro.isEmpty
                                      ? 'No tienes contraseñas guardadas'
                                      : 'No se encontraron resultados',
                                  style: TextStyle(fontSize: 16, color: Colors.grey[600]),
                                ),
                              ],
                            ),
                          )
                        : RefreshIndicator(
                            onRefresh: _cargarContrasenas,
                            child: LayoutBuilder(
                              builder: (context, constraints) {
                                final ancho = constraints.maxWidth;
                                if (ancho < 700) {
                                  return ListView.builder(
                                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                                    itemCount: listaFiltrada.length,
                                    itemBuilder: (context, index) => _construirTarjetaContrasena(
                                      Map<String, dynamic>.from(listaFiltrada[index]),
                                      index,
                                    ),
                                  );
                                }
                                final columnas = ancho >= 1040 ? 3 : 2;
                                const espaciado = 12.0;
                                final anchoTarjeta =
                                    (ancho - 24 - (espaciado * (columnas - 1))) / columnas;
                                return SingleChildScrollView(
                                  physics: const AlwaysScrollableScrollPhysics(),
                                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                                  child: Wrap(
                                    spacing: espaciado,
                                    runSpacing: 4,
                                    children: List.generate(listaFiltrada.length, (index) {
                                      return SizedBox(
                                        width: anchoTarjeta,
                                        child: _construirTarjetaContrasena(
                                          Map<String, dynamic>.from(listaFiltrada[index]),
                                          index,
                                        ),
                                      );
                                    }),
                                  ),
                                );
                              },
                            ),
                          ),
              ),
            ],
          ),
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _abrirFormulario(),
        backgroundColor: Colors.blue[800],
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add),
        label: const Text('Agregar'),
      ),
    );
  }
}
