import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';

class LocalStorage {
  static const _clave = 'passgest_datos';

  static Future<List<dynamic>> leerTodo() async {
    final prefs = await SharedPreferences.getInstance();
    final String? datos = prefs.getString(_clave);
    if (datos == null) return [];
    return jsonDecode(datos) as List;
  }

  static Future<void> guardarLista(List<dynamic> lista) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_clave, jsonEncode(lista));
  }

  static Future<void> agregar(Map<String, dynamic> elemento) async {
    final lista = await leerTodo();
    elemento['_id'] = DateTime.now().millisecondsSinceEpoch.toString();
    lista.add(elemento);
    await guardarLista(lista);
  }

  static Future<void> eliminar(String id) async {
    final lista = await leerTodo();
    lista.removeWhere((e) => e['_id'] == id);
    await guardarLista(lista);
  }
}