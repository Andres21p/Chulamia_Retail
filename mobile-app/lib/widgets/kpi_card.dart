// lib/widgets/kpi_card.dart
import 'package:flutter/material.dart';

class KpiCard extends StatelessWidget {
  final String titulo;
  final String valor;
  final String? subtitulo;
  final String? badge;
  final IconData? icono;
  final Color colorAcento;
  final bool esAlerta;

  const KpiCard({
    super.key,
    required this.titulo,
    required this.valor,
    this.subtitulo,
    this.badge,
    this.icono,
    this.colorAcento = const Color(0xFFC2185B),
    this.esAlerta = false,
  });

  @override
  Widget build(BuildContext context) {
    final colorFondoBadge =
        esAlerta ? const Color(0xFFFFF3E0) : const Color(0xFFE8F5E9);
    final colorTextoBadge =
        esAlerta ? const Color(0xFFE65100) : const Color(0xFF2E7D32);

    return Card(
      elevation: 0,
      color: Colors.white,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: const BorderSide(color: Color(0xFFEEE3E7)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    titulo,
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w500,
                      color: Color(0xFF7A686E),
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                if (icono != null) ...[
                  const SizedBox(width: 6),
                  Container(
                    padding: const EdgeInsets.all(6),
                    decoration: BoxDecoration(
                      color: colorAcento.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Icon(
                      icono,
                      size: 16,
                      color: colorAcento,
                    ),
                  ),
                ],
              ],
            ),
            const SizedBox(height: 10),
            Text(
              valor,
              style: const TextStyle(
                fontSize: 21,
                fontWeight: FontWeight.bold,
                color: Color(0xFF2D1B22),
                letterSpacing: -0.3,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
            if (subtitulo != null || badge != null) ...[
              const SizedBox(height: 6),
              if (subtitulo != null)
                Text(
                  subtitulo!,
                  style: const TextStyle(
                    fontSize: 12,
                    color: Color(0xFF7A686E),
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              if (badge != null)
                Container(
                  margin: EdgeInsets.only(top: subtitulo != null ? 4 : 0),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: colorFondoBadge,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    badge!,
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w600,
                      color: colorTextoBadge,
                    ),
                  ),
                ),
            ],
          ],
        ),
      ),
    );
  }
}