// lib/screens/historial_screen.dart
import 'package:flutter/material.dart';
import '../models/venta.dart';
import '../services/chulamia_api.dart';
import '../widgets/avisos.dart';
import '../widgets/ticket_tile.dart';
import 'detalle_venta_screen.dart';

class HistorialScreen extends StatefulWidget {
  const HistorialScreen({super.key});

  @override
  State<HistorialScreen> createState() => _HistorialScreenState();
}

class _HistorialScreenState extends State<HistorialScreen> {
  final _api = ChulamiaApi.instancia;
  List<Venta> _ventas = [];
  bool _cargando = true;

  @override
  void initState() {
    super.initState();
    _cargar();
  }

  Future<void> _cargar() async {
    try {
      final lista = await _api.obtenerVentas();
      if (!mounted) return;
      setState(() {
        _ventas = lista;
        _cargando = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _cargando = false);
      mostrarError(context, e);
    }
  }

  double get _totalTurno => _ventas
      .where((v) => v.estado == 'completada')
      .fold(0.0, (suma, v) => suma + v.total);

  Future<void> _abrirDetalle(Venta venta) async {
    final huboCambio = await Navigator.push<bool>(
      context,
      MaterialPageRoute(
        builder: (_) => DetalleVentaScreen(venta: venta),
      ),
    );
    if (huboCambio == true) {
      await _cargar();
    }
  }

  Future<void> _mostrarModalCierreCaja() async {
    // Los totales del arqueo los calcula el servidor a partir de la caja abierta
    ResumenTurno? resumen;
    try {
      resumen = await _api.obtenerTurnoActivo();
    } catch (e) {
      if (mounted) mostrarError(context, e);
      return;
    }
    if (!mounted) return;
    if (resumen == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('No hay una caja abierta en esta sucursal.'),
        ),
      );
      return;
    }
    final turno = resumen;

    final efectivoCtrl =
        TextEditingController(text: turno.efectivoEsperado.toStringAsFixed(2));
    final notasCtrl = TextEditingController();
    bool cerrando = false;
    String? errorCierre;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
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
            Text(
              'Cierre de Caja · Turno ${turno.turnoNombre}',
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
                color: Color(0xFF2D1B22),
              ),
            ),
            const SizedBox(height: 16),
            _filaCierre('Tickets completados', '${turno.ventasCount}'),
            _filaCierre('Cobros con Tarjeta',
                '\$${turno.totalTarjeta.toStringAsFixed(2)}'),
            _filaCierre('Cobros en Efectivo',
                '\$${turno.totalEfectivo.toStringAsFixed(2)}'),
            _filaCierre('Cobros Transf. / QR',
                '\$${turno.totalTransferencia.toStringAsFixed(2)}'),
            _filaCierre('Fondo inicial',
                '\$${turno.fondoInicial.toStringAsFixed(2)}'),
            _filaCierre('Efectivo esperado en gaveta',
                '\$${turno.efectivoEsperado.toStringAsFixed(2)}'),
            const Divider(height: 24),
            _filaCierre(
              'Total del turno',
              '\$${turno.totalVentas.toStringAsFixed(2)}',
              esTotal: true,
            ),
            const SizedBox(height: 14),
            TextField(
              controller: efectivoCtrl,
              keyboardType:
                  const TextInputType.numberWithOptions(decimal: true),
              decoration: const InputDecoration(
                labelText: 'Efectivo contado en gaveta (\$)',
                prefixIcon: Icon(Icons.payments_outlined),
              ),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: notasCtrl,
              decoration: const InputDecoration(
                labelText: 'Notas del cierre (opcional)',
                prefixIcon: Icon(Icons.notes_outlined),
              ),
            ),
            if (errorCierre != null) ...[
              const SizedBox(height: 10),
              Text(
                errorCierre!,
                style: const TextStyle(color: Color(0xFFC62828), fontSize: 13),
              ),
            ],
            const SizedBox(height: 18),
            SizedBox(
              width: double.infinity,
              height: 48,
              child: FilledButton(
                onPressed: cerrando
                    ? null
                    : () async {
                        final contado =
                            double.tryParse(efectivoCtrl.text.trim());
                        if (contado == null || contado < 0) {
                          setModalState(() => errorCierre =
                              'Escribe el efectivo contado en la gaveta.');
                          return;
                        }
                        setModalState(() {
                          cerrando = true;
                          errorCierre = null;
                        });
                        try {
                          await _api.cerrarCaja(
                            turnoId: turno.turnoId,
                            efectivoContado: contado,
                            notas: notasCtrl.text.trim().isEmpty
                                ? null
                                : notasCtrl.text.trim(),
                          );
                        } catch (e) {
                          if (ctx.mounted) {
                            setModalState(() {
                              cerrando = false;
                              errorCierre = e.toString();
                            });
                          }
                          return;
                        }
                        if (ctx.mounted) Navigator.pop(ctx);
                        if (!mounted) return;
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                            content:
                                Text('Corte de caja registrado correctamente'),
                          ),
                        );
                        await _cargar();
                      },
                child: Text(
                  cerrando ? 'Cerrando...' : 'Confirmar cierre de turno',
                  style: const TextStyle(
                      fontSize: 15, fontWeight: FontWeight.bold),
                ),
              ),
            ),
          ],
        ),
      ),
      ),
    );
  }

  Widget _filaCierre(String etiqueta, String valor, {bool esTotal = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            etiqueta,
            style: TextStyle(
              fontSize: esTotal ? 16 : 14,
              fontWeight: esTotal ? FontWeight.bold : FontWeight.normal,
              color: const Color(0xFF2D1B22),
            ),
          ),
          Text(
            valor,
            style: TextStyle(
              fontSize: esTotal ? 18 : 14,
              fontWeight: FontWeight.bold,
              color: esTotal
                  ? const Color(0xFFC2185B)
                  : const Color(0xFF2D1B22),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Padding(
          padding: EdgeInsets.fromLTRB(16, 16, 16, 12),
          child: Text(
            'Historial y Cierre de Caja',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
              color: Color(0xFF2D1B22),
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Card(
            elevation: 0,
            color: Colors.white,
            margin: EdgeInsets.zero,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
              side: const BorderSide(color: Color(0xFFEEE3E7)),
            ),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Total del turno',
                          style: TextStyle(
                            fontSize: 13,
                            color: Color(0xFF7A686E),
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '\$${_totalTurno.toStringAsFixed(2)}',
                          style: const TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.bold,
                            color: Color(0xFF2D1B22),
                          ),
                        ),
                      ],
                    ),
                  ),
                  FilledButton(
                    onPressed: _mostrarModalCierreCaja,
                    style: FilledButton.styleFrom(
                      backgroundColor: const Color(0xFF2D1B22),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 18,
                        vertical: 12,
                      ),
                    ),
                    child: const Text(
                      'Cerrar Caja',
                      style: TextStyle(
                        fontSize: 13.5,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
        const Padding(
          padding: EdgeInsets.fromLTRB(16, 16, 16, 8),
          child: Text(
            'Transacciones',
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.bold,
              color: Color(0xFF2D1B22),
            ),
          ),
        ),
        Expanded(
          child: _cargando
              ? const Center(child: CircularProgressIndicator())
              : ListView.builder(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                  itemCount: _ventas.length,
                  itemBuilder: (context, i) {
                    final venta = _ventas[i];
                    return TicketTile(
                      venta: venta,
                      onTap: () => _abrirDetalle(venta),
                    );
                  },
                ),
        ),
      ],
    );
  }
}