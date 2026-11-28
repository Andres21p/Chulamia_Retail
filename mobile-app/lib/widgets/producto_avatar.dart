// lib/widgets/producto_avatar.dart
import 'package:flutter/material.dart';

class ProductoAvatar extends StatelessWidget {
  final String? fotoUrl;
  final String iniciales;
  final double size;
  final double borderRadius;

  const ProductoAvatar({
    super.key,
    required this.fotoUrl,
    required this.iniciales,
    this.size = 46,
    this.borderRadius = 12,
  });

  @override
  Widget build(BuildContext context) {
    final tieneFoto = fotoUrl != null && fotoUrl!.trim().isNotEmpty;

    return ClipRRect(
      borderRadius: BorderRadius.circular(borderRadius),
      child: Container(
        width: size,
        height: size,
        color: const Color(0xFFFCE4EC),
        alignment: Alignment.center,
        child: tieneFoto
            ? Image.network(
                fotoUrl!,
                width: size,
                height: size,
                fit: BoxFit.cover,
                errorBuilder: (_, __, ___) => _placeholderIniciales(),
              )
            : _placeholderIniciales(),
      ),
    );
  }

  Widget _placeholderIniciales() {
    return Text(
      iniciales,
      style: TextStyle(
        fontSize: size * 0.32,
        fontWeight: FontWeight.bold,
        color: const Color(0xFFC2185B),
      ),
    );
  }
}