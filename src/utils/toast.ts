type ToastType = 'success' | 'error' | 'info';

// The live regions are rendered by Layout.astro; this fallback only covers
// pages without that layout (the first toast there may not be announced).
const getRegion = (type: ToastType): HTMLElement => {
    const id = type === 'error' ? 'toast-region-alert' : 'toast-region-polite';
    const existing = document.getElementById(id);
    if (existing) return existing;

    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }
    const region = document.createElement('div');
    region.id = id;
    region.className = 'toast-region';
    if (type === 'error') {
        region.setAttribute('role', 'alert');
    } else {
        region.setAttribute('role', 'status');
        region.setAttribute('aria-live', 'polite');
    }
    container.appendChild(region);
    return region;
};

export const showToast = (message: string, type: ToastType = 'info') => {
    const region = getRegion(type);

    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;

    // Add to its live region
    region.appendChild(toast);

    // Trigger animation
    requestAnimationFrame(() => {
        toast.classList.add('show');
    });

    // Remove after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            toast.remove();
        }, 300); // Wait for transition
    }, 3000);
};
