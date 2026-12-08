// Applique le design choisi avant l’affichage (évite un flash de l’ancien thème)
(function () { try { var t = localStorage.getItem('diana-theme'); if (t && /^(moderne|sauge|nuit)$/.test(t)) document.documentElement.setAttribute('data-theme', t); } catch (e) {} })();
