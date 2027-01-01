import { useLanguage } from "../../../context/LanguageContext";

export default function ProductSearch({
    searchQuery,
    onSearch,
}: {
    searchQuery: string;
    onSearch: (val: string) => void;
}) {
    const { t } = useLanguage();
    return (
        <>
            <style>{`
                .ps { width: 100%; max-width: 100%; box-sizing: border-box; position: relative; z-index: 30; font-family: 'Poppins', sans-serif; }
                .ps-box { display: flex; align-items: center; gap: 10px; height: 54px; padding: 0 12px 0 18px; background: #fff; border: 1.5px solid #f1e6da; border-radius: 999px; box-shadow: 0 8px 24px rgba(15, 23, 42, .07); width: 100%; box-sizing: border-box; }
                .ps-box:focus-within { border-color: #ea580c; box-shadow: 0 0 0 4px rgba(234, 88, 12, .14); }
                .ps-ico { color: #ea580c; flex-shrink: 0; display: flex; }
                .ps-input { flex: 1; min-width: 0; height: 100%; border: none; outline: none; background: transparent; font-size: .95rem; color: #1e293b; width: 100%; }
                .ps-input:focus, .ps-input:focus-visible, .ps-input:active { outline: none !important; border: none !important; box-shadow: none !important; background: transparent !important; }
                .ps-clear { background: #f1f5f9; border: none; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #64748b; cursor: pointer; flex-shrink: 0; }
                .ps-clear:hover { background: #fee2e2; color: #dc2626; }

                /* Mobile Responsive Enhancements */
                @media (max-width: 768px) {
                    .ps-box {
                        height: 48px;
                        padding: 0 10px 0 14px;
                        gap: 8px;
                    }
                    .ps-input {
                        font-size: 16px;
                    }
                    .ps-ico svg {
                        width: 18px;
                        height: 18px;
                    }
                    .ps-clear {
                        width: 26px;
                        height: 26px;
                    }
                }

                @media (max-width: 400px) {
                    .ps-box {
                        padding: 0 8px 0 12px;
                    }
                }
            `}</style>
            <div className="ps">
                <div className="ps-box">
                    <span className="ps-ico" aria-hidden="true">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
                    </span>
                    <input
                        className="ps-input"
                        type="text"
                        placeholder={t("searchPlaceholder")}
                        value={searchQuery}
                        onChange={(e) => onSearch(e.target.value)}
                        autoComplete="off"
                    />
                    {searchQuery && (
                        <button className="ps-clear" onClick={() => onSearch("")} aria-label="Clear">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                        </button>
                    )}
                </div>
            </div>
        </>
    );
}
