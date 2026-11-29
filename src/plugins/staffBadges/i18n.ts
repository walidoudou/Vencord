/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { LocaleStore } from "@webpack/common";

const en = {
    pluginDescription: "Adds Owner, Admin, Staff, Mod, VC Mod, Chat Mod and Webhook tags based on permissions, merged with the APP tag for bots.",

    descWEBHOOK: "Message sent by a webhook",
    descOWNER: "Owns the server",
    descADMINISTRATOR: "Has the Administrator permission",
    descMODERATOR_STAFF: "Can manage the server, channels or roles",
    descMODERATOR: "Can manage messages, kick or ban members",
    descVOICE_MODERATOR: "Can manage voice channels",
    descCHAT_MODERATOR: "Can timeout members",

    dontShowForBots: "Don't show extra tags on bots (webhooks excluded)",
    dontShowBotTag: "On bots, only show the permission tag (hide the APP text)",
    showOnSelf: "Show the tag on yourself",
    useColors: "Custom colours (otherwise Discord's APP tag colour)",

    tagTextPlaceholder: "Tag text (default: {0})",
    inMessages: "In messages",
    inMemberList: "In the member list",
    textColor: "Text colour",
    textColorDesc: "For every tag",
    reset: "Reset"
};

const fr: typeof en = {
    pluginDescription: "Ajoute des tags Owner, Admin, Staff, Mod, VC Mod, Chat Mod et Webhook selon les permissions, fusionnés avec le tag APP pour les bots.",

    descWEBHOOK: "Message envoyé par un webhook",
    descOWNER: "Propriétaire du serveur",
    descADMINISTRATOR: "A la permission Administrateur",
    descMODERATOR_STAFF: "Peut gérer le serveur, les salons ou les rôles",
    descMODERATOR: "Peut gérer les messages, expulser ou bannir",
    descVOICE_MODERATOR: "Peut gérer les salons vocaux",
    descCHAT_MODERATOR: "Peut exclure temporairement",

    dontShowForBots: "Ne pas afficher de tags en plus sur les bots (sauf webhooks)",
    dontShowBotTag: "Sur les bots, n'afficher que le tag de permission (cache le texte APP)",
    showOnSelf: "Afficher le tag sur toi-même",
    useColors: "Couleurs personnalisées (sinon couleur du tag APP de Discord)",

    tagTextPlaceholder: "Texte du tag (par défaut : {0})",
    inMessages: "Dans les messages",
    inMemberList: "Dans la liste des membres",
    textColor: "Couleur du texte",
    textColorDesc: "Pour tous les tags",
    reset: "Réinitialiser"
};

export type I18nKey = keyof typeof en;

function locale(): string {
    try {
        return LocaleStore?.locale ?? navigator.language;
    } catch {
        return navigator.language;
    }
}

export function t(key: I18nKey, ...args: string[]): string {
    const dict = locale()?.toLowerCase().startsWith("fr") ? fr : en;
    return (dict[key] ?? en[key]).replace(/\{(\d)\}/g, (_, i) => args[+i] ?? "");
}
