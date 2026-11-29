// lib/screens/main_screen.dart
import 'package:flutter/material.dart';
import '../widgets/chulamia_header.dart';
import 'catalogo_screen.dart';
import 'dashboard_screen.dart';
import 'historial_screen.dart';
import 'venta_screen.dart';

class MainScreen extends StatefulWidget {
  const MainScreen({super.key});

  @override
  State<MainScreen> createState() => _MainScreenState();
}

class _MainScreenState extends State<MainScreen> {
  int _indiceActual = 0;

  final List<Widget> _pantallas = const [
    VentaScreen(),
    DashboardScreen(),
    CatalogoScreen(),
    HistorialScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: const ChulamiaHeader(),
      body: _pantallas[_indiceActual],
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          border: Border(
            top: BorderSide(color: Color(0xFFEEE3E7), width: 1),
          ),
        ),
        child: NavigationBar(
          selectedIndex: _indiceActual,
          onDestinationSelected: (idx) => setState(() => _indiceActual = idx),
          destinations: const [
            NavigationDestination(
              icon: Icon(Icons.point_of_sale_outlined),
              selectedIcon: Icon(Icons.point_of_sale),
              label: 'Venta',
            ),
            NavigationDestination(
              icon: Icon(Icons.analytics_outlined),
              selectedIcon: Icon(Icons.analytics),
              label: 'Dashboard',
            ),
            NavigationDestination(
              icon: Icon(Icons.inventory_2_outlined),
              selectedIcon: Icon(Icons.inventory_2),
              label: 'Catálogo',
            ),
            NavigationDestination(
              icon: Icon(Icons.receipt_long_outlined),
              selectedIcon: Icon(Icons.receipt_long),
              label: 'Historial',
            ),
          ],
        ),
      ),
    );
  }
}