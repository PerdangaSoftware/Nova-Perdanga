export function handleFocusTrap(e, container) {
    if (!container || e.key !== 'Tab') return;
    const focusable = container.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    const items = Array.from(focusable).filter(el => !el.disabled && el.offsetParent !== null);
    if (items.length === 0) {
        e.preventDefault();
        return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey) {
        if (document.activeElement === first || !container.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
        }
    } else if (document.activeElement === last || !container.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
    }
}

export function showToast(message, duration = 2200) {
    const container = document.getElementById('toast-container') || document.body;
    const toast = document.createElement('div');
    toast.className = 'nova-toast';
    toast.textContent = message;
    container.appendChild(toast);
    
    requestAnimationFrame(() => toast.classList.add('show'));
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

export { applyPalette, extractPalette, extractAverageColor } from './palette.js';
export { crc32, createZip, parseZip, generateThumbnail, base64ToBlob } from './archive.js';
