// lib/screens/venta_screen.dart
import 'package:flutter/material.dart';
import '../data/chulamia_db.dart';
import '../models/detalle_venta.dart';
import '../models/item_carrito.dart';
import '../models/producto.dart';
import '../models/venta.dart';
import '../widgets/producto_venta_tile.dart';
import 'detalle_venta_screen.dart';

class VentaScreen extends StatefulWidget {
  const VentaScreen({super.key});

  @override
  State<VentaScreen> createState() => _VentaScreenState();
}

class _VentaScreenState extends State<VentaScreen> {
  final _db = ChulamiaDb.instancia;
  final _busquedaCtrl = TextEditingController();

  List<Producto> _productos = [];
  final List<ItemCarrito> _carrito = [];
  String _categoriaSeleccionada = 'Todos';
  bool _cargando = true;

  @override
  void initState() {
    super.initState();
    _cargar();
  }

  @override
  void dispose() {
    _busquedaCtrl.dispose();
    super.dispose();
  }

  Future<void> _cargar() async {
    final lista = await _db.obtenerProductos();
    if (!mounted) return;
    setState(() {
      _productos = lista;
      _cargando = false;
    });
  }

  List<Producto> get _productosFiltrados {
    final query = _busquedaCtrl.text.trim().toLowerCase();
    return _productos.where((p) {
      final coincideCategoria = _categoriaSeleccionada == 'Todos' ||
          p.categoria == _categoriaSeleccionada;
      final coincideTexto = query.isEmpty ||
          p.nombre.toLowerCase().contains(query) ||
          p.sku.toLowerCase().contains(query) ||
          (p.codigoBarras?.toLowerCase().contains(query) ?? false);
      return coincideCategoria && coincideTexto;
    }).toList();
  }

  int _cantidadEnCarrito(String productoId) {
    final idx = _carrito.indexWhere((item) => item.producto.id == productoId);
    return idx == -1 ? 0 : _carrito[idx].cantidad;
  }

  void _agregarAlCarrito(Producto producto) {
    setState(() {
      final idx =
          _carrito.indexWhere((item) => item.producto.id == producto.id);
      if (idx != -1) {
        if (_carrito[idx].cantidad < producto.stock) {
          _carrito[idx].cantidad++;
        }
      } else if (producto.stock > 0) {
        _carrito.add(ItemCarrito(producto: producto));
      }
    });
  }

  int get _totalArticulos =>
      _carrito.fold(0, (suma, item) => suma + item.cantidad);

  double get _subtotalCarrito =>
      _carrito.fold(0.0, (suma, item) => suma + item.subtotal);

  double get _totalEstimado => _subtotalCarrito * 1.16;

  void _mostrarFiltros() {
    final categorias = [
      'Todos',
      ..._productos.map((p) => p.categoria).toSet(),
    ];

    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Filtrar por categoría',
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.bold,
                color: Color(0xFF2D1B22),
              ),
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: categorias.map((cat) {
                return ChoiceChip(
                  label: Text(cat),
                  selected: _categoriaSeleccionada == cat,
                  selectedColor: const Color(0xFFFCE4EC),
                  onSelected: (_) {
                    setState(() => _categoriaSeleccionada = cat);
                    Navigator.pop(ctx);
                  },
                );
              }).toList(),
            ),
          ],
        ),
      ),
    );
  }

  void _mostrarModalCobro() {
    bool esVip = false;
    String metodoPago = 'Tarjeta';

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            final subtotal = _subtotalCarrito;
            final descuento = esVip ? subtotal * 0.10 : 0.0;
            final baseImponible = subtotal - descuento;
            final iva = baseImponible * 0.16;
            final total = baseImponible + iva;

            return Padding(
              padding: EdgeInsets.fromLTRB(
                20,
                20,
                20,
                MediaQuery.of(context).viewInsets.bottom + 24,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Resumen de cobro',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                          color: Color(0xFF2D1B22),
                        ),
                      ),
                      TextButton(
                        onPressed: () {
                          setState(() => _carrito.clear());
                          Navigator.pop(ctx);
                        },
                        child: const Text(
                          'Vaciar',
                          style: TextStyle(color: Color(0xFFC62828)),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxHeight: 180),
                    child: ListView.builder(
                      shrinkWrap: true,
                      itemCount: _carrito.length,
                      itemBuilder: (_, i) {
                        final item = _carrito[i];
                        return Padding(
                          padding: const EdgeInsets.symmetric(vertical: 4),
                          child: Row(
                            children: [
                              Expanded(
                                child: Text(
                                  item.producto.nombre,
                                  style: const TextStyle(fontSize: 13.5),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                              IconButton(
                                icon: const Icon(Icons.remove_circle_outline,
                                    size: 20),
                                onPressed: () {
                                  setModalState(() {
                                    if (item.cantidad > 1) {
                                      item.cantidad--;
                                    } else {
                                      _carrito.removeAt(i);
                                    }
                                  });
                                  setState(() {});
                                  if (_carrito.isEmpty) Navigator.pop(ctx);
                                },
                              ),
                              Text(
                                '${item.cantidad}',
                                style: const TextStyle(
                                    fontWeight: FontWeight.bold),
                              ),
                              IconButton(
                                icon: const Icon(Icons.add_circle_outline,
                                    size: 20),
                                onPressed: item.cantidad < item.producto.stock
                                    ? () {
                                        setModalState(() => item.cantidad++);
                                        setState(() {});
                                      }
                                    : null,
                              ),
                              SizedBox(
                                width: 70,
                                child: Text(
                                  '\$${item.subtotal.toStringAsFixed(2)}',
                                  textAlign: TextAlign.right,
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w600),
                                ),
                              ),
                            ],
                          ),
                        );
                      },
                    ),
                  ),
                  const Divider(height: 20),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    activeThumbColor: const Color(0xFF6A1B4D),
                    title: const Text(
                      'Miembro Chula VIP Oro (-10%)',
                      style:
                          TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                    ),
                    value: esVip,
                    onChanged: (val) => setModalState(() => esVip = val),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Método de pago',
                    style: TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w600,
                      color: Color(0xFF7A686E),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: ['Tarjeta', 'Efectivo', 'Transf. / QR'].map((m) {
                      final seleccionado = metodoPago == m;
                      return Expanded(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 3),
                          child: ChoiceChip(
                            label: Center(
                              child: Text(
                                m,
                                style: const TextStyle(fontSize: 12),
                              ),
                            ),
                            selected: seleccionado,
                            selectedColor: const Color(0xFFFCE4EC),
                            onSelected: (_) =>
                                setModalState(() => metodoPago = m),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                  const Divider(height: 24),
                  _filaImporte('Subtotal', subtotal),
                  if (esVip)
                    _filaImporte('Descuento Chula VIP (-10%)', -descuento),
                  _filaImporte('Impuesto IVA (16%)', iva),
                  const SizedBox(height: 6),
                  _filaImporte('Total a cobrar', total, esTotal: true),
                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    height: 48,
                    child: FilledButton(
                      onPressed: () async {
                        final ahora = DateTime.now();
                        final ventaId = ChulamiaDb.generarUuid();
                        final folio =
                            '#CH-${(1000 + ahora.millisecondsSinceEpoch % 9000)}';
                        final fechaIso = ahora.toIso8601String();

                        final nuevaVenta = Venta(
                          id: ventaId,
                          folio: folio,
                          sucursalId: _db.sucursalActivaId,
                          turnoId: _db.turnoActivoId,
                          cajeroId: _db.cajeroActivoId,
                          estado: 'completada',
                          subtotal: subtotal,
                          descuentoPromos: descuento,
                          iva: iva,
                          total: total,
                          creadaEn: fechaIso,
                          completadaEn: fechaIso,
                          metodoPagoDb: Venta.normalizarMetodoPago(metodoPago),
                        );

                        final detalles = _carrito
                            .map((item) => DetalleVenta(
                                  id: ChulamiaDb.generarUuid(),
                                  ventaId: ventaId,
                                  productoId: item.producto.id,
                                  nombreProducto: item.producto.nombre,
                                  cantidad: item.cantidad,
                                  precioUnitario: item.producto.precio,
                                  totalLinea: item.subtotal,
                                ))
                            .toList();

                        await _db.registrarVenta(nuevaVenta, detalles);

                        if (ctx.mounted) Navigator.pop(ctx);
                        setState(() => _carrito.clear());
                        await _cargar();

                        if (!mounted) return;
                        await Navigator.push(
                          this.context,
                          MaterialPageRoute(
                            builder: (_) =>
                                DetalleVentaScreen(venta: nuevaVenta),
                          ),
                        );
                      },
                      child: const Text(
                        'Confirmar cobro',
                        style: TextStyle(
                            fontSize: 15, fontWeight: FontWeight.bold),
                      ),
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  Widget _filaImporte(String etiqueta, double monto, {bool esTotal = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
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
            '${monto < 0 ? '-' : ''}\$${monto.abs().toStringAsFixed(2)}',
            style: TextStyle(
              fontSize: esTotal ? 17 : 13.5,
              fontWeight: esTotal ? FontWeight.bold : FontWeight.w600,
              color: monto < 0
                  ? const Color(0xFF2E7D32)
                  : const Color(0xFF2D1B22),
            ),
          ),
        ],
      ),
    );
  }

@override
  Widget build(BuildContext context) {
    final lista = _productosFiltrados;

    return Stack(
      children: [
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Padding(
              padding: EdgeInsets.fromLTRB(16, 16, 16, 12),
              child: Text(
                'Nueva venta',
                style: TextStyle(
                  fontFamily: 'Georgia',
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                  color: Color(0xFF2D1B22),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _busquedaCtrl,
                      onChanged: (_) => setState(() {}),
                      decoration: const InputDecoration(
                        hintText: 'Buscar o escanear SKU',
                        prefixIcon: Icon(Icons.search),
                        suffixIcon: Icon(Icons.qr_code_scanner),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  OutlinedButton.icon(
                    onPressed: _mostrarFiltros,
                    style: OutlinedButton.styleFrom(
                      backgroundColor: Colors.white,
                      foregroundColor: const Color(0xFF2D1B22),
                      side: const BorderSide(color: Color(0xFFEEE3E7)),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 14,
                      ),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                    icon: const Icon(Icons.filter_alt_outlined, size: 18),
                    label: const Text('Filtrar'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            Expanded(
              child: _cargando
                  ? const Center(child: CircularProgressIndicator())
                  : lista.isEmpty
                      ? const Center(
                          child: Text(
                            'No se encontraron productos',
                            style: TextStyle(color: Color(0xFF7A686E)),
                          ),
                        )
                      : GridView.builder(
                          padding: EdgeInsets.fromLTRB(
                            16,
                            0,
                            16,
                            _carrito.isNotEmpty ? 96 : 16,
                          ),
                          gridDelegate:
                              const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 2,
                            crossAxisSpacing: 12,
                            mainAxisSpacing: 12,
                            childAspectRatio: 0.74,
                          ),
                          itemCount: lista.length,
                          itemBuilder: (context, i) {
                            final prod = lista[i];
                            return ProductoVentaTile(
                              producto: prod,
                              cantidadEnCarrito: _cantidadEnCarrito(prod.id),
                              onAgregar: () => _agregarAlCarrito(prod),
                            );
                          },
                        ),
            ),
          ],
        ),
        if (_carrito.isNotEmpty)
          Positioned(
            left: 16,
            right: 16,
            bottom: 14,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: const Color(0xFFEEE3E7)),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.08),
                    blurRadius: 14,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Row(
                children: [
                  const Icon(
                    Icons.shopping_bag_outlined,
                    color: Color(0xFF7A686E),
                    size: 20,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          '$_totalArticulos ${_totalArticulos == 1 ? 'producto' : 'productos'}',
                          style: const TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w600,
                            color: Color(0xFF2D1B22),
                          ),
                        ),
                        Text(
                          '\$${_totalEstimado.toStringAsFixed(2)}',
                          style: const TextStyle(
                            fontFamily: 'Georgia',
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                            color: Color(0xFFC2185B),
                          ),
                        ),
                      ],
                    ),
                  ),
                  FilledButton(
                    onPressed: _mostrarModalCobro,
                    style: FilledButton.styleFrom(
                      backgroundColor: const Color(0xFFC2185B),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 24,
                        vertical: 12,
                      ),
                    ),
                    child: const Text(
                      'Cobrar',
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.bold,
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
}