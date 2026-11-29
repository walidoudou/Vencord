/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ChannelStore, GuildMemberStore, GuildRoleStore, GuildStore } from "@webpack/common";

import { I18nKey, t } from "./i18n";

export type TagName = "WEBHOOK" | "OWNER" | "ADMINISTRATOR" | "MODERATOR_STAFF" | "MODERATOR" | "VOICE_MODERATOR" | "CHAT_MODERATOR";

const P = {
    KICK_MEMBERS: 1n << 1n,
    BAN_MEMBERS: 1n << 2n,
    ADMINISTRATOR: 1n << 3n,
    MANAGE_CHANNELS: 1n << 4n,
    MANAGE_GUILD: 1n << 5n,
    MANAGE_MESSAGES: 1n << 13n,
    MUTE_MEMBERS: 1n << 22n,
    DEAFEN_MEMBERS: 1n << 23n,
    MOVE_MEMBERS: 1n << 24n,
    MANAGE_ROLES: 1n << 28n,
    MODERATE_MEMBERS: 1n << 40n
};

export interface TagDef {
    name: TagName;
    displayName: string;
    color: string;
    permissions?: bigint;
}

// Same priority order as MoreUserTags: the first match wins.
export const tags: TagDef[] = [
    { name: "WEBHOOK", displayName: "Webhook", color: "#5865f2" },
    { name: "OWNER", displayName: "Owner", color: "#f0b232" },
    { name: "ADMINISTRATOR", displayName: "Admin", color: "#da373c", permissions: P.ADMINISTRATOR },
    { name: "MODERATOR_STAFF", displayName: "Staff", color: "#e67e22", permissions: P.MANAGE_GUILD | P.MANAGE_CHANNELS | P.MANAGE_ROLES },
    { name: "MODERATOR", displayName: "Mod", color: "#5865f2", permissions: P.MANAGE_MESSAGES | P.KICK_MEMBERS | P.BAN_MEMBERS },
    { name: "VOICE_MODERATOR", displayName: "VC Mod", color: "#23a55a", permissions: P.MOVE_MEMBERS | P.MUTE_MEMBERS | P.DEAFEN_MEMBERS },
    { name: "CHAT_MODERATOR", displayName: "Chat Mod", color: "#1abc9c", permissions: P.MODERATE_MEMBERS }
];

export const tagDescription = (name: TagName) => t(`desc${name}` as I18nKey);

const ALL = (1n << 64n) - 1n;

function applyOverwrite(perms: bigint, ow: any) {
    if (!ow) return perms;
    return (perms & ~BigInt(ow.deny ?? 0)) | BigInt(ow.allow ?? 0);
}

/** Member permissions including channel overwrites, like MoreUserTags. */
export function computePermissions(guildId: string, userId: string, channelId?: string | null): bigint {
    const guild = GuildStore.getGuild(guildId);
    if (!guild) return 0n;
    if (guild.ownerId === userId) return ALL;

    const member = GuildMemberStore.getMember(guildId, userId);
    if (!member) return 0n;

    let perms = 0n;
    for (const roleId of [guildId, ...member.roles]) {
        const value = GuildRoleStore.getRole(guildId, roleId)?.permissions;
        if (value != null) perms |= BigInt(value);
    }
    if (perms & P.ADMINISTRATOR) return ALL;

    let channel: any = channelId ? ChannelStore.getChannel(channelId) : null;
    if (channel?.isThread?.() && channel.parent_id) channel = ChannelStore.getChannel(channel.parent_id);
    const overwrites = channel?.guild_id === guildId ? channel.permissionOverwrites : null;
    if (!overwrites) return perms;

    perms = applyOverwrite(perms, overwrites[guildId]);
    let allow = 0n, deny = 0n;
    for (const roleId of member.roles) {
        const ow = overwrites[roleId];
        if (!ow) continue;
        allow |= BigInt(ow.allow ?? 0);
        deny |= BigInt(ow.deny ?? 0);
    }
    perms = (perms & ~deny) | allow;
    return applyOverwrite(perms, overwrites[userId]);
}
