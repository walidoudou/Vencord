/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./style.css";

import { addMemberListDecorator, removeMemberListDecorator } from "@api/MemberListDecorators";
import { addMessageDecoration, removeMessageDecoration } from "@api/MessageDecorations";
import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import { getIntlMessage } from "@utils/discord";
import { classes } from "@utils/misc";
import definePlugin, { OptionType } from "@utils/types";
import { findCssClassesLazy } from "@webpack";
import { ChannelStore, GuildMemberStore, GuildRoleStore, GuildStore, SelectedChannelStore, useEffect, useRef, UserStore, useStateFromStores } from "@webpack/common";

import { t } from "./i18n";
import { computePermissions, tagDescription, TagName, tags } from "./permissions";
import { TagEditor } from "./TagEditor";

const BotTagClasses = findCssClassesLazy("botTagVerified", "botTagRegular", "botText", "px", "rem");

const VERIFIED_BOT = 1 << 16;

export interface TagSetting {
    text: string;
    color: string;
    showInChat: boolean;
    showInNotChat: boolean;
}

export const defaultTagSettings = (): Record<TagName, TagSetting> => Object.fromEntries(
    tags.map(t => [t.name, { text: t.displayName, color: t.color, showInChat: true, showInNotChat: true }])
) as any;

export const settings = definePluginSettings({
    tagSettings: {
        type: OptionType.COMPONENT,
        component: () => <TagEditor />
    },
    dontShowForBots: {
        type: OptionType.BOOLEAN,
        get description() { return t("dontShowForBots"); },
        default: false
    },
    dontShowBotTag: {
        type: OptionType.BOOLEAN,
        get description() { return t("dontShowBotTag"); },
        default: false
    },
    showOnSelf: {
        type: OptionType.BOOLEAN,
        get description() { return t("showOnSelf"); },
        default: true
    },
    useColors: {
        type: OptionType.BOOLEAN,
        get description() { return t("useColors"); },
        default: true
    },
    textColor: { type: OptionType.STRING, description: "", default: "#ffffff", hidden: true }
});

type Location = "chat" | "not-chat";

interface Result {
    tag: TagName;
    prefix: "APP" | "OP" | null;
}

function getTag(user: any, guildId: string | undefined, channelId: string | undefined, location: Location, message?: any): Result | null {
    if (!user || !guildId) return null;
    const s = settings.store as any;
    const ts: Record<TagName, TagSetting> = s.tagSettings ?? defaultTagSettings();
    const shown = (name: TagName) => (location === "chat" ? ts[name]?.showInChat : ts[name]?.showInNotChat) ?? true;

    const isWebhook = location === "chat" && !!message?.webhookId;
    if (isWebhook) return shown("WEBHOOK") ? { tag: "WEBHOOK", prefix: null } : null;

    if (user.bot && s.dontShowForBots) return null;
    if (!s.showOnSelf && user.id === UserStore.getCurrentUser()?.id) return null;

    const guild = GuildStore.getGuild(guildId);
    if (!guild) return null;
    const isOwner = guild.ownerId === user.id;
    // Like MoreUserTags: when the Owner tag is hidden, the owner gets no other tag.
    if (isOwner && !shown("OWNER")) return null;

    const perms = isOwner ? 0n : computePermissions(guildId, user.id, channelId);
    for (const t of tags) {
        if (t.name === "WEBHOOK") continue;
        const match = t.name === "OWNER" ? isOwner : !!(t.permissions && (perms & t.permissions));
        if (!match) continue;
        if (!shown(t.name)) continue;

        const channel: any = channelId ? ChannelStore.getChannel(channelId) : null;
        const isOP = location === "chat" && (channel?.isForumPost?.() || channel?.isMediaPost?.()) && channel.ownerId === user.id;
        const prefix = isOP ? "OP" : user.bot && !s.dontShowBotTag ? "APP" : null;
        return { tag: t.name, prefix };
    }
    return null;
}

function VerifiedIcon() {
    return (
        <svg className={BotTagClasses.botTagVerified} aria-hidden="true" role="img" width="16" height="16" viewBox="0 0 16 15.2">
            <path d="M7.4,11.17,4,8.62,5,7.26l2,1.53L10.64,4l1.36,1Z" fill="currentColor" />
        </svg>
    );
}

// Our tag replaces the native APP / OP tag on the same row, so hide the native one.
function useHideNativeTag(active: boolean) {
    const ref = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (!active || !el) return;
        const row = el.closest("h3, [role=\"listitem\"], li") ?? el.parentElement?.parentElement;
        if (!row) return;
        row.setAttribute("data-vc-staff-merged", "");
        return () => row.removeAttribute("data-vc-staff-merged");
    }, [active]);
    return ref;
}

function prefixText(prefix: Result["prefix"]) {
    try {
        if (prefix === "APP") return getIntlMessage("APP_TAG") || "APP";
        if (prefix === "OP") return getIntlMessage("BOT_TAG_FORUM_ORIGINAL_POSTER") || "OP";
    } catch { }
    return prefix;
}

function StaffTag({ user, guildId, channelId, location, message, memberList }: {
    user: any;
    guildId?: string;
    channelId?: string;
    location: Location;
    message?: any;
    memberList?: boolean;
}) {
    const s = settings.use() as any;
    const settingsKey = JSON.stringify(s);

    const result = useStateFromStores(
        [GuildStore, GuildMemberStore, GuildRoleStore, SelectedChannelStore, ChannelStore],
        () => {
            const cid = memberList ? SelectedChannelStore.getChannelId() : channelId;
            const gid = memberList ? ChannelStore.getChannel(cid!)?.guild_id : guildId;
            return getTag(user, gid, cid, location, message);
        },
        [user?.id, guildId, channelId, location, message?.webhookId, memberList, settingsKey],
        (a, b) => a?.tag === b?.tag && a?.prefix === b?.prefix
    );

    const replacesNative = !!result && (!!user?.bot || result.prefix === "OP");
    const ref = useHideNativeTag(replacesNative);
    if (!result) return null;

    const def = tags.find(t => t.name === result.tag)!;
    const ts: TagSetting | undefined = s.tagSettings?.[result.tag];
    const text = (ts?.text?.trim() || def.displayName).toUpperCase();
    const color = s.useColors ? (ts?.color || def.color) : undefined;
    const textColor = s.useColors ? s.textColor || undefined : undefined;
    const verified = !!user?.bot && (!!(user.publicFlags & VERIFIED_BOT) || !!user.isVerifiedBot?.());
    const prefix = prefixText(result.prefix);

    return (
        <span
            ref={ref}
            className={classes("vc-staff-badge", BotTagClasses.botTagRegular, BotTagClasses.px, BotTagClasses.rem)}
            style={{ backgroundColor: color, color: textColor }}
            title={tagDescription(result.tag)}
            data-tag={result.tag.toLowerCase()}
        >
            {verified && result.prefix === "APP" && <VerifiedIcon />}
            <span className={BotTagClasses.botText}>
                {prefix ? `${prefix}・${text}` : text}
            </span>
        </span>
    );
}

export default definePlugin({
    name: "StaffBadges",
    get description() { return t("pluginDescription"); },
    authors: [Devs.walidoudou],
    dependencies: ["MemberListDecoratorsAPI", "MessageDecorationsAPI"],
    settings,

    start() {
        const s = settings.store as any;
        const defs = defaultTagSettings();
        s.tagSettings ??= defs;
        for (const name of Object.keys(defs)) s.tagSettings[name] ??= defs[name];

        addMemberListDecorator("StaffBadges", ({ user }) => (
            <StaffTag user={user} location="not-chat" memberList />
        ), "guilds");
        addMessageDecoration("StaffBadges", ({ channel, message }) => (
            <StaffTag user={message?.author} guildId={channel?.guild_id} channelId={channel?.id} location="chat" message={message} />
        ));
    },

    stop() {
        removeMemberListDecorator("StaffBadges");
        removeMessageDecoration("StaffBadges");
    }
});
