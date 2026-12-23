import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, FileDown, Pencil } from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../components/ui/Toast';
import { downloadSessionPdf } from '../../utils/sessionPdf';

export default function ExerciseStatus({ skipped, isAlreadyLogged, pendingSync, completedAt, todayLogId, user }) {
    const navigate = useNavigate();
    const toast = useToast();
    return (
        <>
            {(skipped && !isAlreadyLogged) && (
                <div className="mb-3 bg-orange-500/10 border border-orange-500/20 rounded-2xl p-3 flex items-center gap-3">
                    <ArrowRight size={16} className="text-orange-400 shrink-0" aria-hidden />
                    <div className="flex-1 min-w-0">
                        <p className="font-bold text-orange-400 text-sm">Ejercicio saltado</p>
                        <p className="text-orange-400/80 text-xs">Puedes registrarlo igual</p>
                    </div>
                </div>
            )}
            {isAlreadyLogged && (
                <div className="mb-3 bg-[var(--success)]/10 border border-[var(--success)]/20 rounded-2xl p-3 flex items-center gap-3">
                    <div className="bg-[var(--success)] p-2 rounded-full text-white shrink-0">
                        <Check size={16} strokeWidth={3} aria-hidden />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="font-bold text-[var(--success)] text-sm">{pendingSync ? 'Guardado local; pendiente de comprobante' : 'Completado'}</p>
                        <p className="text-[var(--success)]/80 text-xs">Hoy a las {(completedAt || new Date()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                    {todayLogId && (
                        <div className="flex gap-1.5 shrink-0">
                            <button
                                type="button"
                                onClick={async () => {
                                    try {
                                        const full = await api.getWorkoutSession(todayLogId);
                                        await downloadSessionPdf(full, {
                                            userName: user?.firstName
                                                ? `${user.firstName}${user.lastName ? ' ' + user.lastName : ''}`
                                                : user?.username
                                        });
                                        toast.success('PDF descargado');
                                    } catch {
                                        toast.error('No se pudo generar el PDF');
                                    }
                                }}
                                className="min-h-[44px] flex items-center gap-1.5 text-xs font-bold text-[var(--primary)] bg-[var(--bg-card)] border border-[var(--primary)]/30 px-3 py-2 rounded-xl active:scale-95"
                                aria-label="Descargar PDF de la sesión"
                            >
                                <FileDown size={14} />
                                PDF
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate(`/session/${todayLogId}/edit`)}
                                className="min-h-[44px] flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)] bg-[var(--bg-card)] border border-[var(--border)] px-3 py-2 rounded-xl active:scale-95"
                                aria-label="Editar sesión guardada"
                            >
                                <Pencil size={14} />
                                Editar
                            </button>
                        </div>
                    )}
                </div>
            )}
        </>
    );
}
