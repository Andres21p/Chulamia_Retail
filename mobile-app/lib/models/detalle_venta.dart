// lib/models/detalle_venta.dart
class DetalleVenta {
  final String id;
  final String ventaId;
  final String productoId;
  final String? promocionId;
  final String nombreProducto;
  final int cantidad;
  final double precioUnitario;
  final double descuento;
  final double totalLinea;

  const DetalleVenta({
    required this.id,
    required this.ventaId,
    required this.productoId,
    this.promocionId,
    required this.nombreProducto,
    required this.cantidad,
    required this.precioUnitario,
    this.descuento = 0.0,
    required this.totalLinea,
  });

  double get subtotal => totalLinea;

  String get iniciales {
    final partes = nombreProducto.trim().split(RegExp(r'\s+'));
    if (partes.length >= 2) {
      return '${partes[0][0]}${partes[1][0]}'.toUpperCase();
    }
    return nombreProducto
        .substring(0, nombreProducto.length >= 2 ? 2 : 1)
        .toUpperCase();
  }

  Map<String, dynamic> toMap() => {
        'id': id,
        'venta_id': ventaId,
        'producto_id': productoId,
        'promocion_id': promocionId,
        'nombre_producto': nombreProducto,
        'cantidad': cantidad,
        'precio_unitario': precioUnitario,
        'descuento': descuento,
        'total_linea': totalLinea,
      };

  factory DetalleVenta.fromMap(Map<String, dynamic> map) => DetalleVenta(
        id: map['id'] as String,
        ventaId: map['venta_id'] as String,
        productoId: map['producto_id'] as String,
        promocionId: map['promocion_id'] as String?,
        nombreProducto: (map['nombre_producto'] as String?) ?? '',
        cantidad: (map['cantidad'] as num).toInt(),
        precioUnitario: (map['precio_unitario'] as num).toDouble(),
        descuento: (map['descuento'] as num?)?.toDouble() ?? 0.0,
        totalLinea: (map['total_linea'] as num).toDouble(),
      );
}