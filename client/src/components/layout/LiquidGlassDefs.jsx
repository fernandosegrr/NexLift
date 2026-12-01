// Filtro SVG 100% inline (sin feImage externo) para refracción líquida sutil
// en navegadores Chromium. Se encadena DESPUÉS de blur/saturate/brightness en
// backdrop-filter para que nunca anule el desenfoque óptico y degrade de forma
// limpia en Safari/iOS WebKit (donde se omite por detección de motor).
export default function LiquidGlassDefs() {
    return (
        <svg className="liquid-glass-defs" width="0" height="0" aria-hidden="true" focusable="false">
            <defs>
                <filter
                    id="nexlift-liquid-refract"
                    x="-4%"
                    y="-4%"
                    width="108%"
                    height="108%"
                    colorInterpolationFilters="sRGB"
                >
                    <feTurbulence
                        type="fractalNoise"
                        baseFrequency="0.012 0.032"
                        numOctaves="1"
                        seed="7"
                        result="wave"
                    />
                    <feGaussianBlur in="wave" stdDeviation="2.5" result="smoothWave" />
                    <feDisplacementMap
                        in="SourceGraphic"
                        in2="smoothWave"
                        scale="7"
                        xChannelSelector="R"
                        yChannelSelector="G"
                    />
                </filter>
            </defs>
        </svg>
    );
}
