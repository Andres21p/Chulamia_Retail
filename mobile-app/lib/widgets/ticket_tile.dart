// lib/widgets/ticket_tile.dart
import 'package:flutter/material.dart';
import '../models/venta.dart';

class TicketTile extends StatelessWidget {
  final Venta venta;
  final VoidCallback? onTap;

  const TicketTile({
    super.key,
    required this.venta,
    this.onTap,
  });

  IconData _iconoMetodo(String metodoDb) {
    if (metodoDb == 'tarjeta') return Icons.credit_card;
    if (metodoDb == 'efectivo') return Icons.payments_outlined;
    return Icons.qr_code_2;
  }

  @override
  Widget build(BuildContext context) {
    final esCancelada = venta.estado == 'cancelada';
    final etiquetaCliente = venta.esVip ? 'Miembro' : 'Público general';

    return Card(
      elevation: 0,
      color: Colors.white,
      clipBehavior: Clip.antiAlias,
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: const BorderSide(color: Color(0xFFEEE3E7)),
      ),
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          child: Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: venta.esVip
                      ? const Color(0xFFF3E5F5)
                      : const Color(0xFFFCE4EC),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(
                  Icons.receipt_long_outlined,
                  color: venta.esVip
                      ? const Color(0xFF6A1B4D)
                      : const Color(0xFFC2185B),
                  size: 22,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Text(
                          venta.folio,
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.bold,
                            color: Color(0xFF2D1B22),
                          ),
                        ),
                        if (esCancelada) ...[
                          const SizedBox(width: 8),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 6,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: const Color(0xFFFFEBEE),
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: const Text(
                              'Cancelada',
                              style: TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w600,
                                color: Color(0xFFC62828),
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                    const SizedBox(height: 5),
                    Wrap(
                      spacing: 6,
                      runSpacing: 4,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        Text(
                          etiquetaCliente,
                          style: TextStyle(
                            fontSize: 12.5,
                            fontWeight: venta.esVip
                                ? FontWeight.w600
                                : FontWeight.normal,
                            color: venta.esVip
                                ? const Color(0xFF6A1B4D)
                                : const Color(0xFF7A686E),
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFAF7F8),
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(
                              color: const Color(0xFFEEE3E7),
                            ),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                _iconoMetodo(venta.metodoPagoDb),
                                size: 12,
                                color: const Color(0xFF7A686E),
                              ),
                              const SizedBox(width: 4),
                              Text(
                                venta.metodoPago,
                                style: const TextStyle(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w500,
                                  color: Color(0xFF2D1B22),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    '\$${venta.total.toStringAsFixed(2)}',
                    style: TextStyle(
                      fontSize: 15.5,
                      fontWeight: FontWeight.bold,
                      color: esCancelada
                          ? const Color(0xFF7A686E)
                          : const Color(0xFF2D1B22),
                      decoration:
                          esCancelada ? TextDecoration.lineThrough : null,
                    ),
                  ),
                  const SizedBox(width: 4),
                  const Icon(
                    Icons.chevron_right,
                    size: 20,
                    color: Color(0xFF7A686E),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}