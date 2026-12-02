import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'local_storage.dart';

// 🔧 URL configurable con soporte para red local, emulador, web y túnel remoto
String _urlConfigurada = '';

String get baseUrl {
  if (_urlConfigurada.isNotEmpty) return _urlConfigurada;
  // En Web / Windows / macOS / Linux / iOS apunta a localhost; en Android físico a la IP local de la PC
  if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
    return 'http://192.168.1.80:3001/api';
  }
  return 'http://localhost:3001/api';
}

class ApiService {
  static const _almacen = FlutterSecureStorage();
  static Map<String, dynamic>? _usuario;

  // ─── Inicializar y gestionar URL del servidor ───
  static Future<void> inicializarUrl() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final guardada = prefs.getString('servidor_url');
      if (guardada != null && guardada.trim().isNotEmpty) {
        _urlConfigurada = guardada.trim();
      }
    } catch (_) {}
  }

  static Future<void> cambiarUrlServidor(String nuevaUrl) async {
    final prefs = await SharedPreferences.getInstance();
    final urlLimpia = nuevaUrl.trim().replaceAll(RegExp(r'/+$'), '');
    await prefs.setString('servidor_url', urlLimpia);
    _urlConfigurada = urlLimpia;
  }

  static String get urlServidorActual => baseUrl;

  // ─── Almacenar sesión con token e identificación del usuario ───
  static Future<void> guardarSesion(Map<String, dynamic> datos) async {
    if (datos['token'] != null) {
      await _almacen.write(key: 'auth_token', value: datos['token']);
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('usuario', jsonEncode(datos['usuario']));
      _usuario = datos['usuario'];
    }
  }

  // ─── Leer token almacenado ───
  static Future<String?> obtenerToken() async {
    return await _almacen.read(key: 'auth_token');
  }

  // ─── Obtener datos del usuario activo ───
  static Map<String, dynamic>? get usuarioActual => _usuario;

  // ─── Iniciar sesión (con soporte para 2FA) ───
  static Future<Map<String, dynamic>> login(
    String correo, 
    String contrasena, {
    String? codigo2fa,
  }) async {
    try {
      final body = <String, dynamic>{
        'correo': correo.trim(),
        'contrasena': contrasena,
      };
      if (codigo2fa != null && codigo2fa.isNotEmpty) {
        body['codigo2fa'] = codigo2fa.trim();
      }

      final res = await http.post(
        Uri.parse('$baseUrl/auth/login'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(body),
      ).timeout(const Duration(seconds: 15));

      final datos = jsonDecode(res.body);

      // Si el servidor requiere 2FA
      if (datos['requiere2FA'] == true) {
        return {'ok': true, 'requiere2FA': true, 'mensaje': datos['mensaje']};
      }

      if (res.statusCode == 200 && datos['token'] != null) {
        await guardarSesion(datos);
        return {'ok': true, 'usuario': datos['usuario']};
      }
      return {'ok': false, 'error': datos['error'] ?? 'Credenciales incorrectas'};
    } catch (e) {
      return {'ok': false, 'error': 'Sin conexión con el servidor: $e'};
    }
  }

  // ─── Registrar NUEVO usuario ───
  static Future<Map<String, dynamic>> registrarUsuario({
    required String nombre,
    required String correo,
    required String contrasena,
  }) async {
    try {
      final res = await http.post(
        Uri.parse('$baseUrl/auth/registro'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'nombre': nombre.trim(),
          'correo': correo.trim(),
          'contrasena': contrasena,
        }),
      ).timeout(const Duration(seconds: 15));

      final datos = jsonDecode(res.body);
      if (res.statusCode == 201 && datos['token'] != null) {
        await guardarSesion(datos);
        return {'ok': true, 'usuario': datos['usuario'], 'token': datos['token']};
      }
      return {'ok': false, 'error': datos['error'] ?? 'No se pudo registrar'};
    } catch (e) {
      return {'ok': false, 'error': 'Sin conexión: $e'};
    }
  }

  // ─── Guardar contraseña vinculada al usuario ───
  static Future<Map<String, dynamic>> guardarContrasena({
    required String servicio,
    required String usuario,
    required String contrasena,
    String notas = '',
    String categoria = 'General',
  }) async {
    final token = await obtenerToken();
    if (token == null) return {'ok': false, 'error': 'Debes iniciar sesión'};

    try {
      final res = await http.post(
        Uri.parse('$baseUrl/passwords'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'servicio': servicio,
          'usuario': usuario,
          'contrasena': contrasena,
          'notas': notas,
          'categoria': categoria,
        }),
      ).timeout(const Duration(seconds: 15));

      final datos = jsonDecode(res.body);
      return datos;
    } catch (e) {
      return {'ok': false, 'error': 'No se pudo guardar: $e'};
    }
  }

  // ─── Actualizar contraseña existente ───
  static Future<Map<String, dynamic>> actualizarContrasena(
    String id, {
    required String servicio,
    required String usuario,
    required String contrasena,
    String notas = '',
    String categoria = 'General',
  }) async {
    final token = await obtenerToken();
    if (token == null) return {'ok': false, 'error': 'Debes iniciar sesión'};

    try {
      final res = await http.put(
        Uri.parse('$baseUrl/passwords/$id'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'servicio': servicio,
          'usuario': usuario,
          'contrasena': contrasena,
          'notas': notas,
          'categoria': categoria,
        }),
      ).timeout(const Duration(seconds: 15));

      return jsonDecode(res.body);
    } catch (e) {
      return {'ok': false, 'error': 'No se pudo actualizar: $e'};
    }
  }

  // ─── Eliminar contraseña ───
  static Future<bool> eliminarContrasena(String id) async {
    final token = await obtenerToken();
    if (token == null) return false;

    try {
      final res = await http.delete(
        Uri.parse('$baseUrl/passwords/$id'),
        headers: {'Authorization': 'Bearer $token'},
      ).timeout(const Duration(seconds: 15));

      return res.statusCode == 200;
    } catch (e) {
      return false;
    }
  }

  // ─── Obtener contraseñas del usuario activo con soporte offline ───
  static Future<List<dynamic>> obtenerMisContrasenas() async {
    final token = await obtenerToken();
    if (token == null) {
      // Intentar cargar desde el almacenamiento local si no hay token o sesión activa
      return await LocalStorage.leerTodo();
    }

    try {
      final res = await http.get(
        Uri.parse('$baseUrl/passwords'),
        headers: {'Authorization': 'Bearer $token'},
      ).timeout(const Duration(seconds: 10));

      if (res.statusCode == 200) {
        final datos = jsonDecode(res.body);
        final lista = datos['datos'] as List? ?? [];
        // Guardar copia local de contingencia
        await LocalStorage.guardarLista(lista);
        return lista;
      }
      return await LocalStorage.leerTodo();
    } catch (e) {
      // En caso de caída de red o error del servidor, devolvemos la copia local
      return await LocalStorage.leerTodo();
    }
  }

  // ─── Generar contraseña segura desde el servidor ───
  static Future<String?> generarContrasena({int longitud = 16}) async {
    final token = await obtenerToken();
    try {
      final res = await http.post(
        Uri.parse('$baseUrl/passwords/generar'),
        headers: {
          'Content-Type': 'application/json',
          if (token != null) 'Authorization': 'Bearer $token',
        },
        body: jsonEncode({'longitud': longitud}),
      ).timeout(const Duration(seconds: 10));

      if (res.statusCode == 200) {
        final datos = jsonDecode(res.body);
        return datos['contrasena'];
      }
    } catch (_) {}
    return null;
  }

  // ─── Cerrar sesión ───
  static Future<void> cerrarSesion() async {
    await _almacen.delete(key: 'auth_token');
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('usuario');
    _usuario = null;
  }

  // ══════════════════════════════════════════════════════════
  // MÉTODOS EXCLUSIVOS PARA ADMINISTRADOR
  // ══════════════════════════════════════════════════════════

  static Future<List<dynamic>> obtenerTodosUsuarios() async {
    final token = await obtenerToken();
    if (token == null) throw Exception('Sesión requerida');

    try {
      final res = await http.get(
        Uri.parse('$baseUrl/admin/usuarios'),
        headers: {'Authorization': 'Bearer $token'},
      ).timeout(const Duration(seconds: 15));

      if (res.statusCode == 200) {
        final datos = jsonDecode(res.body);
        return datos['usuarios'] ?? [];
      }
      throw Exception('No autorizado');
    } catch (e) {
      throw Exception('Error al cargar usuarios: $e');
    }
  }

  static Future<Map<String, dynamic>> crearUsuario(
    String correo,
    String nombre,
    String contrasena, {
    String rol = 'usuario',
  }) async {
    final token = await obtenerToken();
    if (token == null) return {'error': 'Sesión requerida'};

    try {
      final res = await http.post(
        Uri.parse('$baseUrl/admin/usuarios'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'correo': correo.trim(),
          'nombre': nombre.trim(),
          'contrasena': contrasena,
          'rol': rol,
        }),
      ).timeout(const Duration(seconds: 15));

      return jsonDecode(res.body);
    } catch (e) {
      return {'error': 'No se pudo crear: $e'};
    }
  }

  static Future<Map<String, dynamic>> verContrasenasDeUsuario(String usuarioId) async {
    final token = await obtenerToken();
    if (token == null) return {'error': 'Sesión requerida'};

    try {
      final res = await http.get(
        Uri.parse('$baseUrl/admin/usuarios/$usuarioId/contrasenas'),
        headers: {'Authorization': 'Bearer $token'},
      ).timeout(const Duration(seconds: 15));

      return jsonDecode(res.body);
    } catch (e) {
      return {'error': 'No se pudo consultar: $e'};
    }
  }
}
