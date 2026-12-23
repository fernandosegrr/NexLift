import { AlertTriangle, Dumbbell, TrendingUp } from 'lucide-react';

// Aviso por fase del bloque activo (nunca silencioso). Compacto en chips del header.
// Clases Tailwind literales completas — el compilador no genera las interpoladas.
export const PHASE_BANNER = {
    deload: {
        title: 'Descarga',
        desc: 'Descarga (~-12% en escalones reales para facilitar recuperación)',
        Icon: AlertTriangle,
        wrapperClass: 'bg-[var(--warning)]/10 border-[var(--warning)]/20',
        titleClass: 'text-[var(--warning)]',
        descClass: 'text-[var(--warning)]/80'
    },
    intensification: {
        title: 'Intensificación',
        desc: 'Enfoque de fuerza: exige completar el rango antes de subir carga',
        Icon: TrendingUp,
        wrapperClass: 'bg-[var(--primary)]/10 border-[var(--primary)]/20',
        titleClass: 'text-[var(--primary)]',
        descClass: 'text-[var(--primary)]/80'
    },
    accumulation: {
        title: 'Acumulación',
        desc: 'Construcción de volumen con doble progresión dentro del rango',
        Icon: Dumbbell,
        wrapperClass: 'bg-[var(--primary)]/10 border-[var(--primary)]/20',
        titleClass: 'text-[var(--primary)]',
        descClass: 'text-[var(--primary)]/80'
    }
};
