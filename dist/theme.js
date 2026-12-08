// Design du site. Lien caché pour présenter les designs : ajouter ?design=neutre | moderne | sauge | nuit | original à l’adresse
// (voir la page designs.html). Le choix est mémorisé sur l’appareil.
(function () {
  var ok = /^(neutre|moderne|sauge|nuit)$/, root = document.documentElement, t = null;
  try {
    var q = new URLSearchParams(location.search).get('design');
    if (q === 'original' || ok.test(q || '')) localStorage.setItem('diana-theme', q);
    t = localStorage.getItem('diana-theme');
  } catch (e) {}
  if (t && ok.test(t)) root.setAttribute('data-theme', t);
})();
