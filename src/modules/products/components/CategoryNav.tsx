import { useCallback, useEffect, useRef, useState } from 'react';

export interface CategoryItem {
    id: string;        // used for active state + onSelect
    name: string;      // English name
    tamil?: string;    // Tamil name
    emoji?: string;    // optional small icon, e.g. "🎇"
}

interface CategoryNavProps {
    categories: CategoryItem[];
    activeId?: string | null;
    onSelect: (id: string) => void;
}

const css = `
.cn { width: 100%; max-width: 100%; box-sizing: border-box; position: relative; display: flex; align-items: stretch; background: #fff; border: 1px solid #f1e6da; border-radius: 16px; box-shadow: 0 8px 24px rgba(15, 23, 42, .07); overflow: hidden; font-family: 'Poppins', sans-serif; }
.cn-track { position: relative; flex: 1; min-width: 0; display: flex; gap: 10px; padding: 7px 12px; overflow-x: auto; scroll-behavior: smooth; scrollbar-width: none; -ms-overflow-style: none; cursor: grab; box-sizing: border-box; }
.cn-track::-webkit-scrollbar { display: none; }
.cn-track.drag { cursor: grabbing; scroll-behavior: auto; user-select: none; }

.cn-arrow { flex-shrink: 0; width: 42px; border: none; padding: 0; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #fff; background: linear-gradient(135deg, #ffa726 0%, #ea580c 100%); transition: filter .18s ease, background .18s ease, color .18s ease; z-index: 2; }
.cn-arrow:hover:not(:disabled) { filter: brightness(1.08); }
.cn-arrow:active:not(:disabled) svg { transform: scale(.88); }
.cn-arrow svg { transition: transform .12s ease; }
.cn-arrow:disabled { cursor: default; background: #fdebdc; color: #e8b48a; }
.cn-arrow:focus-visible, .cn-chip:focus-visible { outline: 2px solid #1e293b; outline-offset: -3px; }

.cn-chip { flex-shrink: 0; display: flex; align-items: center; gap: 9px; padding: 5px 14px 5px 6px; border-radius: 12px; border: 1.5px solid #f1e6da; background: #fffaf5; cursor: pointer; text-align: left; font-family: inherit; transition: transform .15s ease, background .15s ease, border-color .15s ease, box-shadow .15s ease; box-sizing: border-box; }
.cn-chip:hover { border-color: #fdba74; background: #fff3e8; transform: translateY(-1px); }
.cn-ico { width: 32px; height: 32px; border-radius: 9px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-size: 1.05rem; font-weight: 700; color: #ea580c; background: #ffe9d6; transition: background .15s ease; }
.cn-txt { display: flex; flex-direction: column; line-height: 1.18; white-space: nowrap; }
.cn-en { font-size: .85rem; font-weight: 700; color: #1e293b; }
.cn-ta { font-family: 'Noto Sans Tamil', 'Poppins', sans-serif; font-size: .68rem; font-weight: 500; color: #9a5b2e; }
.cn-chip.on { background: linear-gradient(135deg, #ffa726 0%, #ea580c 100%); border-color: #ea580c; box-shadow: 0 6px 14px rgba(234, 88, 12, .28); }
.cn-chip.on .cn-ico { background: rgba(255, 255, 255, .26); color: #fff; }
.cn-chip.on .cn-en, .cn-chip.on .cn-ta { color: #fff; }

/* Mobile and Tablet Responsive Styles */
@media (max-width: 768px) { 
    .cn { border-radius: 14px; }
    .cn-arrow { width: 36px; } 
    .cn-track { padding: 6px 10px; gap: 8px; } 
    .cn-chip { padding: 4px 12px 4px 5px; gap: 7px; border-radius: 10px; }
    .cn-ico { width: 28px; height: 28px; font-size: 0.95rem; }
    .cn-en { font-size: 0.8rem; }
    .cn-ta { font-size: 0.65rem; }
}

@media (max-width: 480px) {
    .cn-arrow { width: 32px; }
    .cn-arrow svg { width: 16px; height: 16px; }
    .cn-track { padding: 5px 8px; gap: 6px; }
    .cn-chip { padding: 4px 10px 4px 4px; gap: 6px; }
    .cn-ico { width: 26px; height: 26px; font-size: 0.9rem; border-radius: 8px; }
    .cn-en { font-size: 0.76rem; }
    .cn-ta { font-size: 0.62rem; }
}

@media (prefers-reduced-motion: reduce) { .cn-track { scroll-behavior: auto; } .cn-chip { transition: none; } }
`;

export default function CategoryNav({ categories, activeId = null, onSelect }: CategoryNavProps) {
    const trackRef = useRef<HTMLDivElement>(null);
    const [canLeft, setCanLeft] = useState(false);
    const [canRight, setCanRight] = useState(false);
    const [dragging, setDragging] = useState(false);
    const drag = useRef({ down: false, moved: false, startX: 0, startLeft: 0 });

    const updateArrows = useCallback(() => {
        const el = trackRef.current;
        if (!el) return;
        setCanLeft(el.scrollLeft > 2);
        setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    }, []);

    useEffect(() => {
        updateArrows();
        const el = trackRef.current;
        if (!el) return;
        el.addEventListener('scroll', updateArrows, { passive: true });
        window.addEventListener('resize', updateArrows);
        return () => {
            el.removeEventListener('scroll', updateArrows);
            window.removeEventListener('resize', updateArrows);
        };
    }, [updateArrows, categories]);

    const scrollByPage = (dir: 1 | -1) => {
        const el = trackRef.current;
        if (!el) return;
        el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
    };

    // Mouse drag-to-scroll (touch devices already swipe natively)
    const onMouseDown = (e: React.MouseEvent) => {
        const el = trackRef.current;
        if (!el) return;
        drag.current = { down: true, moved: false, startX: e.pageX, startLeft: el.scrollLeft };
    };
    const onMouseMove = (e: React.MouseEvent) => {
        const d = drag.current;
        const el = trackRef.current;
        if (!d.down || !el) return;
        const dx = e.pageX - d.startX;
        if (Math.abs(dx) > 5) { d.moved = true; setDragging(true); }
        if (d.moved) el.scrollLeft = d.startLeft - dx;
    };
    const endDrag = () => { drag.current.down = false; setDragging(false); };

    // When the active category changes (click or page scroll), bring its chip into view inside the track only
    useEffect(() => {
        const el = trackRef.current;
        const chip = el?.querySelector<HTMLElement>('.cn-chip.on');
        if (!el || !chip) return;
        const target = chip.offsetLeft - (el.clientWidth - chip.offsetWidth) / 2;
        el.scrollTo({ left: target, behavior: 'smooth' });
    }, [activeId]);

    const pick = (id: string) => {
        if (drag.current.moved) { drag.current.moved = false; return; } // ignore click after a drag
        onSelect(id);
    };

    return (
        <>
            <style>{css}</style>
            <div className="cn" role="navigation" aria-label="Product categories">
                <button type="button" className="cn-arrow l" onClick={() => scrollByPage(-1)} disabled={!canLeft} aria-label="Scroll left">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
                </button>

                <div
                    ref={trackRef}
                    className={`cn-track${dragging ? ' drag' : ''}`}
                    onMouseDown={onMouseDown}
                    onMouseMove={onMouseMove}
                    onMouseUp={endDrag}
                    onMouseLeave={endDrag}
                >
                    {categories.map((c) => {
                        return (
                            <button
                                key={c.id}
                                type="button"
                                className={`cn-chip${activeId === c.id ? ' on' : ''}`}
                                onClick={() => pick(c.id)}
                            >
                                <span className="cn-ico" aria-hidden="true">{c.emoji ?? c.name.charAt(0)}</span>
                                <span className="cn-txt">
                                    <span className="cn-en">{c.name}</span>
                                    {c.tamil && <span className="cn-ta">{c.tamil}</span>}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <button type="button" className="cn-arrow r" onClick={() => scrollByPage(1)} disabled={!canRight} aria-label="Scroll right">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
                </button>
            </div>
        </>
    );
}