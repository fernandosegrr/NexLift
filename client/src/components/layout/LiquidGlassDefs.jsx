import { useEffect, useRef } from 'react';
import { installLiquidGlassEngine } from '../../utils/liquidGlassEngine';

// Contenedor SVG compartido para los filtros ópticos Liquid Glass (Ley de Snell
// sobre bisel squircle + mapa especular de 60° + dispersión cromática sutil)
// generados dinámicamente por geometría real de cada superficie `[data-liquid-lens]`.
export default function LiquidGlassDefs() {
    const defsRef = useRef(null);

    useEffect(() => {
        if (!defsRef.current) return undefined;
        return installLiquidGlassEngine(defsRef.current);
    }, []);

    return (
        <svg
            className="liquid-glass-defs"
            width="0"
            height="0"
            aria-hidden="true"
            focusable="false"
            colorInterpolationFilters="sRGB"
        >
            <defs ref={defsRef} />
        </svg>
    );
}
