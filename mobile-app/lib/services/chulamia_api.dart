// lib/services/chulamia_api.dart
//
// Cliente del backend de Chulamía (el mismo Express + MySQL que usa la web).
// Todos los datos que muestra la app vienen de aquí, así la app y la web
// siempre ven la misma información.
import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/detalle_venta.dart';
import '../models/producto.dart';
import '../models/venta.dart';

/// Error devuelto por la API con un mensaje listo para mostrar al usuario.
class ApiException implements Exception {
  final int? status;
  final String mensaje;
  const ApiException(this.mensaje, {this.status});

  bool get sesionExpirada => status == 401;

  @override
  String toString() => mensaje;
}

class UsuarioSesion {
  final String id;
  final String nombre;
  final String email;
  final String rol;
  final String? sucursalId;
  final String? sucursalNombre;

  const UsuarioSesion({
    required this.id,
    required this.nombre,
    required this.email,
    required this.rol,
    this.sucursalId,
    this.sucursalNombre,
  });

  factory UsuarioSesion.fromJson(Map<String, dynamic> j) => UsuarioSesion(
        id: j['id'] as String,
        nombre: j['nombre'] as String,
        email: j['email'] as String,
        rol: j['rol'] as String,
        sucursalId: j['sucursal_id'] as String?,
        sucursalNombre: j['sucursal_nombre'] as String?,
      );
}

/// Caja (turno) abierta y sus totales, calculados por el servidor.
class ResumenTurno {
  final String turnoId;
  final String turnoNombre;
  final double fondoInicial;
  final int ventasCount;
  final double totalVentas;
  final double totalEfectivo;
  final double totalTarjeta;
  final double totalTransferencia;
  final double efectivoEsperado;

  const ResumenTurno({
    required this.turnoId,
    required this.turnoNombre,
    required this.fondoInicial,
    required this.ventasCount,
    required this.totalVentas,
    required this.totalEfectivo,
    required this.totalTarjeta,
    required this.totalTransferencia,
    required this.efectivoEsperado,
  });

  factory ResumenTurno.fromJson(Map<String, dynamic> j) {
    final turno = j['turno'] as Map<String, dynamic>;
    return ResumenTurno(
      turnoId: turno['id'] as String,
      turnoNombre: turno['nombre'] as String,
      fondoInicial: ChulamiaApi.aDouble(turno['fondo_inicial']),
      ventasCount: ChulamiaApi.aInt(j['ventas_count']),
      totalVentas: ChulamiaApi.aDouble(j['total_ventas']),
      totalEfectivo: ChulamiaApi.aDouble(j['total_efectivo']),
      totalTarjeta: ChulamiaApi.aDouble(j['total_tarjeta']),
      totalTransferencia: ChulamiaApi.aDouble(j['total_transferencia']),
      efectivoEsperado: ChulamiaApi.aDouble(j['efectivo_esperado']),
    );
  }
}

class CategoriaVendida {
  final String nombre;
  final int unidades;
  final double total;
  final int porcentaje;

  const CategoriaVendida({
    required this.nombre,
    required this.unidades,
    required this.total,
    required this.porcentaje,
  });
}

/// Métricas del día de la sucursal (mismo cálculo que el dashboard web).
class Dashboard {
  final double ventasDelDia;
  final int tickets;
  final int piezas;
  final double ticketPromedio;
  final int stockCritico;
  final List<DetalleVenta> topProductos;
  final List<CategoriaVendida> categorias;

  const Dashboard({
    required this.ventasDelDia,
    required this.tickets,
    required this.piezas,
    required this.ticketPromedio,
    required this.stockCritico,
    required this.topProductos,
    required this.categorias,
  });
}

class ChulamiaApi {
  ChulamiaApi._();
  static final ChulamiaApi instancia = ChulamiaApi._();

  /// URL del backend. En el emulador de Android, 10.0.2.2 es la PC anfitriona.
  /// En un celular físico se cambia al correr la app:
  ///   flutter run --dart-define=API_URL=http://192.168.x.x:3000/api
  static const String baseUrl = String.fromEnvironment(
    'API_URL',
    defaultValue: 'http://10.0.2.2:3000/api',
  );

  static const _timeout = Duration(seconds: 15);

  String? _token;
  UsuarioSesion? usuario;

  /// Sucursal con la que trabaja la app (la del usuario, o la primera si es admin sin sucursal).
  String? sucursalId;
  String? sucursalNombre;

  bool get haySesion => _token != null && usuario != null;

  // ---------- Conversión de valores (MySQL manda los DECIMAL como texto) ----------

  static double aDouble(Object? v) {
    if (v == null) return 0.0;
    if (v is num) return v.toDouble();
    return double.tryParse(v.toString()) ?? 0.0;
  }

  static double? aDoubleONull(Object? v) => v == null ? null : aDouble(v);

  static int aInt(Object? v) {
    if (v == null) return 0;
    if (v is num) return v.toInt();
    return int.tryParse(v.toString()) ?? double.tryParse(v.toString())?.toInt() ?? 0;
  }

  /// El servidor manda fechas como "AAAA-MM-DD HH:MM:SS" (hora local del servidor).
  static String aFechaIso(Object? v) {
    if (v == null) return '';
    return v.toString().replaceFirst(' ', 'T');
  }

  // ---------- HTTP ----------

  Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        if (_token != null) 'Authorization': 'Bearer $_token',
      };

  Future<dynamic> _enviar(Future<http.Response> Function() peticion) async {
    http.Response res;
    try {
      res = await peticion().timeout(_timeout);
    } catch (_) {
      throw const ApiException(
        'No se pudo conectar con el servidor. Revisa que el backend esté encendido.',
      );
    }

    dynamic cuerpo;
    if (res.body.isNotEmpty) {
      try {
        cuerpo = jsonDecode(utf8.decode(res.bodyBytes));
      } catch (_) {
        cuerpo = null;
      }
    }

    if (res.statusCode >= 200 && res.statusCode < 300) return cuerpo;

    final mensaje = (cuerpo is Map && cuerpo['mensaje'] is String)
        ? cuerpo['mensaje'] as String
        : 'El servidor respondió con un error (${res.statusCode}).';
    if (res.statusCode == 401) cerrarSesion();
    throw ApiException(mensaje, status: res.statusCode);
  }

  Uri _uri(String ruta, [Map<String, String>? query]) =>
      Uri.parse('$baseUrl$ruta').replace(queryParameters: query);

  Future<dynamic> _get(String ruta, [Map<String, String>? query]) =>
      _enviar(() => http.get(_uri(ruta, query), headers: _headers));

  Future<dynamic> _post(String ruta, Object cuerpo) => _enviar(
        () => http.post(_uri(ruta), headers: _headers, body: jsonEncode(cuerpo)),
      );

  Map<String, String> get _querySucursal =>
      sucursalId == null ? {} : {'sucursalId': sucursalId!};

  // ---------- Sesión ----------

  /// Lanza ApiException si el backend no responde.
  Future<void> verificarServidor() => _get('/health');

  Future<void> iniciarSesion(String email, String password) async {
    final datos = await _post('/auth/login', {
      'email': email.trim(),
      'password': password,
    }) as Map<String, dynamic>;

    _token = datos['token'] as String;
    usuario = UsuarioSesion.fromJson(datos['usuario'] as Map<String, dynamic>);
    sucursalId = usuario!.sucursalId;
    sucursalNombre = usuario!.sucursalNombre;

    // Admin sin sucursal asignada: se usa la primera para consultar
    if (sucursalId == null) {
      final sucursales = await _get('/sucursales') as List;
      if (sucursales.isNotEmpty) {
        final s = sucursales.first as Map<String, dynamic>;
        sucursalId = s['id'] as String;
        sucursalNombre = s['nombre'] as String;
      }
    }
  }

  void cerrarSesion() {
    _token = null;
    usuario = null;
    sucursalId = null;
    sucursalNombre = null;
  }

  // ---------- Catálogo ----------

  /// Productos que se pueden vender (no descontinuados) con el stock de la sucursal.
  Future<List<Producto>> obtenerProductos() async {
    final resultados = await Future.wait([
      _get('/productos'),
      if (sucursalId != null) _get('/inventario/$sucursalId') else Future.value([]),
    ]);

    final stockPorProducto = <String, int>{
      for (final e in (resultados[1] as List))
        (e as Map<String, dynamic>)['producto_id'] as String: aInt(e['cantidad']),
    };

    return (resultados[0] as List)
        .cast<Map<String, dynamic>>()
        .where((p) => p['estado'] != 'descontinuado')
        .map(
          (p) => Producto(
            id: p['id'] as String,
            categoriaId: p['categoria_id'] as String,
            categoriaNombre: (p['categoria_nombre'] as String?) ?? 'General',
            sku: p['sku'] as String,
            codigoBarras: p['codigo_barras'] as String?,
            nombre: p['nombre'] as String,
            tono: p['tono'] as String?,
            presentacion: p['presentacion'] as String?,
            precioNormal: aDouble(p['precio_normal']),
            // Sin promociones por ahora: se cobra siempre el precio normal (igual que el servidor)
            precioPromocional: null,
            stockMinimo: aInt(p['stock_minimo']),
            fotoUrl: p['foto_url'] as String?,
            estado: (p['estado'] as String?) ?? 'a_la_venta',
            stock: stockPorProducto[p['id']] ?? 0,
          ),
        )
        .toList()
      ..sort((a, b) {
        final c = a.categoriaNombre.compareTo(b.categoriaNombre);
        return c != 0 ? c : a.nombre.compareTo(b.nombre);
      });
  }

  // ---------- Ventas ----------

  /// Cobra en la caja abierta de la sucursal. Precios, total y folio los decide el servidor.
  Future<Venta> registrarVenta({
    required List<({String productoId, int cantidad})> items,
    required String metodoPago,
    required double total,
  }) async {
    final datos = await _post('/ventas', {
      'items': [
        for (final i in items) {'producto_id': i.productoId, 'cantidad': i.cantidad},
      ],
      'pagos': [
        {'metodo': metodoPago, 'monto': total},
      ],
    }) as Map<String, dynamic>;

    return _ventaDeTicket(datos['ticket'] as Map<String, dynamic>);
  }

  /// Ventas de hoy de la sucursal.
  Future<List<Venta>> obtenerVentas() async {
    final lista = await _get('/ventas', _querySucursal) as List;
    return lista.cast<Map<String, dynamic>>().map((v) {
      final metodos = (v['metodos'] as List?)?.cast<String>() ?? const [];
      final total = aDouble(v['total']);
      final fecha = aFechaIso(v['creada_en']);
      return Venta(
        id: v['id'] as String,
        folio: v['folio'] as String,
        sucursalId: sucursalId ?? '',
        turnoId: '',
        cajeroId: '',
        estado: (v['estado'] as String?) ?? 'completada',
        subtotal: total,
        iva: 0,
        total: total,
        creadaEn: fecha,
        completadaEn: fecha,
        metodoPagoDb: metodos.isNotEmpty ? metodos.first : 'efectivo',
        sincronizado: 1,
      );
    }).toList();
  }

  Future<List<DetalleVenta>> obtenerDetallesVenta(String ventaId) async {
    final ticket = await _get('/ventas/$ventaId') as Map<String, dynamic>;
    return _detallesDeTicket(ticket);
  }

  Venta _ventaDeTicket(Map<String, dynamic> t) {
    final total = aDouble(t['total']);
    final fecha = aFechaIso(t['completada_en']);
    final pagos = (t['pagos'] as List?)?.cast<Map<String, dynamic>>() ?? const [];
    return Venta(
      id: t['id'] as String,
      folio: t['folio'] as String,
      sucursalId: t['sucursal_id'] as String,
      turnoId: t['turno_id'] as String,
      cajeroId: t['cajero_id'] as String,
      estado: (t['estado'] as String?) ?? 'completada',
      subtotal: total,
      iva: 0,
      total: total,
      creadaEn: fecha,
      completadaEn: fecha,
      metodoPagoDb: pagos.isNotEmpty ? pagos.first['metodo'] as String : 'efectivo',
      sincronizado: 1,
    );
  }

  List<DetalleVenta> _detallesDeTicket(Map<String, dynamic> t) {
    final ventaId = t['id'] as String;
    return ((t['items'] as List?) ?? const [])
        .cast<Map<String, dynamic>>()
        .map(
          (i) => DetalleVenta(
            id: '${ventaId}_${i['producto_id']}',
            ventaId: ventaId,
            productoId: i['producto_id'] as String,
            nombreProducto: i['nombre'] as String,
            cantidad: aInt(i['cantidad']),
            precioUnitario: aDouble(i['precio_unitario']),
            totalLinea: aDouble(i['total_linea']),
          ),
        )
        .toList();
  }

  // ---------- Caja ----------

  /// Caja abierta de la sucursal con sus totales, o null si está cerrada.
  Future<ResumenTurno?> obtenerTurnoActivo() async {
    final datos = await _get('/turnos/activo', _querySucursal);
    return datos == null ? null : ResumenTurno.fromJson(datos as Map<String, dynamic>);
  }

  Future<void> cerrarCaja({
    required String turnoId,
    required double efectivoContado,
    String? notas,
  }) async {
    await _post('/turnos/$turnoId/cerrar', {
      'efectivo_contado': efectivoContado,
      'notas': notas,
    });
  }

  // ---------- Dashboard ----------

  Future<Dashboard> obtenerDashboard() async {
    final d = await _get('/dashboard', _querySucursal) as Map<String, dynamic>;
    return Dashboard(
      ventasDelDia: aDouble(d['ventas_del_dia']),
      tickets: aInt(d['tickets']),
      piezas: aInt(d['piezas']),
      ticketPromedio: aDouble(d['ticket_promedio']),
      stockCritico: aInt(d['stock_critico']),
      topProductos: ((d['top_productos'] as List?) ?? const [])
          .cast<Map<String, dynamic>>()
          .map((p) {
        final unidades = aInt(p['unidades']);
        final total = aDouble(p['total']);
        return DetalleVenta(
          id: '',
          ventaId: '',
          productoId: p['id'] as String,
          nombreProducto: p['nombre'] as String,
          cantidad: unidades,
          precioUnitario: unidades > 0 ? total / unidades : 0,
          totalLinea: total,
        );
      }).toList(),
      categorias: ((d['categorias'] as List?) ?? const [])
          .cast<Map<String, dynamic>>()
          .map(
            (c) => CategoriaVendida(
              nombre: c['nombre'] as String,
              unidades: aInt(c['unidades']),
              total: aDouble(c['total']),
              porcentaje: aInt(c['porcentaje']),
            ),
          )
          .toList(),
    );
  }
}
