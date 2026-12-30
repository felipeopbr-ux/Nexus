(function (window) {
  'use strict';
  if (window.__registerDashboardEnhancer) return;
  var enhancers = [];
  var baseUpdate = window.updateDashboard;
  window.__registerDashboardEnhancer = function (callback) {
    if (typeof callback === 'function' && enhancers.indexOf(callback) === -1) enhancers.push(callback);
  };
  if (typeof baseUpdate === 'function') {
    window.updateDashboard = function () {
      var result = baseUpdate.apply(this, arguments);
      for (var i = 0; i < enhancers.length; i++) {
        try {
          enhancers[i]();
        } catch (error) {
          console.error('Falha ao atualizar componente visual:', error);
        }
      }
      return result;
    };
  }
})(window);
