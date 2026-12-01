import { useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { Portal } from '../../components/ui/Portal';

export function DiarySheet({ title, subtitle, busy, onClose, children, variant }) {
    const dialog = useRef(null);
    const body = useRef(null);
    useLayoutEffect(() => {
        const node = dialog.current;
        const scroller = body.current;
        const viewport = window.visualViewport;
        const fit = () => {
            const height = viewport?.height ?? window.innerHeight;
            const bottom = Math.max(0, window.innerHeight - height - (viewport?.offsetTop ?? 0));
            node.style.setProperty('--sheet-height', `${height}px`);
            node.style.setProperty('--sheet-bottom', `${bottom}px`);
            node.toggleAttribute('data-keyboard', bottom > 100);
            const active = document.activeElement;
            if (scroller && node.contains(active) && active.matches('input, textarea, select')) {
                const bounds = scroller.getBoundingClientRect();
                const target = active.getBoundingClientRect();
                if (target.bottom > bounds.bottom - 10) scroller.scrollTop += target.bottom - bounds.bottom + 14;
                else if (target.top < bounds.top + 10) scroller.scrollTop -= bounds.top - target.top + 14;
            }
        };
        fit();
        if (!node.open) node.showModal();
        viewport?.addEventListener('resize', fit);
        viewport?.addEventListener('scroll', fit);
        return () => {
            viewport?.removeEventListener('resize', fit);
            viewport?.removeEventListener('scroll', fit);
            if (node.open) node.close();
        };
    }, []);
    return (
        <Portal>
            <dialog ref={dialog} className="diary-sheet liquid-surface" data-liquid-lens="sheet" data-variant={variant} aria-labelledby="diary-sheet-title"
                onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
                onClick={event => {
                    if (event.target !== event.currentTarget || busy) return;
                    const bounds = event.currentTarget.getBoundingClientRect();
                    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
                }}>
                <div className="diary-sheet-chrome">
                    <div className="diary-handle" aria-hidden />
                    <header className="diary-sheet-header">
                        <div>
                            <h2 id="diary-sheet-title">{title}</h2>
                            {subtitle && <p>{subtitle}</p>}
                        </div>
                        <button autoFocus type="button" className="diary-icon diary-sheet-close" aria-label="Cerrar panel" onClick={onClose} disabled={busy}><X size={20} aria-hidden /></button>
                    </header>
                </div>
                <div ref={body} className="diary-sheet-inner">
                    {children}
                </div>
            </dialog>
        </Portal>
    );
}
