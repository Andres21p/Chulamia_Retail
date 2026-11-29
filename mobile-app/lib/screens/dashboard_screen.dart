// lib/screens/dashboard_screen.dart
import 'package:flutter/material.dart';
import '../models/detalle_venta.dart';
import '../models/producto.dart';
import '../models/venta.dart';
import '../services/chulamia_api.dart';
import '../widgets/avisos.dart';
import '../widgets/cobros_chart.dart';
import '../widgets/kpi_card.dart';
import '../widgets/producto_avatar.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  final _api = ChulamiaApi.instancia;
  List<Venta> _ventas = [];
  List<Producto> _productos = [];
  Dashboard? _dashboard;
  bool _cargando = true;

  List<DetalleVenta> get _masVendidos =>
      (_dashboard?.topProductos ?? const []).take(5).toList();

  @override
  void initState() {
    super.initState();
    _cargar();
  }

  Future<void> _cargar() async {
    try {
      final resultados = await Future.wait([
        _api.obtenerVentas(),
        _api.obtenerProductos(),
        _api.obtenerDashboard(),
      ]);
      if (!mounted) return;
      setState(() {
        _ventas = resultados[0] as List<Venta>;
        _productos = resultados[1] as List<Producto>;
        _dashboard = resultados[2] as Dashboard;
        _cargando = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _cargando = false);
      mostrarError(context, e);
    }
  }

  String? _fotoDeProducto(String productoId) {
    for (final p in _productos) {
      if (p.id == productoId) return p.fotoUrl;
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    if (_cargando) {
      return const Center(child: CircularProgressIndicator());
    }

    final completadas =
        _ventas.where((v) => v.estado == 'completada').toList();
    final canceladas =
        _ventas.where((v) => v.estado == 'cancelada').toList();

    // KPIs calculados por el servidor (mismos que el dashboard web)
    final totalVentas = _dashboard?.ventasDelDia ?? 0.0;
    final ticketPromedio = _dashboard?.ticketPromedio ?? 0.0;
    final stockCritico = _dashboard?.stockCritico ?? 0;
    final piezas = _dashboard?.piezas ?? 0;
    final tickets = _dashboard?.tickets ?? 0;
    final categorias = _dashboard?.categorias ?? const [];
    final montoDevoluciones =
        canceladas.fold(0.0, (suma, v) => suma + v.total);

    double pctTarjeta = 0;
    double pctEfectivo = 0;
    double pctTransf = 0;

    if (totalVentas > 0) {
      final sumTarjeta = completadas
          .where((v) => v.metodoPagoDb == 'tarjeta')
          .fold(0.0, (s, v) => s + v.total);
      final sumEfectivo = completadas
          .where((v) => v.metodoPagoDb == 'efectivo')
          .fold(0.0, (s, v) => s + v.total);
      final sumTransf = totalVentas - sumTarjeta - sumEfectivo;

      pctTarjeta = (sumTarjeta / totalVentas) * 100;
      pctEfectivo = (sumEfectivo / totalVentas) * 100;
      pctTransf = (sumTransf / totalVentas) * 100;
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text(
          'Dashboard',
          style: TextStyle(
            fontSize: 20,
            fontWeight: FontWeight.bold,
            color: Color(0xFF2D1B22),
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: KpiCard(
                titulo: 'Ventas del día',
                valor: '\$${totalVentas.toStringAsFixed(2)}',
                subtitulo: '$tickets tickets',
                icono: Icons.payments_outlined,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: KpiCard(
                titulo: 'Ticket promedio',
                valor: '\$${ticketPromedio.toStringAsFixed(2)}',
                icono: Icons.receipt_outlined,
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              child: KpiCard(
                titulo: 'Stock crítico',
                valor: '$stockCritico',
                subtitulo: 'productos por surtir',
                icono: Icons.warning_amber_rounded,
                colorAcento: const Color(0xFFE65100),
                esAlerta: true,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: KpiCard(
                titulo: 'Piezas vendidas',
                valor: '$piezas',
                subtitulo: 'hoy',
                icono: Icons.shopping_bag_outlined,
                colorAcento: const Color(0xFF6A1B4D),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        KpiCard(
          titulo: 'Devoluciones',
          valor: '\$${montoDevoluciones.toStringAsFixed(2)}',
          subtitulo: '${canceladas.length} devoluciones en el turno',
          icono: Icons.assignment_return_outlined,
          colorAcento: const Color(0xFFC62828),
          esAlerta: canceladas.isNotEmpty,
        ),
        const SizedBox(height: 16),
        CobrosChart(
          tarjeta: pctTarjeta,
          efectivo: pctEfectivo,
          transferencia: pctTransf,
        ),
        const SizedBox(height: 16),
        Card(
          elevation: 0,
          color: Colors.white,
          margin: EdgeInsets.zero,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: Color(0xFFEEE3E7)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Ventas por categoría',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                    color: Color(0xFF2D1B22),
                  ),
                ),
                const SizedBox(height: 14),
                if (categorias.isEmpty)
                  const Text(
                    'Aún no hay ventas registradas hoy.',
                    style: TextStyle(color: Color(0xFF7A686E)),
                  )
                else
                  for (final (i, c) in categorias.indexed) ...[
                    if (i > 0) const SizedBox(height: 12),
                    _barraCategoria(c.nombre, c.porcentaje / 100),
                  ],
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          elevation: 0,
          color: Colors.white,
          margin: EdgeInsets.zero,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: Color(0xFFEEE3E7)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Más vendidos hoy',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                    color: Color(0xFF2D1B22),
                  ),
                ),
                const SizedBox(height: 8),
                if (_masVendidos.isEmpty)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 12),
                    child: Text(
                      'Aún no hay ventas registradas hoy.',
                      style: TextStyle(color: Color(0xFF7A686E)),
                    ),
                  )
                else
                  ..._masVendidos.map(
                    (item) => ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: ProductoAvatar(
                        fotoUrl: _fotoDeProducto(item.productoId),
                        iniciales: item.iniciales,
                        size: 42,
                      ),
                      title: Text(
                        item.nombreProducto,
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF2D1B22),
                        ),
                      ),
                      subtitle: Text(
                        '${item.cantidad} uds',
                        style: const TextStyle(
                          fontSize: 12.5,
                          color: Color(0xFF7A686E),
                        ),
                      ),
                      trailing: Text(
                        '\$${item.totalLinea.toStringAsFixed(2)}',
                        style: const TextStyle(
                          fontSize: 14.5,
                          fontWeight: FontWeight.bold,
                          color: Color(0xFF2D1B22),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _barraCategoria(String nombre, double porcentaje) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              nombre,
              style: const TextStyle(
                fontSize: 13.5,
                color: Color(0xFF2D1B22),
              ),
            ),
            Text(
              '${(porcentaje * 100).toInt()}%',
              style: const TextStyle(
                fontSize: 13.5,
                fontWeight: FontWeight.bold,
                color: Color(0xFF2D1B22),
              ),
            ),
          ],
        ),
        const SizedBox(height: 6),
        ClipRRect(
          borderRadius: BorderRadius.circular(6),
          child: LinearProgressIndicator(
            value: porcentaje,
            minHeight: 8,
            backgroundColor: const Color(0xFFFCE4EC),
            color: const Color(0xFFC2185B),
          ),
        ),
      ],
    );
  }
}