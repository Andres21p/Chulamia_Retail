// lib/services/sync_service.dart
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:sqflite/sqflite.dart';

class SyncService {
  final String baseUrl;
  final String token;

  SyncService({required this.baseUrl, required this.token});

  Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer $token',
      };
  Future<void> descargarCatalogo(Database db, String sucursalId) async {
    final res = await http.get(
      Uri.parse('$baseUrl/pos/catalogo?sucursal_id=$sucursalId'),
      headers: _headers,
    );
    if (res.statusCode != 200) return;

    final data = jsonDecode(res.body) as Map<String, dynamic>;
    await db.transaction((txn) async {
      for (final cat in (data['categorias'] as List)) {
        await txn.insert(
          'categorias',
          {
            'id': cat['id'],
            'nombre': cat['nombre'],
            'orden': cat['orden'] ?? 0,
            'activa': (cat['activa'] == true || cat['activa'] == 1) ? 1 : 0,
          },
          conflictAlgorithm: ConflictAlgorithm.replace,
        );
      }

      for (final prod in (data['productos'] as List)) {
        await txn.insert(
          'productos',
          {
            'id': prod['id'],
            'categoria_id': prod['categoria_id'],
            'sku': prod['sku'],
            'codigo_barras': prod['codigo_barras'],
            'nombre': prod['nombre'],
            'tono': prod['tono'],
            'presentacion': prod['presentacion'],
            'precio_normal': prod['precio_normal'],
            'precio_promocional': prod['precio_promocional'],
            'stock_minimo': prod['stock_minimo'] ?? 0,
            'estado': prod['estado'] ?? 'a_la_venta',
          },
          conflictAlgorithm: ConflictAlgorithm.replace,
        );
      }

      for (final ex in (data['existencias'] as List)) {
        await txn.insert(
          'existencias',
          {
            'producto_id': ex['producto_id'],
            'sucursal_id': ex['sucursal_id'],
            'cantidad': ex['cantidad'],
          },
          conflictAlgorithm: ConflictAlgorithm.replace,
        );
      }
    });
  }

  // 2. Sube ventas locales pendientes con sus venta_items y pagos
  Future<void> subirVentasPendientes(Database db) async {
    final pendientes = await db.query(
      'ventas',
      where: 'sincronizado = ?',
      whereArgs: [0],
    );

    for (final v in pendientes) {
      final ventaId = v['id'] as String;
      final items = await db.query(
        'venta_items',
        where: 'venta_id = ?',
        whereArgs: [ventaId],
      );
      final pagos = await db.query(
        'pagos',
        where: 'venta_id = ?',
        whereArgs: [ventaId],
      );

      final payload = {
        'venta': {
          'id': v['id'],
          'folio': v['folio'],
          'sucursal_id': v['sucursal_id'],
          'turno_id': v['turno_id'],
          'cajero_id': v['cajero_id'],
          'estado': v['estado'],
          'subtotal': v['subtotal'],
          'descuento_promos': v['descuento_promos'],
          'iva': v['iva'],
          'total': v['total'],
          'creada_en': v['creada_en'],
          'completada_en': v['completada_en'],
        },
        'items': items
            .map((i) => {
                  'id': i['id'],
                  'venta_id': i['venta_id'],
                  'producto_id': i['producto_id'],
                  'promocion_id': i['promocion_id'],
                  'cantidad': i['cantidad'],
                  'precio_unitario': i['precio_unitario'],
                  'descuento': i['descuento'],
                  'total_linea': i['total_linea'],
                })
            .toList(),
        'pagos': pagos,
      };

      final res = await http.post(
        Uri.parse('$baseUrl/pos/ventas/sync'),
        headers: _headers,
        body: jsonEncode(payload),
      );

      if (res.statusCode == 200 || res.statusCode == 201) {
        await db.update(
          'ventas',
          {'sincronizado': 1},
          where: 'id = ?',
          whereArgs: [ventaId],
        );
      }
    }
  }
}