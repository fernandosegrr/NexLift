import { useEffect, useLayoutEffect, useRef } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { House, Dumbbell, BookOpen, ChartNoAxesCombined, Settings } from 'lucide-react';
import ConnectionStatus from '../../features/offline/ConnectionStatus';
import { useAuth } from '../../context/AuthContext';
import { refreshExpiredPhoto } from '../../utils/signedPhotos';
import { applyOpaqueSurfaces } from '../../utils/appearance';
import SyncStatus from './SyncStatus';
import LiquidGlassDefs from './LiquidGlassDefs';
import './shell.css';

const destinations = [
    { path: '/', icon: House, label: 'Inicio' },
    { path: '/routines', icon: Dumbbell, label: 'Entreno', name: 'Entrenamiento', related: ['/workout', '/import', '/ai-routine', '/session'] },
    { path: '/diary', icon: BookOpen, label: 'Diario' },
    { path: '/progress', icon: ChartNoAxesCombined, label: 'Progreso', related: ['/body', '/export', '/goals', '/coach'] },
    { path: '/settings', icon: Settings, label: 'Ajustes', name: 'Configuración', related: ['/profile'] },
];

function matches(pathname, { path, related = [] }) {
    return [path, ...related].some(prefix => pathname === prefix || pathname.startsWith(prefix + '/'));
}

export default function Layout() {
    const { pathname } = useLocation();
    const { user, refreshProfile } = useAuth();
    const main = useRef(null);
    const shell = useRef(null);
    const workout = pathname.startsWith('/workout/');
    const diary = pathname === '/diary';
    const activeDestination = destinations.findIndex(destination => matches(pathname, destination));

    useLayoutEffect(() => { if (main.current) main.current.scrollTop = 0; }, [pathname]);
    useLayoutEffect(() => {
        applyOpaqueSurfaces();
        const mq = window.matchMedia?.('(prefers-reduced-transparency: reduce)');
        const sync = () => applyOpaqueSurfaces();
        mq?.addEventListener?.('change', sync);
        const standaloneMq = window.matchMedia?.('(display-mode: standalone)');
        const syncStandalone = () => {
            const isStandalone = window.navigator?.standalone === true || Boolean(standaloneMq?.matches);
            document.documentElement.dataset.standalone = isStandalone ? 'true' : 'false';
        };
        syncStandalone();
        standaloneMq?.addEventListener?.('change', syncStandalone);
        return () => {
            mq?.removeEventListener?.('change', sync);
            standaloneMq?.removeEventListener?.('change', syncStandalone);
        };
    }, []);
    useEffect(() => {
        const viewport = window.visualViewport;
        let resetTimer = 0;
        const resetRootScroll = () => {
            if (window.scrollX !== 0 || window.scrollY !== 0) {
                window.scrollTo(0, 0);
            }
        };
        const sync = () => {
            const editing = document.activeElement?.matches('textarea, input:not([type="checkbox"]):not([type="radio"])');
            const keyboard = editing && viewport && window.innerHeight - viewport.height > 100;
            if (shell.current) shell.current.dataset.keyboard = keyboard ? 'open' : 'closed';
            if (!keyboard) {
                clearTimeout(resetTimer);
                resetTimer = window.setTimeout(resetRootScroll, 60);
            }
        };
        const onResume = () => {
            resetRootScroll();
            sync();
        };
        viewport?.addEventListener('resize', sync);
        document.addEventListener('focusin', sync);
        document.addEventListener('focusout', sync);
        window.addEventListener('pageshow', onResume);
        window.addEventListener('orientationchange', onResume);
        document.addEventListener('visibilitychange', onResume);
        return () => {
            clearTimeout(resetTimer);
            viewport?.removeEventListener('resize', sync);
            document.removeEventListener('focusin', sync);
            document.removeEventListener('focusout', sync);
            window.removeEventListener('pageshow', onResume);
            window.removeEventListener('orientationchange', onResume);
            document.removeEventListener('visibilitychange', onResume);
        };
    }, []);

    return (
        <div ref={shell} className={`app-shell${workout ? ' app-shell--workout' : ''}${diary ? ' app-shell--diary' : ''}`}>
            <LiquidGlassDefs />
            <header className="app-masthead">
                <div className="app-masthead-inner">
                    <Link to="/" className="app-wordmark" aria-label="NexLift, inicio">
                        <img src="/logo.png" alt="" width="34" height="34" />
                        <span>NexLift</span>
                    </Link>
                    <Link to="/profile" aria-label="Mi perfil" className="app-profile liquid-surface" data-liquid-lens="pill">
                        <span>{user?.avatarUrl
                            ? <img src={user.avatarUrl} alt="" onError={() => refreshExpiredPhoto(user.avatarUrl, () => refreshProfile())} />
                            : [user?.firstName, user?.lastName].map(name => name?.trim().charAt(0)).filter(Boolean).join('').toUpperCase() || 'N'}</span>
                    </Link>
                </div>
            </header>
            <main ref={main} className="app-main">
                <div className="app-content">
                    <ConnectionStatus />
                    <SyncStatus />
                    <Outlet />
                </div>
            </main>
            <nav className="app-nav liquid-surface" data-liquid-lens="bar" aria-label="Navegación principal" style={{ '--nav-destination': activeDestination }}>
                <Link to="/" className="app-wordmark app-nav-brand" aria-label="NexLift, inicio">
                    <img src="/logo.png" alt="" width="34" height="34" /><span>NexLift</span>
                </Link>
                {activeDestination >= 0 && <span className="app-nav-indicator" aria-hidden="true" />}
                {destinations.map((destination, index) => {
                    const Icon = destination.icon;
                    return <Link key={destination.path} to={destination.path}
                        aria-label={destination.name || destination.label}
                        aria-current={index === activeDestination ? 'page' : undefined}
                        className="app-destination">
                        <span className="app-nav-icon"><Icon size={20} strokeWidth={2} aria-hidden /></span>
                        <span>{destination.label}</span>
                    </Link>;
                })}
            </nav>
        </div>
    );
}
