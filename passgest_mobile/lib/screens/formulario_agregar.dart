import 'package:flutter/material.dart';
import '../services/api_service.dart';

class FormularioAgregar extends StatefulWidget {
  final Map<String, dynamic>? itemExistente;
  const FormularioAgregar({super.key, this.itemExistente});

  @override
  State<FormularioAgregar> createState() => _FormularioAgregarState();
}

class _FormularioAgregarState extends State<FormularioAgregar> {
  final _formKey = GlobalKey<FormState>();
  late TextEditingController _servicioCtrl;
  late TextEditingController _usuarioCtrl;
  late TextEditingController _passCtrl;
  late TextEditingController _notasCtrl;
  String _categoria = 'General';
  
  double _longitud = 16;
  bool _ocultaPass = true;
  bool _cargando = false;

  final List<String> _categorias = [
    'General',
    'Redes Sociales',
    'Trabajo',
    'Finanzas',
    'Streaming',
    'Juegos'
  ];

  @override
  void initState() {
    super.initState();
    final item = widget.itemExistente;
    _servicioCtrl = TextEditingController(text: item?['servicio'] ?? item?['nombre'] ?? '');
    _usuarioCtrl = TextEditingController(text: item?['usuario'] ?? item?['correo'] ?? '');
    _passCtrl = TextEditingController(text: item?['contrasena'] ?? '');
    _notasCtrl = TextEditingController(text: item?['notas'] ?? '');
    if (item?['categoria'] != null && _categorias.contains(item!['categoria'])) {
      _categoria = item['categoria'];
    }
  }

  @override
  void dispose() {
    _servicioCtrl.dispose();
    _usuarioCtrl.dispose();
    _passCtrl.dispose();
    _notasCtrl.dispose();
    super.dispose();
  }

  // Generar contraseña aleatoria
  void _generarContrasena() {
    const caracteres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#\$%^&*()_-+=';
    final aleatorio = List.generate(
      _longitud.toInt(), 
      (_) => caracteres[(DateTime.now().microsecond * 17) % caracteres.length]
    ).join();
    setState(() => _passCtrl.text = aleatorio);
  }

  Future<void> _guardar() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() => _cargando = true);
    
    Map<String, dynamic> resultado;
    final esEdicion = widget.itemExistente != null;

    if (esEdicion) {
      resultado = await ApiService.actualizarContrasena(
        widget.itemExistente!['_id'],
        servicio: _servicioCtrl.text.trim(),
        usuario: _usuarioCtrl.text.trim(),
        contrasena: _passCtrl.text,
        notas: _notasCtrl.text.trim(),
        categoria: _categoria,
      );
    } else {
      resultado = await ApiService.guardarContrasena(
        servicio: _servicioCtrl.text.trim(),
        usuario: _usuarioCtrl.text.trim(),
        contrasena: _passCtrl.text,
        notas: _notasCtrl.text.trim(),
        categoria: _categoria,
      );
    }

    setState(() => _cargando = false);
    if (!mounted) return;

    if (resultado['ok'] == true || resultado['_id'] != null) {
      Navigator.pop(context, true);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            esEdicion 
                ? '✅ Contraseña actualizada correctamente' 
                : '✅ Contraseña guardada y cifrada con AES-256'
          ),
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('❌ Error: ${resultado['error'] ?? 'Desconocido'}')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final esEdicion = widget.itemExistente != null;

    return Scaffold(
      appBar: AppBar(
        title: Text(esEdicion ? 'Editar Contraseña' : 'Nueva Contraseña'),
        backgroundColor: Colors.blue[800],
        foregroundColor: Colors.white,
      ),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 520),
            child: Form(
              key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                esEdicion ? 'Modificar Registro' : 'Cifrar y Guardar', 
                style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 20),

              // Servicio
              TextFormField(
                controller: _servicioCtrl,
                decoration: const InputDecoration(
                  labelText: 'Servicio / Sitio (ej: Netflix, GitHub)',
                  border: OutlineInputBorder(),
                  prefixIcon: Icon(Icons.language),
                ),
                validator: (v) => v?.trim().isEmpty ?? true ? 'Escribe el nombre del servicio' : null,
              ),
              const SizedBox(height: 16),

              // Usuario / Correo
              TextFormField(
                controller: _usuarioCtrl,
                decoration: const InputDecoration(
                  labelText: 'Usuario / Correo Electrónico',
                  border: OutlineInputBorder(),
                  prefixIcon: Icon(Icons.person),
                ),
                validator: (v) => v?.trim().isEmpty ?? true ? 'Escribe el usuario o correo' : null,
              ),
              const SizedBox(height: 16),

              // Categoría
              DropdownButtonFormField<String>(
                initialValue: _categoria,
                decoration: const InputDecoration(
                  labelText: 'Categoría',
                  border: OutlineInputBorder(),
                  prefixIcon: Icon(Icons.category),
                ),
                items: _categorias.map((c) => DropdownMenuItem(value: c, child: Text(c))).toList(),
                onChanged: (val) {
                  if (val != null) setState(() => _categoria = val);
                },
              ),
              const SizedBox(height: 16),

              // Contraseña
              TextFormField(
                controller: _passCtrl,
                decoration: InputDecoration(
                  labelText: 'Contraseña',
                  border: const OutlineInputBorder(),
                  prefixIcon: const Icon(Icons.lock),
                  suffixIcon: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      IconButton(
                        icon: const Icon(Icons.autorenew, color: Colors.green),
                        onPressed: _generarContrasena,
                        tooltip: 'Generar aleatoria',
                      ),
                      IconButton(
                        icon: Icon(_ocultaPass ? Icons.visibility_off : Icons.visibility),
                        onPressed: () => setState(() => _ocultaPass = !_ocultaPass),
                        tooltip: 'Mostrar/Ocultar',
                      ),
                    ],
                  ),
                ),
                obscureText: _ocultaPass,
                validator: (v) => v?.isEmpty ?? true ? 'Ingresa una contraseña' : null,
              ),
              const SizedBox(height: 12),

              // Slider Longitud del generador
              Row(
                children: [
                  const Icon(Icons.tune, size: 20, color: Colors.grey),
                  const SizedBox(width: 8),
                  Text('Longitud generador: ${_longitud.toInt()}'),
                  Expanded(
                    child: Slider(
                      value: _longitud,
                      min: 8,
                      max: 32,
                      divisions: 24,
                      label: '${_longitud.toInt()}',
                      onChanged: (v) => setState(() => _longitud = v),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),

              // Notas
              TextFormField(
                controller: _notasCtrl,
                decoration: const InputDecoration(
                  labelText: 'Notas adicionales (opcional)',
                  border: OutlineInputBorder(),
                  prefixIcon: Icon(Icons.note),
                  alignLabelWithHint: true,
                ),
                maxLines: 3,
              ),
              const SizedBox(height: 24),

              // Botón Guardar
              ElevatedButton.icon(
                onPressed: _cargando ? null : _guardar,
                icon: _cargando 
                  ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                  : const Icon(Icons.security),
                label: Text(
                  esEdicion ? 'Actualizar Cuenta' : 'Guardar y Cifrar', 
                  style: const TextStyle(fontSize: 16),
                ),
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  backgroundColor: Colors.blue[800],
                  foregroundColor: Colors.white,
                ),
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
