// lib/screens/detalle_venta_screen.dart
import 'package:flutter/material.dart';
import '../data/chulamia_db.dart';
import '../models/detalle_venta.dart';
import '../models/producto.dart';
import '../models/venta.dart';
import '../widgets/producto_avatar.dart';

class DetalleVentaScreen extends StatefulWidget {
  final Venta venta;

  const DetalleVentaScreen({super.key, required this.venta});

  @override
  State<DetalleVentaScreen> createState() => _DetalleVentaScreenState();
}

class _DetalleVentaScreenState extends State<DetalleVentaScreen> {
  final _db = ChulamiaDb.instancia;
  List<DetalleVenta> _detalles = [];
  List<Producto> _productos = [];
  bool _cargando = true;
  late String _estadoActual;

  @override
  void initState() {
    super.initState();
    _estadoActual = widget.venta.estado;
    _cargar();
  }

  Future<void> _cargar() async {
    final lista = await _db.obtenerDetallesVenta(widget.venta.id);
    final prods = await _db.obtenerProductos();
    if (!mounted) return;
    setState(() {
      _detalles = lista;
      _productos = prods;
      _cargando = false;
    });
  }

  String? _fotoDeProducto(String productoId) {
    for (final p in _productos) {
      if (p.id == productoId) return p.fotoUrl;
    }
    return null;
  }

  Future<void> _procesarDevolucion() async {
    if (_estadoActual == 'cancelada') return;

    final confirmar = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Cancelar / Devolución'),
        content: Text(
          '¿Confirmas la devolución del ticket ${widget.venta.folio}? El stock será reingresado al inventario.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('No, mantener'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFFC62828),
            ),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Sí, devolver'),
          ),
        ],
      ),
    );

    if (confirmar != true) return;

    await _db.cancelarVenta(widget.venta.id);
    if (!mounted) return;
    setState(() => _estadoActual = 'cancelada');
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Venta cancelada y stock restaurado')),
    );
    Navigator.pop(context, true);
  }

  @override
  Widget build(BuildContext context) {
    final venta = widget.venta;
    final esCancelada = _estadoActual == 'cancelada';

    return Scaffold(
      backgroundColor: const Color(0xFFFAF7F8),
      appBar: AppBar(
        title: const Text(
          'Detalle de Venta',
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
        ),
        bottom: const PreferredSize(
          preferredSize: Size.fromHeight(1),
          child: Divider(height: 1, thickness: 1, color: Color(0xFFEEE3E7)),
        ),
      ),
      body: _cargando
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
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
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Ticket ${venta.folio}',
                              style: const TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                                color: Color(0xFF2D1B22),
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: venta.esVip
                                    ? const Color(0xFFFFF8E1)
                                    : const Color(0xFFFAF7F8),
                                borderRadius: BorderRadius.circular(20),
                                border: Border.all(
                                  color: venta.esVip
                                      ? const Color(0xFFFFD54F)
                                      : const Color(0xFFEEE3E7),
                                ),
                              ),
                              child: Text(
                                venta.tipoCliente,
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600,
                                  color: venta.esVip
                                      ? const Color(0xFF8D6E00)
                                      : const Color(0xFF7A686E),
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text(
                          '${venta.fecha} · Pago con ${venta.metodoPago}',
                          style: const TextStyle(
                            fontSize: 12.5,
                            color: Color(0xFF7A686E),
                          ),
                        ),
                        const Divider(height: 24),
                        ..._detalles.map(
                          (item) => Padding(
                            padding: const EdgeInsets.symmetric(vertical: 6),
                            child: Row(
                              children: [
                                ProductoAvatar(
                                  fotoUrl: _fotoDeProducto(item.productoId),
                                  iniciales: item.iniciales,
                                  size: 40,
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        item.nombreProducto,
                                        style: const TextStyle(
                                          fontSize: 14,
                                          fontWeight: FontWeight.w600,
                                          color: Color(0xFF2D1B22),
                                        ),
                                      ),
                                      Text(
                                        'x ${item.cantidad}',
                                        style: const TextStyle(
                                          fontSize: 12.5,
                                          color: Color(0xFF7A686E),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                Text(
                                  '\$${item.totalLinea.toStringAsFixed(2)}',
                                  style: const TextStyle(
                                    fontSize: 14,
                                    fontWeight: FontWeight.bold,
                                    color: Color(0xFF2D1B22),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                        const Divider(height: 24),
                        _filaResumen('Subtotal', venta.subtotal),
                        if (venta.descuentoPromos > 0)
                          _filaResumen(
                            'Descuento Chula VIP (-10%)',
                            -venta.descuentoPromos,
                          ),
                        _filaResumen('Impuesto IVA (16%)', venta.iva),
                        const SizedBox(height: 8),
                        _filaResumen('Total', venta.total, esTotal: true),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content:
                                  Text('Reimprimiendo ${venta.folio}...'),
                            ),
                          );
                        },
                        style: OutlinedButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: const Color(0xFF2D1B22),
                          side: const BorderSide(color: Color(0xFFEEE3E7)),
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        icon: const Icon(Icons.print_outlined, size: 18),
                        label: const Text('Reimprimir'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text(
                                'Comprobante ${venta.folio} enviado',
                              ),
                            ),
                          );
                        },
                        style: OutlinedButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: const Color(0xFF2D1B22),
                          side: const BorderSide(color: Color(0xFFEEE3E7)),
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        icon: const Icon(Icons.send_outlined, size: 18),
                        label: const Text('Enviar digital'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                if (!esCancelada)
                  TextButton.icon(
                    onPressed: _procesarDevolucion,
                    style: TextButton.styleFrom(
                      foregroundColor: const Color(0xFFC62828),
                      padding: const EdgeInsets.symmetric(vertical: 12),
                    ),
                    icon: const Icon(Icons.cancel_outlined, size: 19),
                    label: const Text(
                      'Cancelar/ Devolución',
                      style: TextStyle(fontWeight: FontWeight.w600),
                    ),
                  ),
              ],
            ),
    );
  }

  Widget _filaResumen(String etiqueta, double valor, {bool esTotal = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            etiqueta,
            style: TextStyle(
              fontSize: esTotal ? 16 : 13.5,
              fontWeight: esTotal ? FontWeight.bold : FontWeight.normal,
              color: const Color(0xFF2D1B22),
            ),
          ),
          Text(
            '${valor < 0 ? '-' : ''}\$${valor.abs().toStringAsFixed(2)}',
            style: TextStyle(
              fontSize: esTotal ? 17 : 13.5,
              fontWeight: esTotal ? FontWeight.bold : FontWeight.w600,
              color: valor < 0
                  ? const Color(0xFF2E7D32)
                  : const Color(0xFF2D1B22),
            ),
          ),
        ],
      ),
    );
  }
}