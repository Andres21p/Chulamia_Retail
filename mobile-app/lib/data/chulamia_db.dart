// lib/data/chulamia_db.dart
import 'dart:math';
import 'package:path/path.dart';
import 'package:sqflite/sqflite.dart';
import '../models/detalle_venta.dart';
import '../models/producto.dart';
import '../models/venta.dart';

class ChulamiaDb {
  ChulamiaDb._();
  static final ChulamiaDb instancia = ChulamiaDb._();
  static const _nombreArchivo = 'chulamia_pos_v2.db';
  Database? _db;

  // IDs de sesión activa (se reemplazan al iniciar sesión / sincronizar con la API)
  String sucursalActivaId = '11111111-1111-4111-8111-111111111111';
  String turnoActivoId = '22222222-2222-4222-8222-222222222222';
  String cajeroActivoId = '33333333-3333-4333-8333-333333333333';

  static String generarUuid() {
    final rng = Random.secure();
    final bytes = List<int>.generate(16, (_) => rng.nextInt(256));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    String hex(int b) => b.toRadixString(16).padLeft(2, '0');
    final h = bytes.map(hex).join();
    return '${h.substring(0, 8)}-${h.substring(8, 12)}-'
        '${h.substring(12, 16)}-${h.substring(16, 20)}-${h.substring(20)}';
  }

  Future<Database> get _database async {
    _db ??= await _abrir();
    return _db!;
  }

  Future<Database> _abrir() async {
    final ruta = join(await getDatabasesPath(), _nombreArchivo);
    return openDatabase(
      ruta,
      version: 1,
      onCreate: (db, version) async {
        await db.execute('''
          CREATE TABLE categorias (
            id TEXT PRIMARY KEY,
            nombre TEXT NOT NULL UNIQUE,
            orden INTEGER NOT NULL DEFAULT 0,
            activa INTEGER NOT NULL DEFAULT 1
          )
        ''');

        await db.execute('''
          CREATE TABLE productos (
            id TEXT PRIMARY KEY,
            categoria_id TEXT NOT NULL,
            sku TEXT NOT NULL UNIQUE,
            codigo_barras TEXT,
            nombre TEXT NOT NULL,
            tono TEXT,
            presentacion TEXT,
            precio_normal REAL NOT NULL,
            precio_promocional REAL,
            stock_minimo INTEGER NOT NULL DEFAULT 10,
            estado TEXT NOT NULL DEFAULT 'a_la_venta'
          )
        ''');

        await db.execute('''
          CREATE TABLE existencias (
            producto_id TEXT NOT NULL,
            sucursal_id TEXT NOT NULL,
            cantidad INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (producto_id, sucursal_id)
          )
        ''');

        await db.execute('''
          CREATE TABLE ventas (
            id TEXT PRIMARY KEY,
            folio TEXT NOT NULL,
            sucursal_id TEXT NOT NULL,
            turno_id TEXT NOT NULL,
            cajero_id TEXT NOT NULL,
            estado TEXT NOT NULL DEFAULT 'completada',
            subtotal REAL NOT NULL,
            descuento_promos REAL NOT NULL DEFAULT 0,
            iva REAL NOT NULL,
            total REAL NOT NULL,
            creada_en TEXT NOT NULL,
            completada_en TEXT,
            sincronizado INTEGER NOT NULL DEFAULT 0
          )
        ''');

        await db.execute('''
          CREATE TABLE venta_items (
            id TEXT PRIMARY KEY,
            venta_id TEXT NOT NULL,
            producto_id TEXT NOT NULL,
            promocion_id TEXT,
            nombre_producto TEXT NOT NULL,
            cantidad INTEGER NOT NULL,
            precio_unitario REAL NOT NULL,
            descuento REAL NOT NULL DEFAULT 0,
            total_linea REAL NOT NULL
          )
        ''');

        await db.execute('''
          CREATE TABLE pagos (
            id TEXT PRIMARY KEY,
            venta_id TEXT NOT NULL,
            metodo TEXT NOT NULL,
            monto REAL NOT NULL,
            referencia TEXT,
            recibido REAL,
            cambio REAL,
            creado_en TEXT NOT NULL
          )
        ''');

        await db.execute('''
          CREATE TABLE cierres_caja (
            id TEXT PRIMARY KEY,
            turno_id TEXT NOT NULL UNIQUE,
            usuario_id TEXT NOT NULL,
            total_efectivo REAL NOT NULL,
            total_tarjeta REAL NOT NULL,
            total_transferencia REAL NOT NULL,
            efectivo_esperado REAL NOT NULL,
            efectivo_contado REAL NOT NULL,
            notas TEXT,
            cerrado_en TEXT NOT NULL,
            sincronizado INTEGER NOT NULL DEFAULT 0
          )
        ''');

        await _cargarDatosIniciales(db);
      },
    );
  }

  Future<void> _cargarDatosIniciales(Database db) async {
    final catLabiales = generarUuid();
    final catSkincare = generarUuid();
    final catBases = generarUuid();

    await db.insert('categorias', {'id': catLabiales, 'nombre': 'Labiales', 'orden': 1, 'activa': 1});
    await db.insert('categorias', {'id': catSkincare, 'nombre': 'Skincare', 'orden': 2, 'activa': 1});
    await db.insert('categorias', {'id': catBases, 'nombre': 'Bases & Correctores', 'orden': 3, 'activa': 1});

    final semillas = [
      (id: generarUuid(), cat: catLabiales, sku: 'SKU-LIP-8921', nombre: 'Lip Velvet Matte Rosewood', precio: 420.0, stock: 18),
      (id: generarUuid(), cat: catSkincare, sku: 'SKU-SKN-4412', nombre: 'Serum Iluminador Vit. C', precio: 680.0, stock: 8),
      (id: generarUuid(), cat: catBases, sku: 'SKU-FND-1049', nombre: 'Base Hidratante Glow SPF', precio: 560.0, stock: 12),
    ];

    for (final s in semillas) {
      await db.insert('productos', {
        'id': s.id,
        'categoria_id': s.cat,
        'sku': s.sku,
        'nombre': s.nombre,
        'precio_normal': s.precio,
        'stock_minimo': 10,
        'estado': 'a_la_venta',
      });
      await db.insert('existencias', {
        'producto_id': s.id,
        'sucursal_id': sucursalActivaId,
        'cantidad': s.stock,
      });
    }
  }

  Future<List<Producto>> obtenerProductos() async {
    final db = await _database;
    final filas = await db.rawQuery('''
      SELECT
        p.*,
        c.nombre AS categoria_nombre,
        COALESCE(e.cantidad, 0) AS cantidad
      FROM productos p
      INNER JOIN categorias c ON c.id = p.categoria_id
      LEFT JOIN existencias e
        ON e.producto_id = p.id AND e.sucursal_id = ?
      WHERE p.estado = 'a_la_venta'
      ORDER BY c.orden ASC, p.nombre ASC
    ''', [sucursalActivaId]);

    return filas.map(Producto.fromMap).toList();
  }

  Future<String> registrarVenta(Venta venta, List<DetalleVenta> items) async {
    final db = await _database;
    return db.transaction((txn) async {
      await txn.insert('ventas', venta.toMap());

      for (final item in items) {
        await txn.insert('venta_items', {
          'id': item.id.isEmpty ? generarUuid() : item.id,
          'venta_id': venta.id,
          'producto_id': item.productoId,
          'promocion_id': item.promocionId,
          'nombre_producto': item.nombreProducto,
          'cantidad': item.cantidad,
          'precio_unitario': item.precioUnitario,
          'descuento': item.descuento,
          'total_linea': item.totalLinea,
        });

        await txn.rawUpdate(
          '''
          UPDATE existencias
          SET cantidad = MAX(0, cantidad - ?)
          WHERE producto_id = ? AND sucursal_id = ?
          ''',
          [item.cantidad, item.productoId, sucursalActivaId],
        );
      }

      await txn.insert('pagos', {
        'id': generarUuid(),
        'venta_id': venta.id,
        'metodo': venta.metodoPagoDb,
        'monto': venta.total,
        'creado_en': venta.creadaEn,
      });

      return venta.id;
    });
  }

  Future<List<Venta>> obtenerVentas() async {
    final db = await _database;
    final filas = await db.rawQuery('''
      SELECT
        v.*,
        (SELECT p.metodo FROM pagos p WHERE p.venta_id = v.id LIMIT 1) AS metodo_pago
      FROM ventas v
      WHERE v.turno_id = ?
      ORDER BY v.creada_en DESC
    ''', [turnoActivoId]);

    return filas.map(Venta.fromMap).toList();
  }

  Future<List<DetalleVenta>> obtenerDetallesVenta(String ventaId) async {
    final db = await _database;
    final filas = await db.query(
      'venta_items',
      where: 'venta_id = ?',
      whereArgs: [ventaId],
    );
    return filas.map(DetalleVenta.fromMap).toList();
  }

  Future<void> cancelarVenta(String ventaId) async {
    final db = await _database;
    await db.transaction((txn) async {
      await txn.update(
        'ventas',
        {'estado': 'cancelada', 'sincronizado': 0},
        where: 'id = ?',
        whereArgs: [ventaId],
      );

      final items = await txn.query(
        'venta_items',
        where: 'venta_id = ?',
        whereArgs: [ventaId],
      );

      for (final item in items) {
        await txn.rawUpdate(
          '''
          UPDATE existencias
          SET cantidad = cantidad + ?
          WHERE producto_id = ? AND sucursal_id = ?
          ''',
          [item['cantidad'], item['producto_id'], sucursalActivaId],
        );
      }
    });
  }

  Future<void> registrarCierreCaja({
    required double efectivoContado,
    String? notas,
  }) async {
    final db = await _database;
    final ventas = await obtenerVentas();
    final activas = ventas.where((v) => v.estado == 'completada');

    double efectivo = 0;
    double tarjeta = 0;
    double transferencia = 0;

    for (final v in activas) {
      if (v.metodoPagoDb == 'efectivo') efectivo += v.total;
      if (v.metodoPagoDb == 'tarjeta') tarjeta += v.total;
      if (v.metodoPagoDb == 'transferencia_qr') transferencia += v.total;
    }

    await db.insert(
      'cierres_caja',
      {
        'id': generarUuid(),
        'turno_id': turnoActivoId,
        'usuario_id': cajeroActivoId,
        'total_efectivo': efectivo,
        'total_tarjeta': tarjeta,
        'total_transferencia': transferencia,
        'efectivo_esperado': efectivo,
        'efectivo_contado': efectivoContado,
        'notas': notas,
        'cerrado_en': DateTime.now().toIso8601String(),
        'sincronizado': 0,
      },
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }
  Future<List<DetalleVenta>> obtenerMasVendidos() async {
    final db = await _database;
    final filas = await db.rawQuery('''
      SELECT
        d.producto_id,
        d.nombre_producto,
        SUM(d.cantidad) AS cantidad,
        AVG(d.precio_unitario) AS precio_unitario,
        SUM(d.total_linea) AS total_linea
      FROM venta_items d
      INNER JOIN ventas v ON v.id = d.venta_id
      WHERE v.estado = 'completada'
      GROUP BY d.producto_id, d.nombre_producto
      ORDER BY cantidad DESC
      LIMIT 5
    ''');

    return filas
        .map(
          (f) => DetalleVenta(
            id: '',
            ventaId: '',
            productoId: (f['producto_id'] as String?) ?? '',
            nombreProducto: (f['nombre_producto'] as String?) ?? '',
            cantidad: (f['cantidad'] as num?)?.toInt() ?? 0,
            precioUnitario: (f['precio_unitario'] as num?)?.toDouble() ?? 0.0,
            totalLinea: (f['total_linea'] as num?)?.toDouble() ?? 0.0,
          ),
        )
        .toList();
  }
}