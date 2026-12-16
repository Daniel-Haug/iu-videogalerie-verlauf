// ==UserScript==
// @name         IU Kaltura Video-Verlauf Tracker
// @namespace    https://github.com/Daniel-Haug/iu-videogalerie-verlauf
// @version      4.0
// @description  Lokaler Watch-History-Tracker mit DE/EN-Umschalter, Kursgruppen, Playlist-Titel, Fortschritt, Resume, "Gesehen (%)"-Badges und Leertasten-Steuerung für die IU Kaltura Videogalerie
// @match        *://mycampus-classic.iu.org/*
// @match        *://videogallery.iu.org/*
// @all-frames   true
// @grant        GM_registerMenuCommand
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @updateURL    https://raw.githubusercontent.com/Daniel-Haug/iu-videogalerie-verlauf/main/iu-kaltura-verlauf.user.js
// @downloadURL  https://raw.githubusercontent.com/Daniel-Haug/iu-videogalerie-verlauf/main/iu-kaltura-verlauf.user.js
// ==/UserScript==

(function() {
    'use strict';

    const STORAGE_KEY = 'iu_kaltura_watch_history_v2';
    const COLLAPSED_COURSES_KEY = 'iu_kaltura_collapsed_courses';
    const LANGUAGE_KEY = 'iu_kaltura_language';
    const COURSE_KEY = 'iu_kaltura_current_course';
    const COURSE_URL_KEY = 'iu_kaltura_current_course_url';
    const OPEN_MODAL_KEY = 'iu_kaltura_open_modal_trigger';
    const RESET_TRACKER_KEY = 'iu_kaltura_reset_tracker_trigger';
    const MODAL_ID = 'iu-kaltura-history-modal';
    const BTN_ID = 'iu-kaltura-inline-history-btn';
    const GALLERY_BTN_ID = 'iu-kaltura-gallery-history-btn';
    const isTopFrame = window.self === window.top;
    const host = window.location.hostname;

    const TRANSLATIONS = {
        de: {
            modalTitle: 'Zuletzt angesehene Videos',
            clearAll: 'Verlauf löschen',
            close: 'Schließen',
            empty: 'Noch keine Videos erfasst.',
            noCourse: 'Ohne Kurs',
            openCourseTooltip: 'Kursseite in neuem Tab öffnen',
            deleteItemTooltip: 'Eintrag löschen',
            toggleGroupTooltip: 'Gruppe ein-/ausklappen',
            deleteGroupTooltip: 'Alle Videos dieses Kurses löschen',
            confirmClearAll: 'Gesamten gespeicherten Videoverlauf wirklich löschen?',
            confirmDeleteGroup: (course) => `Alle Videos aus "${course}" wirklich löschen?`,
            menuShow: 'Angesehene Videos anzeigen',
            menuClear: 'Videoverlauf löschen',
            inlineBtn: 'Video Verlauf',
            badge: (pct) => `Gesehen (${pct}%)`,
            standWithDur: (pos, dur, pct) => `Stand: ${pos} / ${dur} (${pct}%)`,
            standNoDur: (pos) => `Stand: ${pos}`,
            progressOnly: (pct) => `Fortschritt: ${pct}%`,
            galleryTitleSuffix: 'IU Videogalerie'
        },
        en: {
            modalTitle: 'Recently Watched Videos',
            clearAll: 'Clear History',
            close: 'Close',
            empty: 'No videos recorded yet.',
            noCourse: 'Uncategorized',
            openCourseTooltip: 'Open course page in a new tab',
            deleteItemTooltip: 'Delete entry',
            toggleGroupTooltip: 'Expand / collapse group',
            deleteGroupTooltip: 'Delete all videos in this course',
            confirmClearAll: 'Really delete the entire saved watch history?',
            confirmDeleteGroup: (course) => `Really delete all videos from "${course}"?`,
            menuShow: 'Show Watched Videos',
            menuClear: 'Clear Watch History',
            inlineBtn: 'Watch History',
            badge: (pct) => `Watched (${pct}%)`,
            standWithDur: (pos, dur, pct) => `Position: ${pos} / ${dur} (${pct}%)`,
            standNoDur: (pos) => `Position: ${pos}`,
            progressOnly: (pct) => `Progress: ${pct}%`,
            galleryTitleSuffix: 'IU Video Gallery'
        }
    };

    function getLanguage() {
        const stored = String(GM_getValue(LANGUAGE_KEY, 'de') || 'de').toLowerCase();
        return stored === 'en' ? 'en' : 'de';
    }

    function setLanguage(lang) {
        const normalized = lang === 'en' ? 'en' : 'de';
        GM_setValue(LANGUAGE_KEY, normalized);
        return normalized;
    }

    function t(key, ...args) {
        const lang = getLanguage();
        const dict = TRANSLATIONS[lang] || TRANSLATIONS.de;
        const val = dict[key];
        return typeof val === 'function' ? val(...args) : val;
    }

    function formatWatchedAtNoSeconds(raw) {
        const str = String(raw || '').trim();
        if (!str) return '';
        // Entfernt optionalen Sekunden-Anteil wie ", 16:31:23" oder " 16:31:23" -> ", 16:31"
        const stripped = str.replace(/(\d{1,2}:\d{2}):\d{2}(?!\d)/, '$1');
        if (stripped !== str) return stripped;

        const parsed = new Date(str);
        if (!Number.isNaN(parsed.getTime())) {
            const lang = getLanguage() === 'en' ? 'en-GB' : 'de-DE';
            return parsed.toLocaleString(lang, {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
            });
        }
        return str;
    }

    function getNowFormattedNoSeconds() {
        const lang = getLanguage() === 'en' ? 'en-GB' : 'de-DE';
        return new Date().toLocaleString(lang, {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        });
    }

    function getHistory() {
        try {
            return JSON.parse(GM_getValue(STORAGE_KEY, '[]'));
        } catch (e) {
            return [];
        }
    }

    function setHistory(list) {
        GM_setValue(STORAGE_KEY, JSON.stringify(list.slice(0, 200)));
    }

    function getCollapsedCourses() {
        try {
            const parsed = JSON.parse(GM_getValue(COLLAPSED_COURSES_KEY, '[]'));
            return new Set(Array.isArray(parsed) ? parsed : []);
        } catch (e) {
            return new Set();
        }
    }

    function setCollapsedCourses(set) {
        GM_setValue(COLLAPSED_COURSES_KEY, JSON.stringify(Array.from(set)));
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&')
            .replace(/</g, '<')
            .replace(/>/g, '>')
            .replace(/"/g, '"');
    }

    function cleanCourseTitle(raw) {
        return String(raw || '')
            .replace(/\s+/g, ' ')
            .replace(/\s*:\s*video\s*gallery.*$/i, '')
            .replace(/\s*:\s*videogalerie.*$/i, '')
            .replace(/\s*\|\s*moodle.*$/i, '')
            .replace(/\s*\|\s*iu.*$/i, '')
            .trim();
    }

    function computeEntryPercent(item) {
        const storedMax = Number(item && item.maxProgressPct);
        const pos = Number(item && item.lastPositionSec);
        const dur = Number(item && item.durationSec);

        let computed = 0;
        if (Number.isFinite(pos) && pos > 0 && Number.isFinite(dur) && dur > 0) {
            computed = Math.min(100, Math.max(1, Math.round((pos / dur) * 100)));
        }

        const best = Math.max(
            Number.isFinite(storedMax) ? storedMax : 0,
            computed
        );

        return Math.min(100, Math.max(0, Math.round(best)));
    }

    function formatTime(sec) {
        const total = Math.max(0, Math.floor(Number(sec) || 0));
        const h = Math.floor(total / 3600);
        const m = Math.floor((total % 3600) / 60);
        const s = total % 60;
        const mm = String(m).padStart(2, '0');
        const ss = String(s).padStart(2, '0');
        return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
    }

    function formatProgressText(item) {
        const pct = computeEntryPercent(item);
        const pos = Number(item && item.lastPositionSec);
        const dur = Number(item && item.durationSec);

        if (pct === 100 && Number.isFinite(dur) && dur > 0 && (!Number.isFinite(pos) || pos === 0)) {
            return t('standWithDur', formatTime(dur), formatTime(dur), 100);
        }

        if (Number.isFinite(pos) && pos > 0) {
            if (Number.isFinite(dur) && dur > 0) {
                return t('standWithDur', formatTime(pos), formatTime(dur), pct);
            }
            return t('standNoDur', formatTime(pos));
        }

        if (pct > 0) {
            return t('progressOnly', pct);
        }

        return '';
    }

    function triggerOpenModal() {
        GM_setValue(OPEN_MODAL_KEY, JSON.stringify({ ts: Date.now(), nonce: Math.random() }));
    }

    function triggerTrackerReset(title = '') {
        GM_setValue(RESET_TRACKER_KEY, JSON.stringify({
            title: String(title || ''),
            ts: Date.now(),
            nonce: Math.random()
        }));
    }

    // Nur im obersten Hauptfenster das Modal anzeigen und verwalten
    if (isTopFrame) {
        function closeHistoryModal() {
            const existing = document.getElementById(MODAL_ID);
            if (existing) existing.remove();
        }

        function renderItemRow(item, globalIdx) {
            const targetUrl = item.url || 'https://mycampus-classic.iu.org/';
            const progressText = formatProgressText(item);
            const formattedTime = formatWatchedAtNoSeconds(item.watchedAt);
            const metaLine = progressText
                ? `${escapeHtml(formattedTime)} · ${escapeHtml(progressText)}`
                : escapeHtml(formattedTime);
            const playlistSuffix = item.playlistTitle
                ? `<span class="iu-kh-playlist"> | ${escapeHtml(item.playlistTitle)}</span>`
                : '';

            return `
                <div class="iu-kh-item" data-index="${globalIdx}" data-url="${escapeHtml(targetUrl)}" title="${escapeHtml(t('openCourseTooltip'))}">
                    <div class="iu-kh-index">#${globalIdx + 1}</div>
                    <div class="iu-kh-main">
                        <div class="iu-kh-title">${escapeHtml(item.title)}${playlistSuffix}</div>
                        <div class="iu-kh-time">${metaLine}</div>
                    </div>
                    <button type="button" class="iu-kh-del-item" data-index="${globalIdx}" title="${escapeHtml(t('deleteItemTooltip'))}">✕</button>
                </div>
            `;
        }

        function buildGroupedRowsHtml(list, collapsedCourses) {
            const groups = [];
            const groupMap = new Map();
            const fallbackCourse = t('noCourse');

            list.forEach((item, globalIdx) => {
                const courseLabel = (item.course || '').trim() || fallbackCourse;
                if (!groupMap.has(courseLabel)) {
                    const groupObj = { course: courseLabel, entries: [] };
                    groupMap.set(courseLabel, groupObj);
                    groups.push(groupObj);
                }
                groupMap.get(courseLabel).entries.push({ item, globalIdx });
            });

            return groups.map(group => {
                const isCollapsed = collapsedCourses.has(group.course);
                const encodedCourse = encodeURIComponent(group.course);
                const itemsHtml = group.entries
                    .map(({ item, globalIdx }) => renderItemRow(item, globalIdx))
                    .join('');

                return `
                    <div class="iu-kh-group ${isCollapsed ? 'is-collapsed' : ''}" data-course-encoded="${encodedCourse}">
                        <div class="iu-kh-group-header" data-course-encoded="${encodedCourse}" title="${escapeHtml(t('toggleGroupTooltip'))}">
                            <span class="iu-kh-chevron">▾</span>
                            <span class="iu-kh-group-title">${escapeHtml(group.course)}</span>
                            <span class="iu-kh-group-count">${group.entries.length}</span>
                            <button type="button" class="iu-kh-del-group" data-course-encoded="${encodedCourse}" title="${escapeHtml(t('deleteGroupTooltip'))}">🗑️</button>
                        </div>
                        <div class="iu-kh-group-items">${itemsHtml}</div>
                    </div>
                `;
            }).join('');
        }

        function openHistoryModal() {
            const existing = document.getElementById(MODAL_ID);
            if (existing) existing.remove();

            const list = getHistory();
            const collapsedCourses = getCollapsedCourses();
            const currentLangLabel = getLanguage().toUpperCase();
            const rowsHtml = list.length === 0
                ? `<div class="iu-kh-empty">${escapeHtml(t('empty'))}</div>`
                : buildGroupedRowsHtml(list, collapsedCourses);

            const modal = document.createElement('div');
            modal.id = MODAL_ID;
            modal.innerHTML = `
                <style>
                    #${MODAL_ID} {
                        position: fixed;
                        inset: 0;
                        z-index: 2147483647;
                        background: rgba(8, 11, 18, 0.84);
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        padding: 20px;
                        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                        overscroll-behavior: contain;
                        transform: translateZ(0);
                    }
                    #${MODAL_ID} .iu-kh-card {
                        width: 100%;
                        max-width: 680px;
                        max-height: 82vh;
                        min-height: 0;
                        background: #141820;
                        color: #f8fafc !important;
                        border: 1px solid rgba(255, 255, 255, 0.14);
                        border-radius: 14px;
                        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.65);
                        display: flex;
                        flex-direction: column;
                        overflow: hidden;
                        overscroll-behavior: contain;
                        transform: translateZ(0);
                    }
                    #${MODAL_ID} .iu-kh-header {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 12px;
                        padding: 15px 20px;
                        background: #1b212c;
                        border-bottom: 1px solid rgba(255, 255, 255, 0.09);
                        flex-shrink: 0;
                    }
                    #${MODAL_ID} .iu-kh-header h2 {
                        margin: 0 !important;
                        padding: 0 !important;
                        font-size: 16px !important;
                        font-weight: 600 !important;
                        color: #ffffff !important;
                        line-height: 1.3 !important;
                    }
                    #${MODAL_ID} .iu-kh-actions {
                        display: flex;
                        align-items: center;
                        gap: 8px;
                    }
                    #${MODAL_ID} .iu-kh-lang-btn {
                        background: rgba(59, 130, 246, 0.16);
                        color: #dbeafe !important;
                        border: 1px solid rgba(96, 165, 250, 0.38);
                        border-radius: 8px;
                        padding: 6px 11px;
                        font-size: 12px;
                        font-weight: 600;
                        cursor: pointer;
                        white-space: nowrap;
                    }
                    #${MODAL_ID} .iu-kh-lang-btn:hover {
                        background: rgba(59, 130, 246, 0.28);
                        border-color: rgba(147, 197, 253, 0.65);
                    }
                    #${MODAL_ID} .iu-kh-clear-all {
                        background: rgba(239, 68, 68, 0.16);
                        color: #fecaca !important;
                        border: 1px solid rgba(239, 68, 68, 0.35);
                        border-radius: 8px;
                        padding: 6px 12px;
                        font-size: 12px;
                        font-weight: 600;
                        cursor: pointer;
                        white-space: nowrap;
                    }
                    #${MODAL_ID} .iu-kh-clear-all:hover {
                        background: rgba(239, 68, 68, 0.28);
                    }
                    #${MODAL_ID} .iu-kh-close {
                        background: rgba(255, 255, 255, 0.1);
                        color: #ffffff !important;
                        border: none;
                        border-radius: 8px;
                        width: 32px;
                        height: 32px;
                        font-size: 15px;
                        cursor: pointer;
                        flex-shrink: 0;
                    }
                    #${MODAL_ID} .iu-kh-close:hover {
                        background: rgba(255, 255, 255, 0.2);
                    }
                    #${MODAL_ID} .iu-kh-list {
                        flex: 1 1 auto;
                        min-height: 0;
                        padding: 14px 16px 14px 20px;
                        overflow-y: auto;
                        overscroll-behavior: contain;
                        display: flex;
                        flex-direction: column;
                        gap: 12px;
                        scrollbar-width: thin;
                        scrollbar-color: rgba(148, 163, 184, 0.32) transparent;
                    }
                    #${MODAL_ID} .iu-kh-list::-webkit-scrollbar {
                        width: 6px;
                    }
                    #${MODAL_ID} .iu-kh-list::-webkit-scrollbar-track {
                        background: transparent;
                    }
                    #${MODAL_ID} .iu-kh-list::-webkit-scrollbar-thumb {
                        background: rgba(148, 163, 184, 0.3);
                        border-radius: 999px;
                    }
                    #${MODAL_ID} .iu-kh-list::-webkit-scrollbar-thumb:hover {
                        background: rgba(148, 163, 184, 0.55);
                    }
                    #${MODAL_ID} .iu-kh-group {
                        border-radius: 12px;
                        background: rgba(255, 255, 255, 0.025);
                        border: 1px solid rgba(255, 255, 255, 0.08);
                        overflow: hidden;
                        flex-shrink: 0;
                    }
                    #${MODAL_ID} .iu-kh-group-header {
                        display: flex;
                        align-items: center;
                        gap: 10px;
                        padding: 10px 14px;
                        background: rgba(59, 130, 246, 0.11);
                        border-bottom: 1px solid rgba(255, 255, 255, 0.07);
                        cursor: pointer;
                        user-select: none;
                    }
                    #${MODAL_ID} .iu-kh-group.is-collapsed .iu-kh-group-header {
                        border-bottom: none;
                    }
                    #${MODAL_ID} .iu-kh-group-header:hover {
                        background: rgba(59, 130, 246, 0.18);
                    }
                    #${MODAL_ID} .iu-kh-chevron {
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        width: 24px;
                        height: 24px;
                        color: #93c5fd !important;
                        font-size: 24px;
                        line-height: 1;
                        transition: transform 0.16s ease;
                        flex-shrink: 0;
                    }
                    #${MODAL_ID} .iu-kh-group.is-collapsed .iu-kh-chevron {
                        transform: rotate(-90deg);
                    }
                    #${MODAL_ID} .iu-kh-group-title {
                        flex: 1;
                        min-width: 0;
                        font-size: 13px;
                        font-weight: 700;
                        color: #e2e8f0 !important;
                        word-break: break-word;
                    }
                    #${MODAL_ID} .iu-kh-group-count {
                        font-size: 11px;
                        font-weight: 700;
                        color: #bfdbfe !important;
                        background: rgba(59, 130, 246, 0.22);
                        padding: 2px 8px;
                        border-radius: 999px;
                        flex-shrink: 0;
                    }
                    #${MODAL_ID} .iu-kh-del-group {
                        background: rgba(255, 255, 255, 0.06);
                        color: #e2e8f0 !important;
                        border: 1px solid rgba(255, 255, 255, 0.1);
                        border-radius: 8px;
                        width: 30px;
                        height: 30px;
                        font-size: 14px;
                        line-height: 1;
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        cursor: pointer;
                        flex-shrink: 0;
                    }
                    #${MODAL_ID} .iu-kh-del-group:hover {
                        color: #fecaca !important;
                        background: rgba(239, 68, 68, 0.26);
                        border-color: rgba(239, 68, 68, 0.45);
                    }
                    #${MODAL_ID} .iu-kh-group-items {
                        padding: 10px;
                        display: flex;
                        flex-direction: column;
                        gap: 8px;
                    }
                    #${MODAL_ID} .iu-kh-group.is-collapsed .iu-kh-group-items {
                        display: none;
                    }
                    #${MODAL_ID} .iu-kh-item {
                        display: flex;
                        align-items: center;
                        gap: 12px;
                        padding: 10px 12px;
                        border-radius: 10px;
                        background: rgba(255, 255, 255, 0.035);
                        border: 1px solid rgba(255, 255, 255, 0.06);
                        cursor: pointer;
                    }
                    #${MODAL_ID} .iu-kh-item:hover {
                        background: rgba(59, 130, 246, 0.14);
                        border-color: rgba(96, 165, 250, 0.4);
                    }
                    #${MODAL_ID} .iu-kh-index {
                        font-weight: 700;
                        color: #60a5fa !important;
                        font-size: 13px;
                        flex-shrink: 0;
                    }
                    #${MODAL_ID} .iu-kh-main {
                        flex: 1;
                        min-width: 0;
                    }
                    #${MODAL_ID} .iu-kh-title {
                        font-size: 14px;
                        font-weight: 600;
                        color: #ffffff !important;
                        word-break: break-word;
                    }
                    #${MODAL_ID} .iu-kh-playlist {
                        font-weight: 500;
                        color: #cbd5e1 !important;
                    }
                    #${MODAL_ID} .iu-kh-time {
                        font-size: 12px;
                        color: #94a3b8 !important;
                        margin-top: 3px;
                    }
                    #${MODAL_ID} .iu-kh-del-item {
                        background: rgba(255, 255, 255, 0.06);
                        color: #cbd5e1 !important;
                        border: 1px solid rgba(255, 255, 255, 0.1);
                        border-radius: 9px;
                        width: 36px;
                        height: 36px;
                        font-size: 15px;
                        font-weight: 700;
                        line-height: 1;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        cursor: pointer;
                        flex-shrink: 0;
                    }
                    #${MODAL_ID} .iu-kh-del-item:hover {
                        color: #fecaca !important;
                        background: rgba(239, 68, 68, 0.24);
                        border-color: rgba(239, 68, 68, 0.45);
                    }
                    #${MODAL_ID} .iu-kh-empty {
                        text-align: center;
                        padding: 32px 12px;
                        color: #94a3b8 !important;
                        font-size: 14px;
                    }
                </style>
                <div class="iu-kh-card">
                    <div class="iu-kh-header">
                        <h2>${escapeHtml(t('modalTitle'))}</h2>
                        <div class="iu-kh-actions">
                            <button type="button" class="iu-kh-lang-btn">Language: ${currentLangLabel}</button>
                            <button type="button" class="iu-kh-clear-all">${escapeHtml(t('clearAll'))}</button>
                            <button type="button" class="iu-kh-close" title="${escapeHtml(t('close'))}">✕</button>
                        </div>
                    </div>
                    <div class="iu-kh-list">${rowsHtml}</div>
                </div>
            `;

            const listEl = modal.querySelector('.iu-kh-list');
            modal.addEventListener('wheel', (e) => {
                if (!listEl) {
                    e.preventDefault();
                    return;
                }
                const maxScrollTop = listEl.scrollHeight - listEl.clientHeight;
                if (maxScrollTop <= 0) {
                    e.preventDefault();
                    return;
                }
                const deltaY = e.deltaY;
                const atTop = listEl.scrollTop <= 0 && deltaY < 0;
                const atBottom = listEl.scrollTop >= maxScrollTop - 1 && deltaY > 0;
                if (atTop || atBottom) {
                    e.preventDefault();
                } else if (!listEl.contains(e.target)) {
                    listEl.scrollTop += deltaY;
                    e.preventDefault();
                }
            }, { passive: false });

            modal.addEventListener('click', (e) => {
                if (e.target === modal || e.target.classList.contains('iu-kh-close')) {
                    closeHistoryModal();
                    return;
                }

                if (e.target.classList.contains('iu-kh-lang-btn')) {
                    const nextLang = getLanguage() === 'de' ? 'en' : 'de';
                    setLanguage(nextLang);
                    openHistoryModal();
                    return;
                }

                if (e.target.classList.contains('iu-kh-clear-all')) {
                    if (confirm(t('confirmClearAll'))) {
                        setHistory([]);
                        setCollapsedCourses(new Set());
                        triggerTrackerReset('');
                        openHistoryModal();
                    }
                    return;
                }

                const delGroupBtn = e.target.closest('.iu-kh-del-group');
                if (delGroupBtn) {
                    e.stopPropagation();
                    const encoded = delGroupBtn.getAttribute('data-course-encoded') || '';
                    const courseName = decodeURIComponent(encoded);
                    if (confirm(t('confirmDeleteGroup', courseName))) {
                        const updated = getHistory().filter(
                            item => ((item.course || '').trim() || t('noCourse')) !== courseName
                        );
                        setHistory(updated);
                        const nextCollapsed = getCollapsedCourses();
                        nextCollapsed.delete(courseName);
                        setCollapsedCourses(nextCollapsed);
                        triggerTrackerReset('');
                        openHistoryModal();
                    }
                    return;
                }

                const groupHeader = e.target.closest('.iu-kh-group-header');
                if (groupHeader) {
                    const encoded = groupHeader.getAttribute('data-course-encoded') || '';
                    const courseName = decodeURIComponent(encoded);
                    const groupEl = groupHeader.closest('.iu-kh-group');
                    const nextCollapsed = getCollapsedCourses();
                    if (nextCollapsed.has(courseName)) {
                        nextCollapsed.delete(courseName);
                        if (groupEl) groupEl.classList.remove('is-collapsed');
                    } else {
                        nextCollapsed.add(courseName);
                        if (groupEl) groupEl.classList.add('is-collapsed');
                    }
                    setCollapsedCourses(nextCollapsed);
                    return;
                }

                const delBtn = e.target.closest('.iu-kh-del-item');
                if (delBtn) {
                    e.stopPropagation();
                    const idx = Number(delBtn.getAttribute('data-index'));
                    const currentList = getHistory();
                    const deletedItem = currentList[idx];
                    const updated = currentList.filter((_, i) => i !== idx);
                    setHistory(updated);
                    triggerTrackerReset(deletedItem ? deletedItem.title : '');
                    openHistoryModal();
                    return;
                }

                const itemEl = e.target.closest('.iu-kh-item');
                if (itemEl) {
                    const url = itemEl.getAttribute('data-url');
                    if (url) {
                        window.open(url, '_blank', 'noopener,noreferrer');
                    }
                }
            });

            document.body.appendChild(modal);
        }

        if (typeof GM_addValueChangeListener === 'function') {
            GM_addValueChangeListener(OPEN_MODAL_KEY, (_name, _oldVal, _newVal, remote) => {
                if (remote) openHistoryModal();
            });

            GM_addValueChangeListener(STORAGE_KEY, (_name, _oldVal, _newVal, remote) => {
                if (remote && document.getElementById(MODAL_ID)) {
                    openHistoryModal();
                }
            });

            GM_addValueChangeListener(LANGUAGE_KEY, (_name, _oldVal, _newVal, remote) => {
                if (remote && document.getElementById(MODAL_ID)) {
                    openHistoryModal();
                }
            });
        }

        if (typeof GM_registerMenuCommand === 'function') {
            GM_registerMenuCommand(t('menuShow'), openHistoryModal);
            GM_registerMenuCommand(t('menuClear'), () => {
                if (confirm(t('confirmClearAll'))) {
                    setHistory([]);
                    setCollapsedCourses(new Set());
                    triggerTrackerReset('');
                    if (document.getElementById(MODAL_ID)) {
                        openHistoryModal();
                    }
                }
            });
        }

        if (host === 'mycampus-classic.iu.org') {
            if (!window.name || !window.name.startsWith('iu_kh_tab_')) {
                window.name = `iu_kh_tab_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
            }
            const tabCourseKey = `${COURSE_KEY}_${window.name}`;
            const tabCourseUrlKey = `${COURSE_URL_KEY}_${window.name}`;

            function applyCampusLayoutStyles() {
                if (document.getElementById('iu-kh-campus-layout-style')) return;
                const styleEl = document.createElement('style');
                styleEl.id = 'iu-kh-campus-layout-style';
                styleEl.textContent = `
                    /* Macht den Videoplayer so hoch wie das Browserfenster */
                    #contentframe {
                        height: 100vh !important;
                    }

                    /* Entfernt den unteren Rand der Navigationsleiste */
                    nav.navbar {
                        margin-bottom: 0 !important;
                    }

                    #page-wrapper {
                        padding: 0 !important;
                    }

                    h2, .h2 {
                        font-size: 1rem;
                        margin-left: 23px !important;
                    }

                    :root {
                        --vc-nav-height: 0px;
                    }

                    .navbar {
                        max-height: 0;
                    }
                `;
                (document.head || document.documentElement).appendChild(styleEl);
            }
            applyCampusLayoutStyles();

            function detectAndSaveCourse() {
                const heading = Array.from(document.querySelectorAll('h1, h2, .page-header-headings'))
                    .map(el => el.textContent.replace(/\s+/g, ' ').trim())
                    .find(t => /video\s*gallery|videogalerie/i.test(t));

                const courseName = cleanCourseTitle(heading || document.title);

                if (courseName && courseName.length >= 2) {
                    GM_setValue(COURSE_KEY, courseName);
                    GM_setValue(tabCourseKey, courseName);
                }

                if (window.location.href.includes('courseid=')) {
                    GM_setValue(COURSE_URL_KEY, window.location.href);
                    GM_setValue(tabCourseUrlKey, window.location.href);
                }
            }

            detectAndSaveCourse();
            setInterval(detectAndSaveCourse, 2000);
        }
    }

    // Im eingebetteten Kaltura-Frame tracken UND den Button in #stats_wrap einbauen
    if (!isTopFrame && host === 'videogallery.iu.org') {
        let lastEntryKey = '';
        let lastSavedPosSec = -1;
        let lastSavedPct = -1;
        let lastSavedAtMs = 0;
        let resumedForTitle = '';
        let isUserSeeking = false;
        let scrubBlockUntilMs = 0;
        let lastObservedVideoSec = null;
        let boundVideoEl = null;

        let trackedTitle = '';
        let playedSecondsForCurrentVideo = 0;
        let lastTickTime = Date.now();

        function resetActivePlaybackState(keepResume = false) {
            playedSecondsForCurrentVideo = 0;
            lastEntryKey = '';
            lastSavedPosSec = -1;
            lastSavedPct = -1;
            lastSavedAtMs = 0;
            lastTickTime = Date.now();
            scrubBlockUntilMs = 0;
            lastObservedVideoSec = null;
            if (!keepResume) {
                resumedForTitle = '';
            }
        }

        if (typeof GM_addValueChangeListener === 'function') {
            GM_addValueChangeListener(RESET_TRACKER_KEY, (_name, _oldVal, newVal) => {
                try {
                    const payload = JSON.parse(newVal || '{}');
                    const currentTitle = getEntryTitle();
                    if (!payload.title || payload.title === currentTitle) {
                        resetActivePlaybackState(false);
                    }
                } catch (_e) {
                    resetActivePlaybackState(false);
                }
            });

            GM_addValueChangeListener(LANGUAGE_KEY, () => {
                syncInlineButtonLabels();
                updatePlaylistWatchedBadges();
            });
        }

        function triggerScrubCooldown() {
            scrubBlockUntilMs = Date.now() + 5000;
            playedSecondsForCurrentVideo = 0;
            lastTickTime = Date.now();
        }

        function bindVideoSeekEvents(video) {
            if (!video || video === boundVideoEl) return;
            boundVideoEl = video;

            video.addEventListener('seeking', () => {
                isUserSeeking = true;
                triggerScrubCooldown();
            });

            video.addEventListener('seeked', () => {
                isUserSeeking = false;
                if (Number.isFinite(video.currentTime)) {
                    lastObservedVideoSec = video.currentTime;
                }
                triggerScrubCooldown();
            });
        }

        function setImportantStyle(el, prop, value) {
            if (!el) return;
            el.style.setProperty(prop, value, 'important');
        }

        function clearImportantStyle(el, prop) {
            if (!el) return;
            el.style.removeProperty(prop);
        }

        function formatBadgeLabel(entry) {
            const pct = computeEntryPercent(entry);
            return t('badge', pct);
        }

        function updatePlaylistWatchedBadges() {
            const items = document.querySelectorAll('[data-testid="playlist_item"]');
            if (!items.length) return;

            const watchedByTitle = new Map();
            getHistory().forEach(entry => {
                const normTitle = (entry.title || '').replace(/\s+/g, ' ').trim();
                if (!normTitle) return;
                const prev = watchedByTitle.get(normTitle);
                if (!prev || computeEntryPercent(entry) > computeEntryPercent(prev)) {
                    watchedByTitle.set(normTitle, entry);
                }
            });

            items.forEach(item => {
                const titleEl = item.querySelector('[class*="playlistItemTitle"]');
                const metaEl = item.querySelector('[class*="playlistItemMetadata"]');
                if (!titleEl) return;

                const itemTitle = titleEl.textContent.replace(/\s+/g, ' ').trim();
                const matchedEntry = watchedByTitle.get(itemTitle);
                const isWatched = Boolean(matchedEntry);
                let badge = item.querySelector('.iu-kaltura-watched-badge');

                if (isWatched) {
                    if (metaEl) {
                        setImportantStyle(metaEl, 'display', 'flex');
                        setImportantStyle(metaEl, 'flex-direction', 'row');
                        setImportantStyle(metaEl, 'flex-wrap', 'nowrap');
                        setImportantStyle(metaEl, 'align-items', 'center');
                        setImportantStyle(metaEl, 'justify-content', 'space-between');
                        setImportantStyle(metaEl, 'gap', '10px');
                        setImportantStyle(metaEl, 'flex', '1 1 auto');
                        setImportantStyle(metaEl, 'min-width', '0');
                        setImportantStyle(metaEl, 'height', 'auto');
                    }

                    setImportantStyle(titleEl, 'display', 'flex');
                    setImportantStyle(titleEl, 'align-items', 'center');
                    setImportantStyle(titleEl, 'width', 'auto');
                    setImportantStyle(titleEl, 'max-width', '100%');
                    setImportantStyle(titleEl, 'flex', '1 1 auto');
                    setImportantStyle(titleEl, 'min-width', '0');
                    setImportantStyle(titleEl, 'margin', '0');
                    setImportantStyle(titleEl, 'padding', '0');
                    setImportantStyle(titleEl, 'text-align', 'left');
                    setImportantStyle(titleEl, 'line-height', '1.25');

                    const labelText = formatBadgeLabel(matchedEntry);

                    if (!badge) {
                        badge = document.createElement('span');
                        badge.className = 'iu-kaltura-watched-badge';
                        badge.style.cssText = [
                            'display: inline-flex',
                            'align-items: center',
                            'justify-content: center',
                            'gap: 4px',
                            'margin: 0',
                            'padding: 3px 8px',
                            'border-radius: 999px',
                            'background: rgba(34, 197, 94, 0.18)',
                            'border: 1px solid rgba(74, 222, 128, 0.45)',
                            'color: #86efac',
                            'font-size: 11px',
                            'font-weight: 700',
                            'line-height: 1.2',
                            'flex: 0 0 auto',
                            'white-space: nowrap'
                        ].join(';');

                        if (metaEl) {
                            metaEl.appendChild(badge);
                        } else {
                            item.appendChild(badge);
                        }
                    }

                    if (badge.textContent !== labelText) {
                        badge.textContent = labelText;
                    }
                } else {
                    [
                        'display', 'flex-direction', 'flex-wrap', 'align-items',
                        'justify-content', 'gap', 'flex', 'min-width', 'height'
                    ].forEach(prop => clearImportantStyle(metaEl, prop));

                    [
                        'display', 'align-items', 'width', 'max-width',
                        'flex', 'min-width', 'margin', 'padding', 'text-align', 'line-height'
                    ].forEach(prop => clearImportantStyle(titleEl, prop));

                    if (badge) badge.remove();
                }
            });
        }

        function syncInlineButtonLabels() {
            const btnLabel = t('inlineBtn');
            [GALLERY_BTN_ID, BTN_ID].forEach(id => {
                const btn = document.getElementById(id);
                if (btn && btn.textContent !== btnLabel) {
                    btn.textContent = btnLabel;
                }
            });
        }

        function ensureInlineButton() {
            const baseBtnStyle = [
                'display: inline-flex',
                'align-items: center',
                'justify-content: center',
                'box-sizing: border-box',
                'padding: 12px 18px',
                'margin-top: 6px',
                'margin-bottom: 6px',
                'border-radius: 10px',
                'border: 1px solid rgba(96, 165, 250, 0.5)',
                'background: #1b212c',
                'color: #ffffff',
                'font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                'font-size: 16px',
                'font-weight: 700',
                'line-height: 18px',
                'cursor: pointer'
            ].join(';');

            function bindButtonEvents(buttonEl) {
                buttonEl.addEventListener('mouseenter', () => {
                    buttonEl.style.background = '#263042';
                    buttonEl.style.borderColor = '#93c5fd';
                });
                buttonEl.addEventListener('mouseleave', () => {
                    buttonEl.style.background = '#1b212c';
                    buttonEl.style.borderColor = 'rgba(96, 165, 250, 0.5)';
                });
                buttonEl.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    triggerOpenModal();
                });
            }

            const btnLabel = t('inlineBtn');

            const tabWrapper = document.querySelector('.category-tabs__wrapper');
            if (tabWrapper) {
                tabWrapper.style.setProperty('display', 'flex', 'important');
                tabWrapper.style.setProperty('align-items', 'center', 'important');
                tabWrapper.style.setProperty('justify-content', 'space-between', 'important');
                tabWrapper.style.setProperty('flex-wrap', 'wrap', 'important');
                tabWrapper.style.setProperty('gap', '12px', 'important');
                tabWrapper.style.setProperty('overflow', 'visible', 'important');

                if (!document.getElementById(GALLERY_BTN_ID)) {
                    const galBtn = document.createElement('button');
                    galBtn.id = GALLERY_BTN_ID;
                    galBtn.type = 'button';
                    galBtn.textContent = btnLabel;
                    galBtn.style.cssText = `${baseBtnStyle}; margin-left: auto; flex-shrink: 0;`;
                    bindButtonEvents(galBtn);
                    tabWrapper.appendChild(galBtn);
                }
            }

            const statsWrap = document.getElementById('stats_wrap');
            if (statsWrap && !document.getElementById(BTN_ID)) {
                const btn = document.createElement('button');
                btn.id = BTN_ID;
                btn.type = 'button';
                btn.textContent = btnLabel;
                btn.style.cssText = `${baseBtnStyle}; float: right; margin-top: 8px; margin-bottom: 4px; margin-right: 7px;`;
                bindButtonEvents(btn);
                statsWrap.appendChild(btn);
            }

            syncInlineButtonLabels();
        }

        function getPlaylistTitle() {
            const selectors = [
                '[data-testid="playlist_title"]',
                '[class*="playlistTitle"]',
                '[class*="playlistHeader"] h1',
                '[class*="playlistHeader"] h2',
                '[class*="playlistHeader"] [class*="title"]',
                '.playlist-title',
                '#playlistTitle'
            ];

            for (const sel of selectors) {
                const el = document.querySelector(sel);
                if (el) {
                    const txt = el.textContent.replace(/\s+/g, ' ').trim();
                    if (txt && txt.toLowerCase() !== 'playlists') {
                        return txt;
                    }
                }
            }

            const activePlaylistItem = document.querySelector('[data-testid="playlist_item"]');
            if (activePlaylistItem) {
                const container = activePlaylistItem.closest('[class*="playlist"]');
                if (container) {
                    const heading = container.querySelector('h1, h2, h3, [class*="header"] [class*="title"]');
                    if (heading) {
                        const txt = heading.textContent.replace(/\s+/g, ' ').trim();
                        if (txt && txt.toLowerCase() !== 'playlists') {
                            return txt;
                        }
                    }
                }
            }

            return '';
        }

        function hasPlayedMoreThanFiveSeconds(title) {
            const now = Date.now();
            const deltaSec = Math.min((now - lastTickTime) / 1000, 2);
            lastTickTime = now;

            if (title !== trackedTitle) {
                trackedTitle = title;
                resetActivePlaybackState(false);
            }

            const video = document.querySelector('video');
            if (!video) return false;
            bindVideoSeekEvents(video);

            const curSec = Number.isFinite(video.currentTime) ? video.currentTime : 0;
            if (lastObservedVideoSec !== null) {
                const jumpDelta = Math.abs(curSec - lastObservedVideoSec);
                const expectedMaxDelta = Math.max(2.5, deltaSec + 1.5);
                if (jumpDelta > expectedMaxDelta) {
                    triggerScrubCooldown();
                }
            }
            lastObservedVideoSec = curSec;

            const isActivelyPlaying =
                !video.paused &&
                !video.ended &&
                !video.seeking &&
                !isUserSeeking &&
                now >= scrubBlockUntilMs &&
                video.readyState >= 2;

            if (isActivelyPlaying && deltaSec > 0) {
                playedSecondsForCurrentVideo += deltaSec;
            }

            return playedSecondsForCurrentVideo > 5;
        }

        function computeResumePosition(video) {
            const title = getEntryTitle();
            if (!title || !video) return null;

            const existing = getHistory().find(item => item.title === title);
            if (!existing) return null;

            const savedPos = Number(existing.lastPositionSec);
            if (!Number.isFinite(savedPos) || savedPos <= 5) return null;

            const dur = Number.isFinite(video.duration) && video.duration > 0
                ? video.duration
                : Number(existing.durationSec);

            if (Number.isFinite(dur) && dur > 0 && savedPos >= dur - 8) {
                return null;
            }

            const target = Math.max(0, savedPos - 3);
            if (Number.isFinite(dur) && dur > 0) {
                return Math.min(target, Math.max(0, dur - 2));
            }
            return target;
        }

        function maybeSeekToSavedPosition(title) {
            if (!title || resumedForTitle === title) return;
            const video = document.querySelector('video');
            if (!video || video.readyState < 1) return;

            const seekTo = computeResumePosition(video);
            resumedForTitle = title;

            if (seekTo !== null && Math.abs((video.currentTime || 0) - seekTo) > 2) {
                try {
                    video.currentTime = seekTo;
                    lastObservedVideoSec = seekTo;
                } catch (e) {
                    resumedForTitle = '';
                }
            }
        }

        function resolveCourseInfo() {
            const globalCourse = cleanCourseTitle(GM_getValue(COURSE_KEY, ''));
            const globalUrl = GM_getValue(COURSE_URL_KEY, '').trim() || 'https://mycampus-classic.iu.org/';
            const tabId = window.name && window.name.startsWith('iu_kh_tab_') ? window.name : '';
            const tabCourse = tabId ? cleanCourseTitle(GM_getValue(`${COURSE_KEY}_${tabId}`, '')) : '';
            const tabUrl = tabId ? GM_getValue(`${COURSE_URL_KEY}_${tabId}`, '').trim() : '';

            return {
                course: tabCourse || globalCourse,
                courseUrl: tabUrl || globalUrl
            };
        }

        function saveWatchedVideo(title) {
            if (!title) return;
            const video = document.querySelector('video');
            const currentSec = video && Number.isFinite(video.currentTime) ? Math.floor(video.currentTime) : 0;
            const durationSec = video && Number.isFinite(video.duration) && video.duration > 0
                ? Math.floor(video.duration)
                : 0;

            const reachedEnd = durationSec > 0 && currentSec >= durationSec - 5;
            const normalizedPos = reachedEnd ? 0 : currentSec;

            const list = getHistory();
            const existingIdx = list.findIndex(item => item.title === title);
            const prevEntry = existingIdx !== -1 ? list[existingIdx] : null;

            const effectiveDur = durationSec || (prevEntry && prevEntry.durationSec) || 0;
            const currentPct = effectiveDur > 0
                ? (reachedEnd ? 100 : Math.min(100, Math.max(1, Math.round((currentSec / effectiveDur) * 100))))
                : 0;
            const prevMaxPct = prevEntry ? computeEntryPercent(prevEntry) : 0;
            const nextMaxPct = Math.min(100, Math.max(prevMaxPct, currentPct));

            const { course: resolvedCourse, courseUrl } = resolveCourseInfo();
            const course = (prevEntry && prevEntry.course) ? prevEntry.course : resolvedCourse;
            const detectedPlaylistTitle = getPlaylistTitle();
            const playlistTitle = detectedPlaylistTitle || (prevEntry && prevEntry.playlistTitle) || '';
            const entryKey = `${course}::${title}`;
            const nowMs = Date.now();

            const posChangedEnough = Math.abs(normalizedPos - lastSavedPosSec) >= 4;
            const pctChanged = nextMaxPct !== lastSavedPct;
            const timeElapsedEnough = nowMs - lastSavedAtMs >= 4000;

            if (
                entryKey === lastEntryKey &&
                existingIdx !== -1 &&
                !pctChanged &&
                !(posChangedEnough && timeElapsedEnough)
            ) {
                return;
            }

            lastEntryKey = entryKey;
            lastSavedPosSec = normalizedPos;
            lastSavedPct = nextMaxPct;
            lastSavedAtMs = nowMs;

            const entry = {
                course,
                title,
                playlistTitle,
                url: (prevEntry && prevEntry.url) || courseUrl,
                watchedAt: (prevEntry && prevEntry.watchedAt)
                    ? formatWatchedAtNoSeconds(prevEntry.watchedAt)
                    : getNowFormattedNoSeconds(),
                lastPositionSec: normalizedPos,
                durationSec: effectiveDur,
                maxProgressPct: nextMaxPct
            };

            if (existingIdx !== -1) {
                list.splice(existingIdx, 1);
            }
            list.unshift(entry);
            setHistory(list);
        }

        function getEntryTitle() {
            const el = document.querySelector('h1.entryTitle');
            if (!el) return '';
            return el.textContent.replace(/\s+/g, ' ').trim();
        }

        function syncTrackerState() {
            const title = getEntryTitle();
            if (!title) return;

            const course = resolveCourseInfo().course;
            const suffix = t('galleryTitleSuffix');
            document.title = course ? `${title} (${course}) | ${suffix}` : `${title} | ${suffix}`;

            maybeSeekToSavedPosition(title);

            if (hasPlayedMoreThanFiveSeconds(title)) {
                saveWatchedVideo(title);
            }
        }

        setInterval(() => {
            ensureInlineButton();
            updatePlaylistWatchedBadges();
            syncTrackerState();
        }, 500);
    }

    // Leertaste (Space) zum Starten/Pausieren des Kaltura-Videos nutzen
    document.addEventListener('keydown', (e) => {
        if (e.code !== 'Space' && e.key !== ' ') return;
        if (e.repeat) return;

        const active = document.activeElement;
        const isTyping = active && (
            active.tagName === 'INPUT' ||
            active.tagName === 'TEXTAREA' ||
            active.tagName === 'SELECT' ||
            active.isContentEditable
        );
        if (isTyping || document.getElementById(MODAL_ID)) return;

        const video = document.querySelector('video');
        if (!video) return;

        e.preventDefault();
        e.stopPropagation();

        if (video.paused) {
            video.play().catch(() => {});
        } else {
            video.pause();
        }
    }, true);
})();
