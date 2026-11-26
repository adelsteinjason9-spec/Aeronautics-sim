/* Final Review: switch the drill engine to collect mode before the labs' question banks load.
   Each bank then registers itself (see ASL.drill in js/drill.js) and js/final/final.js merges them. */
window.ASL = window.ASL || {};
window.ASL.collect = [];
