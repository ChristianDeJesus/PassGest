import 'package:flutter/material.dart';
import 'screens/login_screen.dart';
import 'screens/home_screen.dart';
import 'screens/formulario_agregar.dart';
import 'screens/registro_screen.dart';
import 'screens/admin_panel_screen.dart';
import 'services/api_service.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await ApiService.inicializarUrl();
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'PassGest',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.blue),
        useMaterial3: true,
      ),
      debugShowCheckedModeBanner: false,
      home: const PantallaLogin(),
      routes: {
        '/login': (context) => const PantallaLogin(),
        '/inicio': (context) => const HomeScreen(),
        '/agregar': (context) => const FormularioAgregar(),
        '/registro': (context) => const RegistroScreen(),
        '/admin': (context) => const AdminPanelScreen(),
      },
    );
  }
}
