// lib/widgets/avisos.dart
import 'package:flutter/material.dart';

/// Muestra el mensaje de un error (p. ej. ApiException) en una barra inferior.
void mostrarError(BuildContext context, Object error) {
  ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(
      content: Text(error.toString()),
      backgroundColor: const Color(0xFFC62828),
    ),
  );
}
