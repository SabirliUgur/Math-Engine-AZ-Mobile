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
        var root = document.documentElement;
        if (isDark) root.classList.add('dark');
        root.style.backgroundColor = isDark ? '#0B0F17' : '#F8FAFC';
    } catch (e) {}
})();
