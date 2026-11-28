// lib/widgets/cobros_chart.dart
import 'dart:math' as math;
import 'package:flutter/material.dart';

class CobrosChart extends StatelessWidget {
  final double tarjeta;
  final double efectivo;
  final double transferencia;

  const CobrosChart({
    super.key,
    required this.tarjeta,
    required this.efectivo,
    required this.transferencia,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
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
              'Cobros por método',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
                color: Color(0xFF2D1B22),
              ),
            ),
            const SizedBox(height: 16),
            Row(
              children: [
                SizedBox(
                  width: 112,
                  height: 112,
                  child: CustomPaint(
                    painter: _DonutChartPainter(
                      tarjeta: tarjeta,
                      efectivo: efectivo,
                      transferencia: transferencia,
                    ),
                  ),
                ),
                const SizedBox(width: 20),
                Expanded(
                  child: Column(
                    children: [
                      _filaLeyenda(
                        color: const Color(0xFFC2185B),
                        etiqueta: 'Tarjeta',
                        porcentaje: tarjeta,
                      ),
                      const SizedBox(height: 10),
                      _filaLeyenda(
                        color: const Color(0xFF6A1B4D),
                        etiqueta: 'Efectivo',
                        porcentaje: efectivo,
                      ),
                      const SizedBox(height: 10),
                      _filaLeyenda(
                        color: const Color(0xFFF48FB1),
                        etiqueta: 'Transf. / QR',
                        porcentaje: transferencia,
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _filaLeyenda({
    required Color color,
    required String etiqueta,
    required double porcentaje,
  }) {
    return Row(
      children: [
        Container(
          width: 10,
          height: 10,
          decoration: BoxDecoration(
            color: color,
            shape: BoxShape.circle,
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            etiqueta,
            style: const TextStyle(
              fontSize: 13.5,
              color: Color(0xFF7A686E),
            ),
          ),
        ),
        Text(
          '${porcentaje.round()}%',
          style: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.bold,
            color: Color(0xFF2D1B22),
          ),
        ),
      ],
    );
  }
}

class _DonutChartPainter extends CustomPainter {
  final double tarjeta;
  final double efectivo;
  final double transferencia;

  _DonutChartPainter({
    required this.tarjeta,
    required this.efectivo,
    required this.transferencia,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final total = tarjeta + efectivo + transferencia;
    final centro = Offset(size.width / 2, size.height / 2);
    const grosor = 18.0;
    final radio = (size.width - grosor) / 2;
    final rect = Rect.fromCircle(center: centro, radius: radio);

    final paintBase = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = grosor
      ..color = const Color(0xFFFCE4EC);

    canvas.drawCircle(centro, radio, paintBase);

    if (total <= 0) return;

    final segmentos = [
      (valor: tarjeta, color: const Color(0xFFC2185B)),
      (valor: efectivo, color: const Color(0xFF6A1B4D)),
      (valor: transferencia, color: const Color(0xFFF48FB1)),
    ];

    double anguloInicio = -math.pi / 2;
    for (final seg in segmentos) {
      if (seg.valor <= 0) continue;
      final barrido = (seg.valor / total) * 2 * math.pi;
      final paint = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = grosor
        ..strokeCap = StrokeCap.butt
        ..color = seg.color;

      canvas.drawArc(rect, anguloInicio, barrido, false, paint);
      anguloInicio += barrido;
    }
  }

  @override
  bool shouldRepaint(covariant _DonutChartPainter oldDelegate) {
    return oldDelegate.tarjeta != tarjeta ||
        oldDelegate.efectivo != efectivo ||
        oldDelegate.transferencia != transferencia;
  }
}