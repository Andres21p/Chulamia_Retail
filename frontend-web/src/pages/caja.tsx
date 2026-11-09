//Apertura/Cierre de Turnos y Arqueo
//src/pages/caja.tsx

import { useState, useEffect } from 'react';
import { Producto, Existencia } from '../types/inventario';

export default function CajaPage() {
    const [productos, setProductos] = useState<Producto[]>([]);
    const [existencias, setExistencias] = useState<Existencia[]>([]);

}
