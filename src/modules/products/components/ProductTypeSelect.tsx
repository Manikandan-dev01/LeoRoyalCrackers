import React, { useState, useEffect, useRef, useMemo, useCallback, useId } from "react";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";

import {
    createProductType,
    deleteProductType,
    fetchProductTypes,
    updateProductType,
} from "../services/productsApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toast";

interface ProductTypeItem {
    id: number;
    type_name: string;
}

interface Props {
    value: string;
    onChange: (value: string) => void;
}

const css = `
.pts-field { display:flex; align-items:center; border:1px solid #cbd5e1; border-radius:8px; background:#fff; transition:border-color .15s, box-shadow .15s; }
.pts-field:focus-within { border-color:#ea580c; box-shadow:0 0 0 3px rgba(234,88,12,.15); }
.pts-input { flex:1; min-width:0; border:none; outline:none; background:transparent; padding:10px; font-size:0.95rem; font-family:'Poppins', sans-serif; color:#0f172a; }
.pts-arrow, .pts-plus { flex:none; display:flex; align-items:center; justify-content:center; border:none; cursor:pointer; }
.pts-arrow { width:38px; height:38px; margin-right:2px; border-radius:8px; background:transparent; color:#64748b; }
.pts-arrow:hover { background:#f1f5f9; color:#334155; }
.pts-arrow svg { transition:transform .2s; }
.pts-field[data-open="true"] .pts-arrow svg { transform:rotate(180deg); }
.pts-plus { width:32px; height:32px; margin-right:5px; border-radius:50%; background:#ea580c; color:#fff; box-shadow:0 2px 6px rgba(234,88,12,.35); animation:pts-pop .18s ease-out; }
.pts-plus:hover { background:#c2410c; }
.pts-plus:disabled { opacity:.6; cursor:wait; }
.pts-arrow:focus-visible, .pts-plus:focus-visible, .pts-act:focus-visible, .pts-round:focus-visible { outline:2px solid #ea580c; outline-offset:2px; }

.pts-list { position:absolute; top:100%; left:0; right:0; margin:6px 0 0; padding:4px; list-style:none; background:#fff; border:1px solid #e2e8f0; border-radius:12px; box-shadow:0 12px 28px rgba(15,23,42,.16); max-height:230px; overflow-y:auto; z-index:100; animation:pts-pop .15s ease-out; }
.pts-item { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:7px 6px 7px 11px; border-radius:8px; border-left:3px solid transparent; cursor:pointer; font-size:0.9rem; color:#1e293b; }
.pts-item:hover, .pts-item.is-active { background:#f8fafc; }
.pts-item.is-match { background:#fff7ed; border-left-color:#ea580c; }
.pts-item.is-match .pts-name { color:#c2410c; font-weight:700; }
.pts-name { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.pts-mark { background:#ffedd5; color:#c2410c; font-weight:700; border-radius:3px; padding:0 1px; }
.pts-tag { display:inline-flex; align-items:center; gap:2px; flex:none; font-size:0.7rem; font-weight:700; color:#c2410c; background:#ffedd5; border-radius:999px; padding:2px 8px 2px 4px; }

.pts-actions { display:flex; gap:2px; flex:none; }
.pts-act { width:30px; height:30px; border:none; border-radius:8px; background:transparent; display:flex; align-items:center; justify-content:center; cursor:pointer; transition:background .15s, color .15s; }
.pts-act.edit { color:#93a4d8; }
.pts-act.edit:hover { color:#2563eb; background:#eff6ff; }
.pts-act.del { color:#f0a3a3; }
.pts-act.del:hover { color:#dc2626; background:#fef2f2; }
.pts-act:disabled { opacity:.5; cursor:wait; }

.pts-edit { display:flex; align-items:center; gap:6px; flex:1; min-width:0; }
.pts-edit-input { flex:1; min-width:0; padding:6px 10px; border:1px solid #ea580c; border-radius:6px; font-size:0.9rem; font-family:'Poppins', sans-serif; outline:none; }
.pts-round { flex:none; width:28px; height:28px; border:none; border-radius:50%; color:#fff; display:flex; align-items:center; justify-content:center; cursor:pointer; }
.pts-round.ok { background:#22c55e; }
.pts-round.no { background:#94a3b8; }
.pts-round:disabled { opacity:.6; cursor:wait; }

.pts-empty { padding:12px; font-size:0.85rem; color:#64748b; text-align:center; }
.pts-notice { margin-top:6px; font-size:0.78rem; font-weight:600; }
.pts-notice.ok { color:#16a34a; }
.pts-notice.err { color:#dc2626; }

@keyframes pts-pop { from { opacity:0; transform:translateY(-4px) scale(.98); } to { opacity:1; transform:none; } }
@media (prefers-reduced-motion: reduce) {
    .pts-list, .pts-plus { animation:none; }
    .pts-arrow svg { transition:none; }
}
`;

export default function ProductTypeSelect({ value, onChange }: Props) {
    const uid = useId();
    const inputId = `${uid}-input`;
    const listId = `${uid}-list`;

    const boxRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const itemRefs = useRef<Record<number, HTMLLIElement | null>>({});
    const noticeTimer = useRef<number | undefined>(undefined);

    const [types, setTypes] = useState<ProductTypeItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [open, setOpen] = useState(false);
    const [filterOn, setFilterOn] = useState(false); // true only while the admin is typing
    const [activeIndex, setActiveIndex] = useState(-1); // keyboard highlight
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editingName, setEditingName] = useState("");
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

    /* ---------------- load ---------------- */
    const load = useCallback(async () => {
        try {
            const data = await fetchProductTypes();
            setTypes(Array.isArray(data) ? (data as ProductTypeItem[]) : []);
        } catch (err) {
            console.error("Error fetching types:", err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const showNotice = (kind: "ok" | "err", text: string) => {
        setNotice({ kind, text });
        window.clearTimeout(noticeTimer.current);
        noticeTimer.current = window.setTimeout(() => setNotice(null), 2800);
    };
    useEffect(() => () => window.clearTimeout(noticeTimer.current), []);

    /* ---------------- derived ---------------- */
    const q = value.trim().toLowerCase();
    const exact = types.find((t) => t.type_name.trim().toLowerCase() === q);
    const isNew = q !== "" && !exact; // typed something that is not in the list -> show "+"
    const visible = useMemo(
        () => (filterOn && q ? types.filter((t) => t.type_name.toLowerCase().includes(q)) : types),
        [types, filterOn, q]
    );
    const exactIndex = exact ? visible.findIndex((t) => t.id === exact.id) : -1;

    /* ---------------- open / close ---------------- */
    const closeList = useCallback(() => {
        setOpen(false);
        setEditingId(null);
        setActiveIndex(-1);
    }, []);

    const openList = (showAll: boolean) => {
        if (showAll) setFilterOn(false);
        setActiveIndex(-1);
        setOpen(true);
    };

    // close when the click happens outside the field
    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => {
            if (boxRef.current && !boxRef.current.contains(e.target as Node)) closeList();
        };
        document.addEventListener("mousedown", onDown);
        return () => document.removeEventListener("mousedown", onDown);
    }, [open, closeList]);

    // close when keyboard focus leaves the field (Tab)
    const handleBlur = () => {
        setTimeout(() => {
            if (boxRef.current && !boxRef.current.contains(document.activeElement)) closeList();
        }, 0);
    };

    // keep the focus in the text box while clicking inside the list
    const keepFocus = (e: React.MouseEvent) => {
        if ((e.target as HTMLElement).tagName !== "INPUT") e.preventDefault();
    };

    // keyboard-highlighted row scrolls into view
    useEffect(() => {
        if (!open) return;
        const target = visible[activeIndex >= 0 ? activeIndex : exactIndex];
        if (target) itemRefs.current[target.id]?.scrollIntoView({ block: "nearest" });
    }, [open, activeIndex, exactIndex, visible]);

    /* ---------------- actions ---------------- */
    const choose = (name: string) => {
        onChange(name);
        setFilterOn(false);
        closeList();
    };

    const toggle = () => {
        if (open) {
            closeList();
        } else {
            inputRef.current?.focus();
            openList(true);
        }
    };

    const createType = async () => {
        const name = value.trim();
        if (!name || busy) return;
        setBusy(true);
        try {
            await createProductType({ type_name: name });
            await load();
            onChange(name);
            setFilterOn(false);
            closeList();
            showNotice("ok", `"${name}" added`);
            showSuccessToast("Record inserted successfully.");
        } catch (err) {
            console.error("Error creating type:", err);
            showNotice("err", "Failed to create product type");
            showErrorToast("Failed to insert record.");
        } finally {
            setBusy(false);
        }
    };

    const startEdit = (item: ProductTypeItem) => {
        setEditingId(item.id);
        setEditingName(item.type_name);
    };

    const saveEdit = async (item: ProductTypeItem) => {
        const name = editingName.trim();
        if (!name || busy) return;
        if (name === item.type_name) {
            setEditingId(null);
            return;
        }
        if (types.some((t) => t.id !== item.id && t.type_name.trim().toLowerCase() === name.toLowerCase())) {
            showNotice("err", `"${name}" already exists`);
            return;
        }
        setBusy(true);
        try {
            await updateProductType({ id: item.id, type_name: name });
            // the field was showing this type -> show the new name
            if (value.trim().toLowerCase() === item.type_name.trim().toLowerCase()) onChange(name);
            setEditingId(null);
            setEditingName("");
            await load();
            showNotice("ok", "Type updated");
            showSuccessToast("Record updated successfully.");
        } catch (err) {
            console.error("Error updating:", err);
            showNotice("err", "Failed to update product type");
            showErrorToast("Failed to update record.");
        } finally {
            setBusy(false);
        }
    };

    const removeType = async (item: ProductTypeItem) => {
        if (busy) return;
        if (!window.confirm("Are you sure you want to delete this type?")) return;
        setBusy(true);
        try {
            await deleteProductType(item.id);
            // the field was showing this type -> clear it
            if (value.trim().toLowerCase() === item.type_name.trim().toLowerCase()) onChange("");
            await load();
            showNotice("ok", "Type deleted");
            showSuccessToast("Record deleted successfully.");
        } catch (err) {
            console.error("Error deleting:", err);
            showNotice("err", "Failed to delete product type");
            showErrorToast("Failed to delete record.");
        } finally {
            setBusy(false);
        }
    };

    /* ---------------- keyboard ---------------- */
    const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            if (!open) return openList(true);
            const base = activeIndex >= 0 ? activeIndex : exactIndex;
            setActiveIndex(Math.min(base + 1, visible.length - 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            if (!open) return openList(true);
            const base = activeIndex >= 0 ? activeIndex : exactIndex;
            setActiveIndex(Math.max(base - 1, 0));
        } else if (e.key === "Enter") {
            if (open && activeIndex >= 0 && visible[activeIndex]) {
                e.preventDefault();
                choose(visible[activeIndex].type_name);
            } else if (open && isNew) {
                e.preventDefault();
                createType();
            }
        } else if (e.key === "Escape" && open) {
            e.stopPropagation();
            closeList();
        }
    };

    /* ---------------- render helpers ---------------- */
    // bold the part of the name that matches what is being typed
    const renderName = (name: string) => {
        if (!filterOn || !q) return name;
        const i = name.toLowerCase().indexOf(q);
        if (i < 0) return name;
        return (
            <>
                {name.slice(0, i)}
                <mark className="pts-mark">{name.slice(i, i + q.length)}</mark>
                {name.slice(i + q.length)}
            </>
        );
    };

    const activeId = visible[activeIndex >= 0 ? activeIndex : -1]?.id;

    return (
        <div ref={boxRef} style={{ flex: 1, position: "relative" }} onBlur={handleBlur}>
            <style>{css}</style>

            <label
                htmlFor={inputId}
                style={{
                    display: "block", marginBottom: "6px", fontSize: "0.85rem", fontWeight: 600,
                    color: "#334155", fontFamily: "'Poppins', sans-serif", whiteSpace: "nowrap",
                }}
            >
                Product Type
            </label>

            <div style={{ position: "relative" }}>
                <div className="pts-field" data-open={open}>
                    <input
                        ref={inputRef}
                        id={inputId}
                        className="pts-input"
                        type="text"
                        placeholder="Enter or search product type"
                        required
                        autoComplete="off"
                        role="combobox"
                        aria-expanded={open}
                        aria-controls={listId}
                        aria-autocomplete="list"
                        aria-activedescendant={open && activeId ? `${uid}-opt-${activeId}` : undefined}
                        value={value}
                        onChange={(e) => {
                            onChange(e.target.value);
                            setFilterOn(true);
                            setActiveIndex(-1);
                            setOpen(true);
                        }}
                        onFocus={() => openList(true)}
                        onClick={() => {
                            if (!open) openList(true);
                        }}
                        onKeyDown={onInputKeyDown}
                    />

                    {isNew ? (
                        // typed a name that is not in the list -> "+" inside the text box
                        <button
                            type="button"
                            className="pts-plus"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={createType}
                            disabled={busy}
                            title={`Add "${value.trim()}" as a new product type`}
                            aria-label={`Add ${value.trim()} as a new product type`}
                        >
                            <AddIcon style={{ fontSize: "20px" }} />
                        </button>
                    ) : (
                        // default: dropdown arrow
                        <button
                            type="button"
                            className="pts-arrow"
                            tabIndex={-1}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={toggle}
                            aria-label={open ? "Hide product types" : "Show product types"}
                        >
                            <KeyboardArrowDownIcon style={{ fontSize: "24px" }} />
                        </button>
                    )}
                </div>

                {open && (
                    <ul id={listId} role="listbox" className="pts-list" onMouseDown={keepFocus}>
                        {loading && <li className="pts-empty">Loading types...</li>}

                        {!loading && types.length === 0 && (
                            <li className="pts-empty">No product types yet. Type a name and press + to add it.</li>
                        )}

                        {!loading && types.length > 0 && visible.length === 0 && (
                            <li className="pts-empty">
                                No match.{isNew && <> Press <b>+</b> to add "{value.trim()}".</>}
                            </li>
                        )}

                        {visible.map((item, idx) => {
                            const isMatch = exact?.id === item.id;
                            const isActive = idx === activeIndex;
                            const editing = editingId === item.id;
                            return (
                                <li
                                    key={item.id}
                                    id={`${uid}-opt-${item.id}`}
                                    ref={(el) => {
                                        itemRefs.current[item.id] = el;
                                    }}
                                    role="option"
                                    aria-selected={isMatch}
                                    className={`pts-item${isMatch ? " is-match" : ""}${isActive ? " is-active" : ""}`}
                                    onClick={() => !editing && choose(item.type_name)}
                                >
                                    {editing ? (
                                        <div className="pts-edit" onClick={(e) => e.stopPropagation()}>
                                            <input
                                                className="pts-edit-input"
                                                type="text"
                                                autoFocus
                                                value={editingName}
                                                onChange={(e) => setEditingName(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter") {
                                                        e.preventDefault();
                                                        saveEdit(item);
                                                    } else if (e.key === "Escape") {
                                                        e.stopPropagation();
                                                        setEditingId(null);
                                                    }
                                                }}
                                            />
                                            <button
                                                type="button"
                                                className="pts-round ok"
                                                onClick={() => saveEdit(item)}
                                                disabled={busy}
                                                title="Save"
                                                aria-label="Save"
                                            >
                                                <CheckIcon style={{ fontSize: "16px" }} />
                                            </button>
                                            <button
                                                type="button"
                                                className="pts-round no"
                                                onClick={() => setEditingId(null)}
                                                title="Cancel"
                                                aria-label="Cancel"
                                            >
                                                <CloseIcon style={{ fontSize: "16px" }} />
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <span className="pts-name">{renderName(item.type_name)}</span>
                                            {isMatch && (
                                                <span className="pts-tag">
                                                    <CheckIcon style={{ fontSize: "13px" }} /> Selected
                                                </span>
                                            )}
                                            <span className="pts-actions">
                                                <button
                                                    type="button"
                                                    className="pts-act edit"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        startEdit(item);
                                                    }}
                                                    disabled={busy}
                                                    title="Edit"
                                                    aria-label={`Edit ${item.type_name}`}
                                                >
                                                    <EditIcon style={{ fontSize: "17px" }} />
                                                </button>
                                                <button
                                                    type="button"
                                                    className="pts-act del"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        removeType(item);
                                                    }}
                                                    disabled={busy}
                                                    title="Delete"
                                                    aria-label={`Delete ${item.type_name}`}
                                                >
                                                    <DeleteIcon style={{ fontSize: "17px" }} />
                                                </button>
                                            </span>
                                        </>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            {notice && (
                <div role="status" className={`pts-notice ${notice.kind}`}>
                    {notice.text}
                </div>
            )}
        </div>
    );
}
