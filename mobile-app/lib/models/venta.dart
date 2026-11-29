// lib/models/venta.dart
class Venta {
  final String id;
  final String folio;
  final String sucursalId;
  final String turnoId;
  final String cajeroId;
  final String estado; // 'abierta' | 'suspendida' | 'completada' | 'cancelada'
  final double subtotal;
  final double descuentoPromos;
  final double iva;
  final double total;
  final String creadaEn;
  final String? completadaEn;
  final String metodoPagoDb; // 'efectivo' | 'tarjeta' | 'transferencia_qr'
  final int sincronizado;

  const Venta({
    required this.id,
    required this.folio,
    required this.sucursalId,
    required this.turnoId,
    required this.cajeroId,
    this.estado = 'completada',
    required this.subtotal,
    this.descuentoPromos = 0.0,
    required this.iva,
    required this.total,
    required this.creadaEn,
    this.completadaEn,
    this.metodoPagoDb = 'tarjeta',
    this.sincronizado = 0,
  });

  // Getters de compatibilidad con TicketTile, Dashboard y DetalleVentaScreen
  double get descuento => descuentoPromos;
  bool get esVip => descuentoPromos > 0;
  String get tipoCliente =>
      esVip ? 'Miembro Chula VIP Oro' : 'Público general';
  String get fecha => creadaEn.split('T').first;

  String get metodoPago {
    switch (metodoPagoDb) {
      case 'efectivo':
        return 'Efectivo';
      case 'transferencia_qr':
        return 'Transf. / QR';
      default:
        return 'Tarjeta';
    }
  }

  static String normalizarMetodoPago(String etiquetaUi) {
    final m = etiquetaUi.toLowerCase();
    if (m.contains('efectivo')) return 'efectivo';
    if (m.contains('transf') || m.contains('qr')) return 'transferencia_qr';
    return 'tarjeta';
  }

  Map<String, dynamic> toMap() => {
        'id': id,
        'folio': folio,
        'sucursal_id': sucursalId,
        'turno_id': turnoId,
        'cajero_id': cajeroId,
        'estado': estado,
        'subtotal': subtotal,
        'descuento_promos': descuentoPromos,
        'iva': iva,
        'total': total,
        'creada_en': creadaEn,
        'completada_en': completadaEn ?? creadaEn,
        'sincronizado': sincronizado,
      };

  factory Venta.fromMap(Map<String, dynamic> map) => Venta(
        id: map['id'] as String,
        folio: map['folio'] as String,
        sucursalId: map['sucursal_id'] as String,
        turnoId: map['turno_id'] as String,
        cajeroId: map['cajero_id'] as String,
        estado: (map['estado'] as String?) ?? 'completada',
        subtotal: (map['subtotal'] as num).toDouble(),
        descuentoPromos: (map['descuento_promos'] as num?)?.toDouble() ?? 0.0,
        iva: (map['iva'] as num).toDouble(),
        total: (map['total'] as num).toDouble(),
        creadaEn: map['creada_en'] as String,
        completadaEn: map['completada_en'] as String?,
        metodoPagoDb: (map['metodo_pago'] as String?) ?? 'tarjeta',
        sincronizado: (map['sincronizado'] as num?)?.toInt() ?? 0,
      );
}