import { useRemoteRead } from '../app/useRemoteRead';
import { readHome } from '../features/remoteViews';
import RemoteStatus from '../components/ui/RemoteStatus';
import { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
    Flame, Target, Trophy, Calendar, Play, BookOpen, ArrowUpRight,
    ChevronRight, Dumbbell, TrendingUp, Coffee, CheckCircle2, Loader2, ArrowRight, AlertTriangle
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';
import {
    mexicoCityDateStr,
    mexicoCityLastNDays
} from '../utils/dates';
import { resolveTodayRoutineDay } from '../utils/routineDays';

// Prefetch del chunk de Workout en idle (el botón "Entrenar" no espera a bajar JS)
function prefetchWorkoutChunk() {
    import('./Workout').catch(() => {});
}

// Fase del bloque activo (viene de GET /routines/active como `phase`).
// Mismas claves que Workout — aviso visible, nunca silencioso.
const PHASE_CHIP = {
    deload: { label: 'Descarga', className: 'bg-[var(--warning)]/20 text-[var(--warning)] border-[var(--warning)]/30' },
    intensification: { label: 'Intensificación', className: 'bg-white/20 text-white border-white/30' },
    accumulation: { label: 'Acumulación', className: 'bg-white/20 text-white border-white/30' }
};

function buildConsistencyMap(payload) {
    if (!payload) return {};
    if (payload.consistencyCounts && typeof payload.consistencyCounts === 'object') {
        return { ...payload.consistencyCounts };
    }
    const map = {};
    (payload.consistencyDays || []).forEach(dayKey => {
        map[dayKey] = (map[dayKey] || 0) + 1;
    });
    return map;
}

function getHeatmapIntensity(count) {
    if (!count || count <= 0) return 0;
    if (count >= 4) return 3;
    if (count >= 2) return 2;
    return 1;
}

export default function Dashboard() {
    const { user } = useAuth();
    const toast = useToast();
    const [todayStr, setTodayStr] = useState(() => mexicoCityDateStr());
    const remote = useRemoteRead('home', [todayStr], () => api.getHome(), readHome);
    const payload = remote.data;
    const stats = payload?.stats || null;
    const activeRoutine = payload?.activeRoutine || null;
    const consistency = useMemo(() => buildConsistencyMap(payload), [payload]);
    const plateauCount = payload?.plateauCount || 0;
    const aiTodayDay = payload?.aiTodayDay || null;
    const aiTodayLoading = remote.isFetching && !payload;
    const loading = remote.isPending;
    const loadError = remote.isError;
    const [todayCheckin, setTodayCheckin] = useState({ creatineTaken: false, dietCompliant: false, zeroLiquidCalories: false });
    const [savingHabit, setSavingHabit] = useState(false);
    useEffect(() => { if (payload?.todayCheckin) setTodayCheckin(payload.todayCheckin); }, [payload]);
    const [showHeatmap, setShowHeatmap] = useState(false);
    const [loggingRest, setLoggingRest] = useState(false);
    const heatmapRef = useRef(null);



    useEffect(() => {
        const refreshToday = () => {
            const current = mexicoCityDateStr();
            setTodayStr(prev => (prev !== current ? current : prev));
        };
        const interval = setInterval(refreshToday, 30000);
        window.addEventListener('focus', refreshToday);
        document.addEventListener('visibilitychange', refreshToday);
        return () => {
            clearInterval(interval);
            window.removeEventListener('focus', refreshToday);
            document.removeEventListener('visibilitychange', refreshToday);
        };
    }, []);

    useEffect(() => {
        const handle = setTimeout(prefetchWorkoutChunk, 600);
        return () => clearTimeout(handle);
    }, []);

    // null = sin día asignado a hoy (routine sin días, o ningún RoutineDay con
    // weekday=hoy) — NUNCA se fabrica un día de descanso sintético: eso es lo
    // que ocultaba el hueco real (ver render: rama "sin día asignado").
    const nextDay = useMemo(() => {
        if (!activeRoutine) return null;
        if (activeRoutine.source === 'ai') return aiTodayDay; // null mientras carga
        return resolveTodayRoutineDay(activeRoutine.days);
    }, [activeRoutine, aiTodayDay]);

    const { last30Days, isTodayLogged } = useMemo(() => {
        const days = mexicoCityLastNDays(30);
        const todayLogged = (consistency[todayStr] || 0) > 0;
        return { last30Days: days, isTodayLogged: todayLogged };
    }, [consistency, todayStr]);

    // Racha: fuente de verdad = server (stats/overview, helpers CDMX + rest days
    // de la rutina). El fallback local solo cubre el instante optimista de
    // "confirmar descanso" antes de que vuelva getOverviewStats.
    const displayStreak = useMemo(() => {
        if (stats?.currentStreak != null) return stats.currentStreak;
        // Fallback mínimo (sin rest programados — solo días con evento en el mapa)
        let streak = 0;
        const todayLogged = (consistency[todayStr] || 0) > 0;
        const checkFrom = todayLogged ? 0 : 1;
        for (let i = checkFrom; i < 365; i++) {
            const dateStr = mexicoCityDateStr(new Date(Date.now() - i * 24 * 60 * 60 * 1000));
            if ((consistency[dateStr] || 0) > 0) streak++;
            else break;
        }
        return streak;
    }, [stats, consistency, todayStr]);

    const yearHeatmap = useMemo(() => {
        if (!showHeatmap) return null;

        // Año calendario CDMX (no el del browser): ancla en la fecha CDMX de hoy
        const todayCdmx = todayStr;
        const year = parseInt(todayCdmx.slice(0, 4), 10);
        // Mediodía UTC de cada día del año en CDMX ≈ estable; usamos Date UTC
        // construido desde YYYY-MM-DD para no cruzar bordes raros.
        const startOfYear = new Date(`${year}-01-01T12:00:00Z`);
        const endOfYear = new Date(`${year}-12-31T12:00:00Z`);
        const today = new Date(`${todayCdmx}T12:00:00Z`);

        const startDow = startOfYear.getUTCDay(); // 0=Sun
        const mondayOffset = startDow === 0 ? -6 : 1 - startDow;
        const firstMonday = new Date(startOfYear);
        firstMonday.setUTCDate(firstMonday.getUTCDate() + mondayOffset);

        const weeks = [];
        let currentDate = new Date(firstMonday);

        while (currentDate <= endOfYear || weeks.length < 53) {
            const week = [];
            for (let d = 0; d < 7; d++) {
                const dateStr = currentDate.toISOString().slice(0, 10);
                // dateStr de un Date anclado a T12:00Z es el YYYY-MM-DD UTC = día
                // del ancla; como construimos desde fechas CDMX vía T12Z, coincide
                // con el día calendario CDMX del año civil.
                const inYear = dateStr.startsWith(String(year));
                const isFuture = currentDate > today;
                week.push(inYear ? { date: dateStr, isFuture } : null);
                currentDate.setUTCDate(currentDate.getUTCDate() + 1);
            }
            if (week.some(d => d !== null)) weeks.push(week);
            if (currentDate > endOfYear && currentDate.getUTCDay() === 1) break;
        }

        return weeks;
    }, [showHeatmap, todayStr]);

    // Al abrir el heatmap de 365d, scrollear al final (hoy) — si no, se queda
    // mirando enero y parece vacío.
    useEffect(() => {
        if (!showHeatmap || !heatmapRef.current) return;
        const el = heatmapRef.current;
        // rAF: el DOM del heatmap acaba de montarse
        requestAnimationFrame(() => {
            el.scrollLeft = el.scrollWidth;
        });
    }, [showHeatmap, yearHeatmap]);

    const handleLogRest = async () => {
        if (loggingRest) return;
        setLoggingRest(true);

        try {
            const result = await api.logRestDay(null, { ownerId: user.id });
            if (result?.queued) {
                toast.info(result.reason || 'Descanso guardado localmente; pendiente de confirmar');
            } else {
                await remote.refetch();
            }
        } catch (error) {
            console.error('Failed to log rest:', error);
            toast.error(error.isStorageError ? error.message : 'No se pudo confirmar el descanso');
        } finally {
            setLoggingRest(false);
        }
    };

    const handleToggleHabit = async (field) => {
        if (savingHabit) return;
        setSavingHabit(true);
        const nextVal = !todayCheckin[field];
        const prevCheckin = todayCheckin;
        const updatedCheckin = { ...todayCheckin, [field]: nextVal };

        setTodayCheckin(updatedCheckin);
        try {
            setTodayCheckin(await api.updateDailyCheckin({ date: todayStr, [field]: nextVal }));
        } catch (error) {
            console.error('Failed to update daily checkin:', error);
            setTodayCheckin(prevCheckin);
            toast.error('No se pudo actualizar el hábito');
        } finally {
            setSavingHabit(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="w-10 h-10 border-2 border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (loadError && !stats && !activeRoutine) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] px-6 text-center space-y-3">
                <AlertTriangle size={32} className="text-[var(--warning)]" />
                <p className="font-bold text-lg">No se pudo cargar Inicio</p>
                <p className="text-sm text-[var(--text-secondary)]">Revisa tu conexión e intenta de nuevo</p>
                <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="mt-2 px-4 py-2 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] font-semibold text-sm active:scale-95"
                >
                    Reintentar
                </button>
            </div>
        );
    }

    const isRestToday = !!nextDay?.isRestDay;
    const statsCards = [
        { icon: Flame, value: displayStreak, label: 'Racha' },
        { icon: Target, value: stats?.totalWorkouts || 0, label: 'Sesiones' },
        { icon: Trophy, value: stats?.totalPRs || 0, label: 'PRs' },
        { icon: Calendar, value: stats?.trainingDaysLast30 || 0, label: 'Mes' }
    ];

    const phaseChip = activeRoutine?.phase && PHASE_CHIP[activeRoutine.phase]
        ? PHASE_CHIP[activeRoutine.phase]
        : null;

    const intensityColors = [
        'bg-[var(--border)]',
        'bg-[var(--primary)]/45',
        'bg-[var(--primary)]/72',
        'bg-[var(--primary)]'
    ];

    return (
        <div className="home-screen animate-fade-in max-w-2xl mx-auto pb-4">
            <RemoteStatus fetching={remote.isFetching} stale={remote.isStale} error={remote.error} updatedAt={remote.dataUpdatedAt} retry={() => { void remote.refetch(); }} />
            <div className="home-heading">
                <h1>{user?.firstName ? `Hola, ${user.firstName}` : 'Inicio'}</h1>
                <p><time dateTime={todayStr}>{new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'America/Mexico_City' }).format(new Date())}</time></p>
            </div>

            {activeRoutine ? (
                <section className="home-workout">
                    <div className="home-workout-meta">
                        <span><Dumbbell size={15} aria-hidden /> {activeRoutine.name}</span>
                        {phaseChip && <span className="home-workout-phase">{phaseChip.label}{activeRoutine.currentWeek ? ` · sem. ${activeRoutine.currentWeek}` : ''}</span>}
                    </div>
                    <h2>{isRestToday ? 'Día de descanso' : nextDay?.dayName || 'Tu entrenamiento'}</h2>
                    {nextDay && !isRestToday ? (
                        <div className="home-workout-footer">
                            <p>{nextDay.exercises?.length || 0} ejercicios{nextDay.splitLabel ? ` · ${nextDay.splitLabel}` : ''}</p>
                            <Link to={`/workout/${nextDay.id}`} className="liquid-surface liquid-cta-primary" data-liquid-lens="pill" onPointerEnter={prefetchWorkoutChunk} onFocus={prefetchWorkoutChunk}>
                                <Play size={15} fill="currentColor" aria-hidden /> <span>{isTodayLogged ? 'Ver sesión' : 'Entrenar'}</span>
                            </Link>
                        </div>
                    ) : nextDay ? (
                        <div className="home-workout-footer">
                            {isTodayLogged ? <p><CheckCircle2 size={17} aria-hidden /> Descanso registrado</p> : (
                                <button type="button" className="liquid-surface liquid-cta-primary" data-liquid-lens="pill" onClick={handleLogRest} disabled={loggingRest}>
                                    {loggingRest ? <Loader2 size={16} className="animate-spin" /> : <Coffee size={16} aria-hidden />}
                                    <span>{loggingRest ? 'Registrando…' : 'Confirmar descanso'}</span>
                                </button>
                            )}
                        </div>
                    ) : activeRoutine.source === 'ai' && aiTodayLoading ? (
                        <p role="status">Cargando entrenamiento…</p>
                    ) : (
                        <div className="home-workout-footer">
                            <p>Hoy no hay una sesión asignada.</p>
                            <Link to={activeRoutine.source === 'ai' ? '/routines' : `/routines/${activeRoutine.id}/edit`} className="liquid-surface liquid-cta-primary" data-liquid-lens="pill"><span>Ver rutina</span> <ArrowRight size={15} aria-hidden /></Link>
                        </div>
                    )}
                </section>
            ) : (
                <section className="home-workout">
                    <div className="home-workout-meta"><span><Dumbbell size={16} aria-hidden /> Entrenamiento</span></div>
                    <h2>Sin rutina activa</h2>
                    <div className="home-workout-footer"><Link to="/routines">Explorar rutinas <ArrowRight size={16} aria-hidden /></Link></div>
                </section>
            )}

            {/* Stats Grid */}
            <div className="home-stats">
                {statsCards.map(({ icon: Icon, value, label }) => (
                    <div key={label} className="home-stat">
                        <p className="home-stat-number tabular-nums"><Icon size={15} aria-hidden />{value}</p>
                        <p>{label}</p>
                    </div>
                ))}
            </div>

            <Link to="/diary" className="home-diary">
                <span className="home-diary-icon"><BookOpen size={18} aria-hidden /></span>
                <span>
                    <strong>Diario</strong>
                    <small>Comidas, macros y actividad</small>
                </span>
                <ArrowUpRight size={17} aria-hidden />
            </Link>

            {/* Daily Check-in — Hábitos rápidos (1 toque) */}
            <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-[20px] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                        Check-in de hoy
                    </p>
                    <span className="text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                        {[todayCheckin.creatineTaken, todayCheckin.dietCompliant, todayCheckin.zeroLiquidCalories].filter(Boolean).length}/3
                    </span>
                </div>
                <div className="grid grid-cols-3 divide-x divide-[var(--border)]">
                    {[
                        { key: 'creatineTaken', label: 'Creatina 5g', shortDesc: 'Suplemento' },
                        { key: 'dietCompliant', label: 'Plato 50% Prot.', shortDesc: 'Máx 2 tortillas' },
                        { key: 'zeroLiquidCalories', label: '0 Cal. Líquidas', shortDesc: 'Sin azúcar' }
                    ].map(({ key, label, shortDesc }) => {
                        const active = !!todayCheckin[key];
                        return (
                            <button
                                key={key}
                                type="button"
                                role="switch"
                                aria-checked={active}
                                disabled={savingHabit}
                                onClick={() => handleToggleHabit(key)}
                                className={`flex flex-col items-start justify-between p-2 min-h-[54px] text-left transition-all active:scale-95 ${
                                    active
                                        ? 'text-emerald-300'
                                        : 'text-[var(--text-secondary)] hover:bg-white/5'
                                }`}
                            >
                                <div className="flex items-center justify-between w-full mb-1">
                                    <span className={`text-xs font-bold leading-tight ${active ? 'text-emerald-200' : 'text-[var(--text-primary)]'}`}>
                                        {label}
                                    </span>
                                    <CheckCircle2
                                        size={14}
                                        className={`shrink-0 transition-transform ${active ? 'text-emerald-400 scale-110' : 'opacity-30'}`}
                                    />
                                </div>
                                <span className="text-[10px] opacity-75 leading-tight truncate w-full">
                                    {shortDesc}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Volumen semanal — kg×reps (tonelaje), no peso corporal */}
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 bg-[var(--bg-card)] border border-[var(--border)] rounded-[20px] px-4 py-3.5">
                <p className="text-sm text-[var(--text-secondary)]">Volumen esta semana</p>
                <p className="font-bold text-xl tabular-nums tracking-tight">
                    {(stats?.weeklyVolume || 0).toLocaleString('es-MX')}
                    <span className="text-xs font-semibold text-[var(--text-secondary)] ml-1">kg×reps</span>
                </p>
            </div>

            {/* Plateau */}
            {plateauCount > 0 && (
                <Link
                    to="/progress"
                    className="bg-[var(--warning)]/10 border border-[var(--warning)]/20 rounded-xl p-3 flex items-center gap-3 hover:bg-[var(--warning)]/15 transition-colors"
                >
                    <AlertTriangle size={18} className="text-[var(--warning)] shrink-0" />
                    <div className="flex-1">
                        <p className="text-[var(--warning)] font-bold text-sm">
                            {plateauCount} ejercicio{plateauCount > 1 ? 's' : ''} sin mejora reciente
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">Toca para ver el detalle en Progreso</p>
                    </div>
                    <ChevronRight size={16} className="text-[var(--text-secondary)] shrink-0" />
                </Link>
            )}

            {/* Consistency Calendar */}
            <div className="bg-[var(--bg-card)] rounded-xl p-4 border border-[var(--border)]">
                <button
                    type="button"
                    onClick={() => setShowHeatmap(!showHeatmap)}
                    className="w-full min-h-[44px] flex items-center justify-between mb-2 hover:opacity-80 transition-opacity"
                    aria-expanded={showHeatmap}
                >
                    <span className="font-semibold flex items-center gap-2">
                        <TrendingUp size={18} className="text-[var(--primary)]" aria-hidden />
                        Constancia
                    </span>
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-[var(--text-secondary)] font-medium">
                            {showHeatmap ? '365 días' : '30 días'}
                        </span>
                        <ChevronRight
                            size={18}
                            className={`text-[var(--text-secondary)] transition-transform ${showHeatmap ? 'rotate-90' : ''}`}
                            aria-hidden
                        />
                    </div>
                </button>

                {/* 30-day mini heatmap */}
                <div className="grid grid-cols-10 gap-1.5" role="grid" aria-label="Actividad de los últimos 30 días">
                    {last30Days.map((date) => {
                        const count = consistency[date] || 0;
                        const intensity = getHeatmapIntensity(count);
                        const isToday = date === todayStr;
                        return (
                            <div
                                key={date}
                                role="gridcell"
                                aria-label={`${date}: ${count ? count + ' sesiones' : 'Sin actividad'}`}
                                className={`aspect-square rounded-sm ${intensityColors[intensity]} ${isToday ? 'ring-2 ring-[var(--primary)]' : ''} transition-all`}
                                title={`${date}: ${count ? count + ' sesiones' : 'Sin actividad'}`}
                            />
                        );
                    })}
                </div>
                <div className="flex items-center justify-between mt-2 text-[10px] text-[var(--text-secondary)]">
                    <span>Hace 30 días</span>
                    <span>Hoy</span>
                </div>

                {/* 365-day heatmap */}
                {showHeatmap && yearHeatmap && (
                    <div className="animate-fade-in mt-6">
                        <div className="relative">
                            <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-[var(--bg-card)] to-transparent z-10 pointer-events-none" />
                            <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-[var(--bg-card)] to-transparent z-10 pointer-events-none" />

                            <p className="text-xs text-[var(--text-secondary)] mb-2 text-center">
                                Desliza para ver todo el año →
                            </p>

                            <div
                                className="flex gap-[2px] overflow-x-auto pb-3 scrollbar-thin scrollbar-thumb-[var(--border)] scrollbar-track-transparent"
                                ref={heatmapRef}
                            >
                                <div className="flex flex-col gap-[2px] shrink-0 text-[9px] text-[var(--text-secondary)] mr-1.5">
                                    {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
                                        <div key={d} className="h-[11px] flex items-center justify-center w-3">
                                            {d}
                                        </div>
                                    ))}
                                </div>
                                {yearHeatmap.map((week, wi) => (
                                    <div key={wi} className="flex flex-col gap-[2px]">
                                        {week.map((cell, di) => {
                                            if (!cell) return <div key={di} className="w-[11px] h-[11px]" />;
                                            const { date, isFuture } = cell;
                                            const count = consistency[date] || 0;
                                            const intensity = getHeatmapIntensity(count);
                                            return (
                                                <div
                                                    key={di}
                                                    role="gridcell"
                                                    aria-label={`${date}: ${isFuture ? 'Futuro' : count ? count + ' sesiones' : 'Sin actividad'}`}
                                                    className={`w-[11px] h-[11px] rounded-[2px] ${isFuture ? 'bg-[var(--bg-dark)] opacity-30' : intensityColors[intensity]} ${date === todayStr ? 'ring-1 ring-[var(--primary)]' : ''} transition-all`}
                                                    title={`${date}: ${isFuture ? 'Futuro' : count ? count + ' sesiones' : 'Sin actividad'}`}
                                                />
                                            );
                                        })}
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-1.5 mt-3 text-[10px] text-[var(--text-secondary)]">
                            <span>Menos</span>
                            {intensityColors.map((c, i) => (
                                <div key={i} className={`w-2.5 h-2.5 rounded-[2px] ${c}`} />
                            ))}
                            <span>Más</span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
