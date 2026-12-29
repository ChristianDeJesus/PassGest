import 'package:flutter/material.dart';
import '../services/api_service.dart';

class RegistroScreen extends StatefulWidget {
  const RegistroScreen({super.key});

  @override
  State<RegistroScreen> createState() => _RegistroScreenState();
}

class _RegistroScreenState extends State<RegistroScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nombreCtrl = TextEditingController();
  final _correoCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  final _confirmarCtrl = TextEditingController();
  
  bool _ocultaPass = true;
  bool _ocultaConfirmar = true;
  bool _cargando = false;

  Future<void> _registrar() async {
    if (!_formKey.currentState!.validate()) return;
    
    if (_passCtrl.text != _confirmarCtrl.text) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('❌ Las contraseñas no coinciden')),
      );
      return;
    }

    setState(() => _cargando = true);
    
    // En registro_screen.dart — línea ~34 cambia a:
final resultado = await ApiService.registrarUsuario(
  nombre: _nombreCtrl.text.trim(),
  correo: _correoCtrl.text.trim(),
  contrasena: _passCtrl.text,
);

    setState(() => _cargando = false);
    if (!mounted) return;

    if (resultado['token'] != null) {
      Navigator.pushReplacementNamed(context, '/inicio');
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('✅ Cuenta creada exitosamente')),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('❌ ${resultado['error'] ?? 'Error al registrar'}')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Crear Cuenta'),
        backgroundColor: Colors.blue,
        foregroundColor: Colors.white,
      ),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 460),
            child: Form(
              key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Icon(Icons.lock_person, size: 80, color: Colors.blue),
              const SizedBox(height: 16),
              const Text('Registro de Usuario', 
                style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 32),

              // Nombre
              TextFormField(
                controller: _nombreCtrl,
                decoration: const InputDecoration(
                  labelText: 'Nombre Completo',
                  border: OutlineInputBorder(),
                  prefixIcon: Icon(Icons.badge, size: 22),
                ),
                validator: (v) => v?.isEmpty ?? true ? 'Escribe tu nombre' : null,
              ),
              const SizedBox(height: 16),

              // Correo
              TextFormField(
                controller: _correoCtrl,
                decoration: const InputDecoration(
                  labelText: 'Correo Electrónico',
                  border: OutlineInputBorder(),
                  prefixIcon: Icon(Icons.email, size: 22),
                ),
                keyboardType: TextInputType.emailAddress,
                validator: (v) {
                  if (v?.isEmpty ?? true) return 'Escribe tu correo';
                  if (!v!.contains('@')) return 'Ingresa un correo válido';
                  return null;
                },
              ),
              const SizedBox(height: 16),

              // Contraseña
              TextFormField(
                controller: _passCtrl,
                decoration: InputDecoration(
                  labelText: 'Contraseña',
                  border: const OutlineInputBorder(),
                  prefixIcon: const Icon(Icons.key, size: 22),
                  suffixIcon: IconButton(
                    icon: Icon(
                      _ocultaPass ? Icons.visibility_off : Icons.visibility,
                      size: 22,
                    ),
                    onPressed: () => setState(() => _ocultaPass = !_ocultaPass),
                  ),
                ),
                obscureText: _ocultaPass,
                validator: (v) {
                  if (v?.isEmpty ?? true) return 'Crea una contraseña';
                  if (v!.length < 6) return 'Mínimo 6 caracteres';
                  return null;
                },
              ),
              const SizedBox(height: 16),

              // Confirmar Contraseña
              TextFormField(
                controller: _confirmarCtrl,
                decoration: InputDecoration(
                  labelText: 'Confirmar Contraseña',
                  border: const OutlineInputBorder(),
                  prefixIcon: const Icon(Icons.key_off, size: 22),
                  suffixIcon: IconButton(
                    icon: Icon(
                      _ocultaConfirmar ? Icons.visibility_off : Icons.visibility,
                      size: 22,
                    ),
                    onPressed: () => setState(() => _ocultaConfirmar = !_ocultaConfirmar),
                  ),
                ),
                obscureText: _ocultaConfirmar,
                validator: (v) => v?.isEmpty ?? true ? 'Confirma tu contraseña' : null,
              ),
              const SizedBox(height: 24),

              // Botón Registrar
              ElevatedButton.icon(
                onPressed: _cargando ? null : _registrar,
                icon: _cargando
                  ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: Colors.white))
                  : const Icon(Icons.person_add, size: 22),
                label: const Text('Crear Cuenta', style: TextStyle(fontSize: 16)),
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  backgroundColor: Colors.blue,
                  foregroundColor: Colors.white,
                ),
              ),
              const SizedBox(height: 16),

              // Ir a Login
              TextButton(
                onPressed: () => Navigator.pop(context),
                child: const Text('¿Ya tienes cuenta? Inicia Sesión'),
              ),
            ],
          ),
        ),
        ),
      ),
    ),
    );
  }
}