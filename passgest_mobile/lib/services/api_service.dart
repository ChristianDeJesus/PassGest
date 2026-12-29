import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'local_storage.dart';
import 'lan_discovery_stub.dart' if (dart.library.io) 'lan_discovery_io.dart';

// 🔧 URL configurable independiente para Móvil vs Escritorio/Web
String _urlConfigurada = '';

String get _clavePrefsUrl => (!kIsWeb && defaultTargetPlatform == TargetPlatform.android)
    ? 'servidor_url_android'
    : 'servidor_url_desktop';

String get baseUrl {
  if (_urlConfigurada.isNotEmpty) return _urlConfigurada;
  // En Web / Windows / macOS / Linux / iOS apunta a localhost; en Android físico a la IP local de la PC
  if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
    return 'http://192.168.1.230:3001/api';
  }
  return 'http://localhost:3001/api';
}

class ApiService {
  static const _almacen = FlutterSecureStorage();
  static Map<String, dynamic>? _usuario;

  static String normalizarUrlApi(String raw) {
    var url = raw.trim().replaceAll(RegExp(r'/+$'), '');
    if (url.isEmpty) return '';
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'http://$url';
    }
    if (!url.endsWith('/api')) {
      url = '$url/api';
    }
    return url;
  }

  // ─── Inicializar URL del servidor y sesión guardada ───
  static Future<void> inicializarUrl() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final guardada = prefs.getString(_clavePrefsUrl) ?? prefs.getString('servidor_url');
      if (guardada != null && guardada.trim().isNotEmpty) {
        final normalizada = normalizarUrlApi(guardada);
        // En Android, si quedó localhost guardado por error sin ADB, no bloquear la app en el arranque
        if (!kIsWeb &&
            defaultTargetPlatform == TargetPlatform.android &&
            normalizada.contains('localhost')) {
          _urlConfigurada = '';
        } else {
          _urlConfigurada = normalizada;
        }
      }
      final usuarioJson = prefs.getString('usuario');
      if (usuarioJson != null && usuarioJson.isNotEmpty) {
        _usuario = jsonDecode(usuarioJson) as Map<String, dynamic>;
      }
    } catch (_) {}
  }

  static Future<void> cambiarUrlServidor(String nuevaUrl) async {
    final prefs = await SharedPreferences.getInstance();
    final urlLimpia = normalizarUrlApi(nuevaUrl);
    if (urlLimpia.isEmpty) {
      await prefs.remove(_clavePrefsUrl);
      await prefs.remove('servidor_url');
    } else {
      await prefs.setString(_clavePrefsUrl, urlLimpia);
    }
    _urlConfigurada = urlLimpia;
  }

  static String get urlServidorActual => baseUrl;

  static Future<Map<String, dynamic>> probarConexion([String? urlPersonalizada]) async {
    final urlApi = (urlPersonalizada != null && urlPersonalizada.trim().isNotEmpty)
        ? normalizarUrlApi(urlPersonalizada)
        : baseUrl;
    try {
      final res = await http
          .get(Uri.parse('$urlApi/health'))
          .timeout(const Duration(seconds: 6));
      if (res.statusCode == 200) {
        return {'ok': true, 'mensaje': 'Conexión exitosa con $urlApi'};
      }
      return {'ok': false, 'error': 'El servidor respondió con código ${res.statusCode}'};
    } catch (e) {
      final esAndroidLocalhost = !kIsWeb &&
          defaultTargetPlatform == TargetPlatform.android &&
          urlApi.contains('localhost');
      final sugerencia = esAndroidLocalhost
          ? '\n💡 En celular sin cable USB (ADB) usa "Buscar en Wi-Fi" o la IP Wi-Fi de tu PC.'
          : '';
      return {'ok': false, 'error': 'Sin respuesta en $urlApi ($e)$sugerencia'};
    }
  }

  /// Verifica si una URL base (/api) responde como servidor oficial PassGest.
  static Future<bool> _esServidorPassGest(http.Client client, String urlApi) async {
    try {
      final res = await client
          .get(Uri.parse('$urlApi/health'))
          .timeout(const Duration(milliseconds: 850));
      if (res.statusCode != 200) return false;
      final json = _decodificarJsonSeguro(res.body);
      return json['ok'] == true &&
          (json['app'] == 'PassGest' || json['status'] == 'Servidor PassGest Activo');
    } catch (_) {
      return false;
    }
  }

  /// Escanea automáticamente la red local Wi-Fi (y localhost/emulador) para encontrar el servidor aunque cambie su IP DHCP.
  static Future<String?> descubrirServidorEnRedLocal() async {
    if (kIsWeb) return null;

    final client = http.Client();
    try {
      // 1. Probar candidatos rápidos primero
      final candidatosRapidos = <String>[
        'http://192.168.1.230:3001/api',
        'http://10.0.2.2:3001/api',
        'http://localhost:3001/api',
      ];
      for (final url in candidatosRapidos) {
        if (await _esServidorPassGest(client, url)) return url;
      }

      // 2. Escanear la subred /24 activa del teléfono (ej. 192.168.1.1..254)
      final subredes = await obtenerSubredesLocales();
      for (final prefijo in subredes) {
        final urls = List<String>.generate(254, (i) => 'http://$prefijo.${i + 1}:3001/api');
        for (var i = 0; i < urls.length; i += 42) {
          final lote = urls.sublist(i, (i + 42 > urls.length) ? urls.length : i + 42);
          final resultados = await Future.wait(
            lote.map((u) async => (await _esServidorPassGest(client, u)) ? u : null),
          );
          final encontrado = resultados.whereType<String>().firstOrNull;
          if (encontrado != null) return encontrado;
        }
      }
    } finally {
      client.close();
    }
    return null;
  }

  // ─── Almacenar sesión con token e identificación del usuario ───
  static Future<void> guardarSesion(Map<String, dynamic> datos) async {
    if (datos['token'] != null) {
      final prefs = await SharedPreferences.getInstance();
      try {
        await _almacen.write(key: 'auth_token', value: datos['token']);
      } catch (_) {
        await prefs.setString('auth_token_fallback', datos['token']);
      }
      await prefs.setString('usuario', jsonEncode(datos['usuario']));
      _usuario = datos['usuario'];
    }
  }

  // ─── Leer token almacenado ───
  static Future<String?> obtenerToken() async {
    try {
      final token = await _almacen.read(key: 'auth_token');
      if (token != null && token.isNotEmpty) return token;
    } catch (_) {}
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('auth_token_fallback');
  }

  // ─── Obtener datos del usuario activo ───
  static Map<String, dynamic>? get usuarioActual => _usuario;

  static Map<String, dynamic> _decodificarJsonSeguro(String body) {
    try {
      final decoded = jsonDecode(body);
      if (decoded is Map<String, dynamic>) return decoded;
    } catch (_) {}
    return {};
  }

  static bool _esRedLocal(String url) {
    return url.contains('192.168.') ||
        url.contains('10.0.') ||
        url.contains('172.') ||
        url.contains('localhost') ||
        url.contains('127.0.0.1');
  }

  // ─── Iniciar sesión (con soporte para 2FA y auto-descubrimiento si cambió la IP Wi-Fi) ───
  static Future<Map<String, dynamic>> login(
    String correo, 
    String contrasena, {
    String? codigo2fa,
    bool reintentoAuto = true,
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
      ).timeout(const Duration(seconds: 8));

      final datos = _decodificarJsonSeguro(res.body);
      if (datos.isEmpty) {
        return {
          'ok': false,
          'error': 'Respuesta inesperada del servidor (${res.statusCode}) en $baseUrl'
        };
      }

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
      if (reintentoAuto && _esRedLocal(baseUrl)) {
        final nuevaUrl = await descubrirServidorEnRedLocal();
        if (nuevaUrl != null && nuevaUrl != baseUrl) {
          await cambiarUrlServidor(nuevaUrl);
          return login(correo, contrasena, codigo2fa: codigo2fa, reintentoAuto: false);
        }
      }
      return {'ok': false, 'error': 'Sin conexión con $baseUrl: $e'};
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

  // ─── Auditar filtraciones públicas (HIBP k-Anonymity) ───
  static Future<Map<String, dynamic>> auditarFiltraciones() async {
    final token = await obtenerToken();
    if (token == null) return {'ok': false, 'error': 'Sesión requerida'};

    try {
      final res = await http.get(
        Uri.parse('$baseUrl/passwords/filtraciones'),
        headers: {'Authorization': 'Bearer $token'},
      ).timeout(const Duration(seconds: 20));

      return jsonDecode(res.body);
    } catch (e) {
      return {'ok': false, 'error': 'No se pudo consultar HIBP: $e'};
    }
  }

  // ─── Cerrar sesión ───
  static Future<void> cerrarSesion() async {
    try {
      await _almacen.delete(key: 'auth_token');
    } catch (_) {}
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('auth_token_fallback');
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
