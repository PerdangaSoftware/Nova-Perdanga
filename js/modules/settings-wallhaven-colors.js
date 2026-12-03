import state from './state.js';
import { storage } from './storage.js';
import { resetWallhavenSession, doFetchWallhaven } from './wallhaven.js';
import { loadBackground } from './background.js';
import { sanitizeWallhavenColor } from './sanitize.js';

export const wallhavenColors = [
    '660000', '990000', 'cc0000', 'cc3333', 'ea4c88', '993399',
    '663399', '333399', '0066cc', '0099cc', '66cccc', '77cc33',
    '669900', '336600', '666600', '999900', 'cccc33', 'ffff00',
    'ffcc33', 'ff9900', 'ff6600', 'cc6633', '996633', '663300',
    '000000', '999999', 'cccccc', 'ffffff', '424153', ''
];

export function updateSliderFill(slider) {
    if (!slider) return;
    const val = ((slider.value - slider.min) / (slider.max - slider.min)) * 100;
    slider.style.setProperty('--slider-fill', `${val}%`);
    slider.style.background = `linear-gradient(to right, #14b8a6 0%, #14b8a6 ${val}%, rgba(255, 255, 255, 0.12) ${val}%, rgba(255, 255, 255, 0.12) 100%)`;
}

export function updateBadge(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}

export function initWallhavenColorGrid() {
    const grid = document.getElementById('wallhaven-color-grid');
    if (!grid) return;
    const buttons = wallhavenColors.map(hex => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wh-color-item' + (hex === '' ? ' wh-color-none' : '');
        if (hex) {
            btn.style.backgroundColor = '#' + hex;
            btn.title = '#' + hex;
        } else {
            btn.title = 'Any Color';
        }
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const newColor = (state.settings.wallhavenColor === hex) ? '' : hex;
            state.settings.wallhavenColor = newColor;
            resetWallhavenSession();
            await storage.setSettings(state.settings);
            updateWallhavenColorUI();
            await doFetchWallhaven(1);
            if (state.settings.bgType === 'wallhaven') {
                loadBackground(true, false);
            }
        });
        return btn;
    });
    grid.replaceChildren(...buttons);
}

export function updateWallhavenColorUI() {
    const badge = document.getElementById('v_wallhaven_color');
    if (badge) {
        const safeColor = sanitizeWallhavenColor(state.settings.wallhavenColor);
        if (safeColor !== (state.settings.wallhavenColor || '')) {
            state.settings.wallhavenColor = safeColor;
        }
        if (safeColor) {
            badge.replaceChildren();
            const dot = document.createElement('span');
            dot.className = 'badge-color-dot';
            dot.style.background = `#${safeColor}`;
            badge.append(dot, document.createTextNode(`#${safeColor}`));
        } else {
            badge.textContent = 'Any';
        }
    }
    const grid = document.getElementById('wallhaven-color-grid');
    if (!grid) return;
    const buttons = grid.querySelectorAll('.wh-color-item');
    buttons.forEach((btn, index) => {
        const hex = wallhavenColors[index];
        const isSelected = (state.settings.wallhavenColor === hex) || (!state.settings.wallhavenColor && hex === '');
        btn.classList.toggle('selected', isSelected);
    });
}
