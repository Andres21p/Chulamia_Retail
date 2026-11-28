// lib/models/producto.dart
class Producto {
  final String id;
  final String categoriaId;
  final String categoriaNombre;
  final String sku;
  final String? codigoBarras;
  final String nombre;
  final String? tono;
  final String? presentacion;
  final double precioNormal;
  final double? precioPromocional;
  final int stockMinimo;
  final String? fotoUrl;
  final String estado;
  final int stock;

  const Producto({
    required this.id,
    required this.categoriaId,
    required this.categoriaNombre,
    required this.sku,
    this.codigoBarras,
    required this.nombre,
    this.tono,
    this.presentacion,
    required this.precioNormal,
    this.precioPromocional,
    this.stockMinimo = 10,
    this.fotoUrl,
    this.estado = 'a_la_venta',
    required this.stock,
  });

  double get precio => precioPromocional ?? precioNormal;
  String get categoria => categoriaNombre;
  bool get esStockBajo => stock <= stockMinimo;

  String get iniciales {
    final partes = nombre.trim().split(RegExp(r'\s+'));
    if (partes.length >= 2) {
      return '${partes[0][0]}${partes[1][0]}'.toUpperCase();
    }
    return nombre.substring(0, nombre.length >= 2 ? 2 : 1).toUpperCase();
  }

  Map<String, dynamic> toMap() => {
        'id': id,
        'categoria_id': categoriaId,
        'sku': sku,
        'codigo_barras': codigoBarras,
        'nombre': nombre,
        'tono': tono,
        'presentacion': presentacion,
        'precio_normal': precioNormal,
        'precio_promocional': precioPromocional,
        'stock_minimo': stockMinimo,
        'foto_url': fotoUrl,
        'estado': estado,
      };

  factory Producto.fromMap(Map<String, dynamic> map) => Producto(
        id: map['id'] as String,
        categoriaId: map['categoria_id'] as String,
        categoriaNombre: (map['categoria_nombre'] as String?) ?? 'General',
        sku: map['sku'] as String,
        codigoBarras: map['codigo_barras'] as String?,
        nombre: map['nombre'] as String,
        tono: map['tono'] as String?,
        presentacion: map['presentacion'] as String?,
        precioNormal: (map['precio_normal'] as num).toDouble(),
        precioPromocional: (map['precio_promocional'] as num?)?.toDouble(),
        stockMinimo: (map['stock_minimo'] as num?)?.toInt() ?? 0,
        fotoUrl: map['foto_url'] as String?,
        estado: (map['estado'] as String?) ?? 'a_la_venta',
        stock: (map['cantidad'] as num?)?.toInt() ?? 0,
      );
}