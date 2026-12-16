import 'dart:io';

/// Devuelve los prefijos /24 de las interfaces IPv4 activas del dispositivo (ej. "192.168.1").
Future<List<String>> obtenerSubredesLocales() async {
  final subredes = <String>{};
  try {
    final interfaces = await NetworkInterface.list(
      type: InternetAddressType.IPv4,
      includeLinkLocal: false,
    );
    for (final iface in interfaces) {
      for (final addr in iface.addresses) {
        if (addr.isLoopback) continue;
        final partes = addr.address.split('.');
        if (partes.length == 4) {
          subredes.add('${partes[0]}.${partes[1]}.${partes[2]}');
        }
      }
    }
  } catch (_) {}
  return subredes.toList();
}
