// lib/widgets/producto_venta_tile.dart
import 'package:flutter/material.dart';
import '../models/producto.dart';

class ProductoVentaTile extends StatelessWidget {
  final Producto producto;
  final int cantidadEnCarrito;
  final VoidCallback onAgregar;

  const ProductoVentaTile({
    super.key,
    required this.producto,
    this.cantidadEnCarrito = 0,
    required this.onAgregar,
  });

  @override
  Widget build(BuildContext context) {
    final sinStock = producto.stock <= cantidadEnCarrito;
    final tieneFoto =
        producto.fotoUrl != null && producto.fotoUrl!.trim().isNotEmpty;

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFEEE3E7)),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF2D1B22).withValues(alpha: 0.03),
            blurRadius: 8,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      padding: const EdgeInsets.all(10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Cuadro superior rosa suave con la imagen de la API
          Expanded(
            child: Stack(
              children: [
                Container(
                  width: double.infinity,
                  decoration: BoxDecoration(
                    color: const Color(0xFFFCEEF2),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: tieneFoto
                      ? Image.network(
                          producto.fotoUrl!,
                          fit: BoxFit.cover,
                          width: double.infinity,
                          height: double.infinity,
                          errorBuilder: (_, _, _) => _placeholderIniciales(),
                        )
                      : _placeholderIniciales(),
                ),
                if (cantidadEnCarrito > 0)
                  Positioned(
                    top: 8,
                    right: 8,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFF6A1B4D),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        '$cantidadEnCarrito',
                        style: const TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.bold,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  ),
                if (producto.esStockBajo)
                  Positioned(
                    top: 8,
                    left: 8,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 7,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFFF3E0),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        'Disp: ${producto.stock}',
                        style: const TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.bold,
                          color: Color(0xFFE65100),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 10),
          // Nombre del producto (2 líneas fijas para alinear las tarjetas)
          SizedBox(
            height: 38,
            child: Text(
              producto.nombre,
              style: const TextStyle(
                fontSize: 13.5,
                fontWeight: FontWeight.w600,
                color: Color(0xFF2D1B22),
                height: 1.25,
              ),
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
          ),
          const SizedBox(height: 8),
          // Precio a la izquierda y botón magenta '+' a la derecha
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              Text(
                '\$${producto.precio.toStringAsFixed(2)}',
                style: const TextStyle(
                  fontSize: 15.5,
                  fontWeight: FontWeight.bold,
                  color: Color(0xFF2D1B22),
                ),
              ),
              SizedBox(
                width: 38,
                height: 38,
                child: FilledButton(
                  onPressed: sinStock ? null : onAgregar,
                  style: FilledButton.styleFrom(
                    backgroundColor: const Color(0xFFC2185B),
                    disabledBackgroundColor: const Color(0xFFEEE3E7),
                    foregroundColor: Colors.white,
                    padding: EdgeInsets.zero,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  child: const Icon(Icons.add, size: 22),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _placeholderIniciales() {
    return Center(
      child: Text(
        producto.iniciales,
        style: const TextStyle(
          fontSize: 22,
          fontWeight: FontWeight.bold,
          color: Color(0xFFC2185B),
        ),
      ),
    );
  }
}