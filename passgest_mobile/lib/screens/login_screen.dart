// screens/login_screen.dart
import 'package:flutter/material.dart';
import '../services/api_service.dart';

class PantallaLogin extends StatefulWidget {
  const PantallaLogin({super.key});

  @override
  State<PantallaLogin> createState() => _PantallaLoginState();
}

class _PantallaLoginState extends State<PantallaLogin> {
  final _correoCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  bool _cargando = false;
  String? _error;

  Future<void> _iniciarSesion() async {
    setState(() {
      _cargando = true;
      _error = null;
    });

    final resultado = await ApiService.login(
      _correoCtrl.text.trim(),
      _passCtrl.text,
    );

    setState(() => _cargando = false);

    if (resultado['ok'] == true) {
      if (mounted) {
        Navigator.pushReplacementNamed(context, '/inicio');
      }
    } else {
      setState(() => _error = resultado['error']);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('🔐 PassGest', style: TextStyle(fontSize: 28)),
              const SizedBox(height: 32),
              TextField(
                controller: _correoCtrl,
                decoration: const InputDecoration(
                  labelText: 'Correo',
                  border: OutlineInputBorder(),
                ),
                keyboardType: TextInputType.emailAddress,
              ),
              const SizedBox(height: 16),
              TextField(
                controller: _passCtrl,
                decoration: const InputDecoration(
                  labelText: 'Contraseña',
                  border: OutlineInputBorder(),
                ),
                obscureText: true,
              ),
              if (_error != null) ...[
                const SizedBox(height: 16),
                Text(_error!, style: const TextStyle(color: Colors.red)),
              ],
              const SizedBox(height: 24),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _cargando ? null : _iniciarSesion,
                  child: _cargando
                      ? const CircularProgressIndicator(color: Colors.white)
                      : const Text('Iniciar Sesión'),
                ),
              ),
              // Después del botón "Iniciar Sesión" agrega:
                const SizedBox(height: 16),
                TextButton.icon(
                  icon: const Icon(Icons.person_add),
                  label: const Text('¿No tienes cuenta? Crear una'),
                  onPressed: () {
                    Navigator.pushNamed(context, '/registro');
                  },
                ),
            ],
          ),
        ),
      ),
    );
  }
}