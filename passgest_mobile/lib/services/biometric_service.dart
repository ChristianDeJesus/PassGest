import 'package:local_auth/local_auth.dart';
import 'package:shared_preferences/shared_preferences.dart';

class BiometricService {
  static final LocalAuthentication _auth = LocalAuthentication();
  static const String _prefKey = 'passgest_biometria_habilitada';

  /// Determina si el hardware del dispositivo soporta biometría y si hay huellas/rostros registrados.
  static Future<bool> puedeAutenticar() async {
    try {
      final bool puedeVerificar = await _auth.canCheckBiometrics;
      final bool esSoportado = await _auth.isDeviceSupported();
      return puedeVerificar || esSoportado;
    } catch (_) {
      return false;
    }
  }

  /// Obtiene los tipos de biometría disponibles (huella dactilar, reconocimiento facial, etc.).
  static Future<List<BiometricType>> obtenerTiposDisponibles() async {
    try {
      return await _auth.getAvailableBiometrics();
    } catch (_) {
      return [];
    }
  }

  /// Despliega el diálogo del sistema operativo para solicitar huella o Face ID.
  static Future<bool> autenticar({
    String mensaje = 'Confirma tu identidad para acceder a tu bóveda PassGest',
  }) async {
    try {
      final disponible = await puedeAutenticar();
      if (!disponible) return false;

      return await _auth.authenticate(
        localizedReason: mensaje,
        options: const AuthenticationOptions(
          stickyAuth: true,
          biometricOnly: false,
        ),
      );
    } catch (_) {
      return false;
    }
  }

  /// Retorna si el usuario tiene habilitado el desbloqueo biométrico en la configuración de la app.
  static Future<bool> estaHabilitada() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(_prefKey) ?? false;
  }

  /// Guarda la preferencia de activación/desactivación del desbloqueo biométrico.
  static Future<void> setHabilitada(bool valor) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_prefKey, valor);
  }
}
