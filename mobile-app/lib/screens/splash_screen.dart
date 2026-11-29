// lib/screens/splash_screen.dart
import 'package:flutter/material.dart';
import '../services/chulamia_api.dart';
import 'login_screen.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _animCtrl;
  late final Animation<double> _fadeAnim;
  bool _hayError = false;

  @override
  void initState() {
    super.initState();
    _animCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 750),
    );
    _fadeAnim = CurvedAnimation(parent: _animCtrl, curve: Curves.easeOut);
    _animCtrl.forward();
    _iniciarApp();
  }

  Future<void> _iniciarApp() async {
    setState(() => _hayError = false);

    try {
      // Comprueba que el backend responda antes de pedir el inicio de sesión
      await Future.wait([
        ChulamiaApi.instancia.verificarServidor(),
        Future.delayed(const Duration(milliseconds: 1600)),
      ]);

      if (!mounted) return;
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const LoginScreen()),
      );
    } catch (_) {
      if (!mounted) return;
      setState(() => _hayError = true);
    }
  }

  @override
  void dispose() {
    _animCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFFAF7F8),
      body: SafeArea(
        child: FadeTransition(
          opacity: _fadeAnim,
          child: Center(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 32),
              child: _hayError ? _vistaError() : _vistaCargando(),
            ),
          ),
        ),
      ),
    );
  }

  Widget _vistaCargando() {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Image.asset(
          'assets/images/logo.png',
          width: 130,
          height: 130,
          fit: BoxFit.contain,
          errorBuilder: (_, _, _) => const Icon(
            Icons.auto_awesome,
            color: Color(0xFFC2185B),
            size: 64,
          ),
        ),
        const SizedBox(height: 22),
        const Text(
          'Chulamía',
          style: TextStyle(
            fontFamily: 'Georgia',
            fontSize: 34,
            fontWeight: FontWeight.bold,
            color: Color(0xFF2D1B22),
            letterSpacing: 0.5,
            height: 1.1,
          ),
        ),
        const SizedBox(height: 8),
        const Text(
          'PUNTO DE VENTA & INVENTARIO',
          style: TextStyle(
            fontSize: 11.5,
            fontWeight: FontWeight.w700,
            color: Color(0xFFC2185B),
            letterSpacing: 2.0,
          ),
        ),
        const SizedBox(height: 36),
        const SizedBox(
          width: 28,
          height: 28,
          child: CircularProgressIndicator(
            strokeWidth: 3,
            color: Color(0xFFC2185B),
          ),
        ),
      ],
    );
  }

  Widget _vistaError() {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Image.asset(
          'assets/images/place-holder.png',
          width: 220,
          height: 220,
          fit: BoxFit.contain,
          errorBuilder: (_, _, _) => const Icon(
            Icons.error_outline_rounded,
            color: Color(0xFFC2185B),
            size: 80,
          ),
        ),
        const SizedBox(height: 20),
        const Text(
          'Ocurrió un problema',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontFamily: 'Georgia',
            fontSize: 22,
            fontWeight: FontWeight.bold,
            color: Color(0xFF2D1B22),
          ),
        ),
        const SizedBox(height: 8),
        const Text(
          'No se pudo conectar con el servidor. Revisa que el backend esté encendido e inténtalo de nuevo.',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 13.5,
            color: Color(0xFF7A686E),
            height: 1.4,
          ),
        ),
        const SizedBox(height: 20),
        FilledButton(
          onPressed: _iniciarApp,
          child: const Text('Reintentar'),
        ),
      ],
    );
  }
}