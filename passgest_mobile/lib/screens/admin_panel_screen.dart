import 'package:flutter/material.dart';
import 'package:font_awesome_flutter/font_awesome_flutter.dart';
import '../services/api_service.dart';

class AdminPanelScreen extends StatefulWidget {
  const AdminPanelScreen({super.key});

  @override
  State<AdminPanelScreen> createState() => _AdminPanelScreenState();
}

class _AdminPanelScreenState extends State<AdminPanelScreen> {
  List<dynamic> _usuarios = [];
  bool _cargando = true;

  @override
  void initState() {
    super.initState();
    _cargarDatos();
  }

  Future<void> _cargarDatos() async {
    setState(() => _cargando = true);
    try {
      _usuarios = await ApiService.obtenerTodosUsuarios();
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
    } finally {
      setState(() => _cargando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('⚙️ Panel de Administración'),
        backgroundColor: Colors.blue[900],
        foregroundColor: Colors.white,
      ),
      body: _cargando
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _cargarDatos,
              child: Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 960),
                  child: ListView(
                    padding: const EdgeInsets.all(16),
                children: [
                  const Card(
                    color: Colors.blue,
                    child: Padding(
                      padding: EdgeInsets.all(16),
                      child: Row(
                        children: [
                          Icon(FontAwesomeIcons.shieldHalved, color: Colors.white, size: 32),
                          SizedBox(width: 16),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Modo Administrador', style: TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold)),
                                Text('Auditoría y gestión de cuentas del sistema', style: TextStyle(color: Colors.white70)),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 20),

                  Wrap(
                    alignment: WrapAlignment.spaceBetween,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    spacing: 12,
                    runSpacing: 8,
                    children: [
                      const Text('Usuarios Registrados', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                      ElevatedButton.icon(
                        onPressed: _mostrarCrearUsuario,
                        icon: const Icon(Icons.person_add, size: 16),
                        label: const Text('Nuevo Usuario'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),

                  ..._usuarios.map((u) => Card(
                    margin: const EdgeInsets.symmetric(vertical: 6),
                    child: ListTile(
                      leading: CircleAvatar(
                        backgroundColor: u['rol'] == 'admin' ? Colors.red : Colors.green,
                        child: Icon(
                          u['rol'] == 'admin' ? FontAwesomeIcons.userShield : FontAwesomeIcons.user,
                          color: Colors.white,
                          size: 18,
                        ),
                      ),
                      title: Text(u['nombre'] ?? 'Sin nombre'),
                      subtitle: Text('${u['correo']} • ${u['cantidadContrasenas'] ?? 0} contraseñas'),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => _verContrasenas(u),
                    ),
                  )),
                ],
              ),
              ),
              ),
            ),
    );
  }

  void _verContrasenas(Map<String, dynamic> usuario) {
    showDialog(
      context: context,
      builder: (d) => AlertDialog(
        title: Text('🔐 Cuentas de ${usuario['nombre']}'),
        content: FutureBuilder<Map<String, dynamic>>(
          future: ApiService.verContrasenasDeUsuario(usuario['_id']),
          builder: (ctx, snap) {
            if (snap.connectionState == ConnectionState.waiting) {
              return const SizedBox(height: 100, child: Center(child: CircularProgressIndicator()));
            }
            if (!snap.hasData || (snap.data!['contrasenas'] as List? ?? []).isEmpty) {
              return const Text('Este usuario aún no tiene contraseñas guardadas');
            }
            final lista = snap.data!['contrasenas'] as List;
            return SizedBox(
              width: double.maxFinite,
              child: ListView.builder(
                shrinkWrap: true,
                itemCount: lista.length,
                itemBuilder: (ctx, i) {
                  final c = lista[i];
                  final servicio = c['servicio'] ?? c['nombre'] ?? 'Sin servicio';
                  final cuenta = c['usuario'] ?? c['correo'] ?? '';
                  return ListTile(
                    leading: const Icon(FontAwesomeIcons.key, size: 18, color: Colors.blueGrey),
                    title: Text(servicio),
                    subtitle: Text('Usuario: $cuenta\nContraseña: •••••••••••• (Cifrada)'),
                    isThreeLine: true,
                  );
                },
              ),
            );
          },
        ),
        actions: [TextButton(onPressed: () => Navigator.pop(d), child: const Text('Cerrar'))],
      ),
    );
  }

  void _mostrarCrearUsuario() {
    final cCorreo = TextEditingController();
    final cNombre = TextEditingController();
    final cPass = TextEditingController();

    showDialog(
      context: context,
      builder: (d) => AlertDialog(
        title: const Text('Crear Nuevo Usuario'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: cCorreo, decoration: const InputDecoration(labelText: 'Correo Electrónico')),
            TextField(controller: cNombre, decoration: const InputDecoration(labelText: 'Nombre Completo')),
            TextField(controller: cPass, decoration: const InputDecoration(labelText: 'Contraseña'), obscureText: true),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(d), child: const Text('Cancelar')),
          ElevatedButton(
            onPressed: () async {
              if (cCorreo.text.isEmpty || cNombre.text.isEmpty || cPass.text.isEmpty) return;
              await ApiService.crearUsuario(cCorreo.text.trim(), cNombre.text.trim(), cPass.text);
              if (d.mounted) {
                Navigator.pop(d);
              }
              if (mounted) {
                _cargarDatos();
                ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('✅ Usuario creado exitosamente')));
              }
            },
            child: const Text('Crear'),
          ),
        ],
      ),
    );
  }
}
