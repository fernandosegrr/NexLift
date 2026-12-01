import { useEffect, useRef } from 'react';
import { isProductCode } from './quickInput';

export default function BarcodeCamera({ onCode, onError }) {
    const video = useRef(null);
    const handlers = useRef({ onCode, onError });
    useEffect(() => { handlers.current = { onCode, onError }; }, [onCode, onError]);
    useEffect(() => {
        const target = video.current;
        let active = true;
        let controls;
        let accepted = false;
        async function start() {
            try {
                if (!navigator.mediaDevices?.getUserMedia) throw new Error('Cámara no disponible');
                const { BrowserMultiFormatOneDReader } = await import('@zxing/browser');
                if (!active) return;
                const reader = new BrowserMultiFormatOneDReader(undefined, { delayBetweenScanAttempts: 200 });
                controls = await reader.decodeFromVideoDevice(undefined, target, (result, _error, scanner) => {
                    const code = result?.getText();
                    if (!active || accepted || !isProductCode(code)) return;
                    accepted = true;
                    scanner.stop();
                    handlers.current.onCode(code);
                });
                if (!active) controls.stop();
            } catch (failure) {
                if (!active) return;
                handlers.current.onError(failure.name === 'NotAllowedError'
                    ? 'El navegador no permitió usar la cámara. Escribe el código del envase.'
                    : 'No se pudo iniciar la cámara. Escribe el código o captura la etiqueta.');
            }
        }
        void start();
        return () => {
            active = false;
            controls?.stop();
            target.srcObject?.getTracks().forEach(track => track.stop());
        };
    }, []);
    return <video className="diary-barcode-video" ref={video} autoPlay playsInline muted aria-label="Vista de la cámara para leer el código" />;
}
