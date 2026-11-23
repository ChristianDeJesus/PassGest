import 'package:flutter_test/flutter_test.dart';
import 'package:passgest_mobile/main.dart';

void main() {
  testWidgets('Verificar que la aplicación PassGest se inicia correctamente', (WidgetTester tester) async {
    // Construir la app y lanzar el frame inicial
    await tester.pumpWidget(const MyApp());

    // Verificar que el título de inicio de sesión esté presente
    expect(find.text('🔐 PassGest'), findsOneWidget);
    expect(find.text('Iniciar Sesión'), findsOneWidget);
  });
}
