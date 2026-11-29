/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import ErrorBoundary from "@components/ErrorBoundary";
import { Switch } from "@components/Switch";
import { extractAndLoadChunksLazy } from "@webpack";
import { ColorPicker, TextInput, useEffect, useState } from "@webpack/common";

import { defaultTagSettings, settings } from ".";
import { t as tr } from "./i18n";
import { tagDescription, tags } from "./permissions";

const requireColorPicker = extractAndLoadChunksLazy(['type:"USER_SETTINGS_MODAL_OPEN"']);

const suggested = ["#5865f2", "#f0b232", "#da373c", "#e67e22", "#23a55a", "#1abc9c", "#eb459e", "#9b59b6", "#99aab5", "#ffffff"];

const toInt = (hex?: string) => {
    const n = hex ? parseInt(hex.replace("#", ""), 16) : NaN;
    return Number.isNaN(n) ? null : n;
};
const toHex = (n: number) => "#" + n.toString(16).padStart(6, "0");

function Picker({ value, onChange }: { value: string; onChange(v: string): void; }) {
    return (
        <ErrorBoundary noop>
            <ColorPicker
                color={toInt(value)}
                showEyeDropper
                suggestedColors={suggested}
                onChange={n => n != null && onChange(toHex(n))}
            />
        </ErrorBoundary>
    );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange(v: boolean): void; }) {
    return (
        <label className="vc-staff-editor-toggle">
            <Switch checked={checked} onChange={onChange} />
            <span>{label}</span>
        </label>
    );
}

export function TagEditor() {
    const s = settings.use() as any;
    const [, setLoaded] = useState(false);
    useEffect(() => { requireColorPicker().then(() => setLoaded(true)).catch(() => { }); }, []);

    const store = settings.store as any;
    store.tagSettings ??= defaultTagSettings();
    const ts = s.tagSettings ?? defaultTagSettings();
    const textColor = s.textColor || "#ffffff";

    return (
        <div className="vc-staff-editor">
            {tags.map(t => {
                const cfg = ts[t.name] ?? { text: t.displayName, color: t.color, showInChat: true, showInNotChat: true };
                const update = (patch: Partial<typeof cfg>) => { store.tagSettings[t.name] = { ...cfg, ...patch }; };
                const color = s.useColors ? (cfg.color || t.color) : undefined;
                const off = !cfg.showInChat && !cfg.showInNotChat;

                return (
                    <div key={t.name} className="vc-staff-editor-card" data-off={off}>
                        <div className="vc-staff-editor-head">
                            <Picker value={cfg.color || t.color} onChange={v => update({ color: v })} />
                            <div className="vc-staff-editor-info">
                                <span className="vc-staff-editor-name">{t.displayName}</span>
                                <span className="vc-staff-editor-desc">{tagDescription(t.name)}</span>
                            </div>
                            <span
                                className="vc-staff-editor-preview"
                                style={{ backgroundColor: color, color: s.useColors ? textColor : undefined }}
                            >
                                {(cfg.text?.trim() || t.displayName).toUpperCase()}
                            </span>
                        </div>
                        <TextInput
                            value={cfg.text}
                            maxLength={20}
                            placeholder={tr("tagTextPlaceholder", t.displayName)}
                            onChange={(v: string) => update({ text: v })}
                        />
                        <div className="vc-staff-editor-toggles">
                            <Toggle label={tr("inMessages")} checked={cfg.showInChat ?? true} onChange={v => update({ showInChat: v })} />
                            <Toggle label={tr("inMemberList")} checked={cfg.showInNotChat ?? true} onChange={v => update({ showInNotChat: v })} />
                        </div>
                    </div>
                );
            })}

            <div className="vc-staff-editor-card">
                <div className="vc-staff-editor-head">
                    <Picker value={textColor} onChange={v => { store.textColor = v; }} />
                    <div className="vc-staff-editor-info">
                        <span className="vc-staff-editor-name">{tr("textColor")}</span>
                        <span className="vc-staff-editor-desc">{tr("textColorDesc")}</span>
                    </div>
                    <button
                        className="vc-staff-editor-reset"
                        onClick={() => { store.tagSettings = defaultTagSettings(); store.textColor = "#ffffff"; }}
                    >
                        {tr("reset")}
                    </button>
                </div>
            </div>
        </div>
    );
}
