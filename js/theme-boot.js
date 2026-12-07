(function () {
    try {
        var saved = null;
        try {
            saved = localStorage.getItem('math_engine_az_theme') || localStorage.getItem('calcTheme');
        } catch (e) {}
        var isDark = saved === 'dark';
        if (saved !== 'light' && saved !== 'dark') {
            isDark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
        }
        var amoled = false;
        try {
            amoled = localStorage.getItem('math_engine_az_amoled') === '1';
        } catch (e) {}
        var root = document.documentElement;
        if (isDark) root.classList.add('dark');
        if (isDark && amoled) {
            root.setAttribute('data-amoled', 'true');
            root.style.backgroundColor = '#000000';
        } else {
            root.removeAttribute('data-amoled');
            root.style.backgroundColor = isDark ? '#0B1220' : '#F4F6FB';
        }
    } catch (e) {}
})();
